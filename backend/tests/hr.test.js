/**
 * HR module end-to-end tests: workflows, payroll integrity and access control.
 *
 *   npm test
 *
 * Uses a throw-away database `<DB_NAME>_test`, built from the schema of the
 * configured database. No row of the real database is changed; only role,
 * permission and one client/company rows are copied as fixtures.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const os = require('os');
const net = require('net');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
require('dotenv').config({ path: path.join(ROOT, '.env'), quiet: true });
const mysql = require('mysql2/promise');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const SOURCE = process.env.DB_NAME;
const TEST_DB = `${SOURCE}_test`;
const PORT = 5099;
const SMTP_PORT = 5098;
const BASE = `http://127.0.0.1:${PORT}`;
const PASSWORD = 'Test-Passw0rd!';
const STORAGE = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-test-files-'));
const env = { ...process.env, DB_NAME: TEST_DB, PORT: String(PORT), NODE_ENV: 'test', HR_STORAGE_DIR: STORAGE, ENABLE_ENCRYPTION: 'false', RATE_LIMITING: 'false',
    // The tests send passwords as they are, not RSA-encrypted like the website and the app.
    PASSWORD_PLAIN_ALLOWED: 'true',
    SMTP_HOST: '127.0.0.1', SMTP_PORT: String(SMTP_PORT), SMTP_USER: '', SMTP_PASSWORD: '', MAIL_FROM: 'HooyRent <no-reply@example.test>', FRONTEND_URL: 'http://localhost:5173' };

let conn;
let server;
let serverLog = '';
const users = {};

/** A mail server that keeps every message here and sends nothing. */
const mailbox = [];
const mailServer = net.createServer((socket) => {
    let buffer = '';
    let inMessage = false;
    const to = [];
    socket.on('error', () => {});
    socket.write('220 test\r\n');
    socket.on('data', (chunk) => {
        buffer += chunk;
        for (;;) {
            const end = buffer.indexOf(inMessage ? '\r\n.\r\n' : '\r\n');
            if (end < 0) return;
            const part = buffer.slice(0, end);
            buffer = buffer.slice(end + (inMessage ? 5 : 2));
            if (inMessage) {
                // Undo quoted-printable.
                const body = part.replace(/=\r\n/g, '').replace(/=([0-9A-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
                mailbox.push({ to: to.splice(0), body });
                inMessage = false;
                socket.write('250 ok\r\n');
            } else if (/^DATA/i.test(part)) {
                inMessage = true;
                socket.write('354 go\r\n');
            } else if (/^QUIT/i.test(part)) socket.end('221 bye\r\n');
            else {
                if (/^RCPT/i.test(part)) to.push(/<([^>]*)>/.exec(part)[1]);
                socket.write('250 ok\r\n');
            }
        }
    });
});

const q = async (sql, params) => (await conn.query(sql, params))[0];

async function insert(table, row) {
    const result = await q(`INSERT INTO \`${table}\` SET ?`, [row]);
    return result.insertId;
}

async function buildDatabase() {
    assert.ok(TEST_DB.endsWith('_test'), 'refusing to drop a non-test database');
    await q(`DROP DATABASE IF EXISTS \`${TEST_DB}\``);
    await q(`CREATE DATABASE \`${TEST_DB}\` CHARACTER SET utf8mb4`);
    await q(`USE \`${TEST_DB}\``);
    await q('SET FOREIGN_KEY_CHECKS = 0');
    const tables = await q(`SHOW FULL TABLES FROM \`${SOURCE}\` WHERE Table_type = 'BASE TABLE'`);
    for (const row of tables) {
        const name = Object.values(row)[0];
        if (/^hr/i.test(name)) continue; // the migration under test creates these
        const [create] = await q(`SHOW CREATE TABLE \`${SOURCE}\`.\`${name}\``);
        await q(create['Create Table']);
    }
    await q('SET FOREIGN_KEY_CHECKS = 1');
    for (const table of ['Roles', 'Permissions', 'RolePermissions', 'PermissionCategories']) {
        await q('SET FOREIGN_KEY_CHECKS = 0');
        await q(`INSERT INTO \`${table}\` SELECT * FROM \`${SOURCE}\`.\`${table}\``);
        await q('SET FOREIGN_KEY_CHECKS = 1');
    }
    // Two organisations, to prove isolation between them.
    await q('SET FOREIGN_KEY_CHECKS = 0');
    for (const table of ['Clients', 'Companies']) {
        const [row] = await q(`SELECT * FROM \`${SOURCE}\`.\`${table}\` WHERE id = 1`);
        assert.ok(row, `${table} #1 is required in the source database`);
        await insert(table, row);
        const second = { ...row, id: 2 };
        if ('email' in second) second.email = `second-${table}@example.test`;
        if ('name' in second) second.name = 'Second Org';
        if ('full_name' in second) second.full_name = 'Second Org';
        if ('phone' in second) second.phone = '+251-911111111';
        await insert(table, second);
    }
    await q('SET FOREIGN_KEY_CHECKS = 1');
}

async function createUser(key, roleName, company = 1, fixedId) {
    const [role] = await q('SELECT id FROM Roles WHERE role = ?', [roleName]);
    assert.ok(role, `role ${roleName} exists`);
    const now = new Date();
    const inserted = await insert('Users', {
        ...(fixedId ? { id: fixedId } : {}),
        first_name: key,
        last_name: 'Test',
        username: `t_${key}`,
        email: `${key}@example.test`,
        phone: `+2519${String(Object.keys(users).length).padStart(8, '0')}`,
        password: bcrypt.hashSync(PASSWORD, 4),
        active: 1,
        confirmed: 1,
        role_id: role.id,
        record_company_id: company,
        record_client_id: company,
        createdAt: now,
        updatedAt: now,
    });
    const id = fixedId || inserted;
    const permissions = (await q(
        `SELECT DISTINCT p.permission FROM Permissions p
         LEFT JOIN RolePermissions rp ON rp.permission_id = p.id AND rp.role_id = ?
         LEFT JOIN UserPermissions up ON up.permission_id = p.id AND up.user_id = ?
         WHERE rp.id IS NOT NULL OR up.id IS NOT NULL`,
        [role.id, id]
    )).map((r) => r.permission);
    if (roleName === 'Super Admin') {
        permissions.push('Manage Clients', ...(await q('SELECT permission FROM Permissions')).map((r) => r.permission));
    }
    users[key] = {
        id,
        permissions,
        token: jwt.sign({ id, role: role.id, permissions: [...new Set(permissions)], client: company, company }, process.env.ACCESS_TOKEN_SECRET, { algorithm: 'HS256', expiresIn: '1h' }),
    };
}

async function api(who, method, url, body) {
    // The API only accepts browser requests from allowed origins.
    const headers = { Origin: 'http://localhost:5173', ...(who ? { Authorization: `Bearer ${users[who].token}` } : {}) };
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body) {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(body);
    }
    const response = await fetch(`${BASE}${url}`, { method, headers, body: payload });
    const type = response.headers.get('content-type') || '';
    const data = type.includes('json') ? await response.json() : Buffer.from(await response.arrayBuffer());
    return { status: response.status, data, type };
}

/** Call that must succeed. */
async function ok(who, method, url, body) {
    const res = await api(who, method, url, body);
    assert.ok(res.status === 200 && !res.data?.error, `${who} ${method} ${url} → ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    return res.data;
}

/** Call that must be refused (the API reports business errors as { error: true }). */
async function denied(who, method, url, body, pattern) {
    const res = await api(who, method, url, body);
    assert.ok(res.data?.error || [401, 403, 404].includes(res.status), `${who} ${method} ${url} should be refused, got ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    assert.notEqual(res.status, 500, `${method} ${url} crashed`);
    if (pattern) assert.match(String(res.data.message), pattern);
    return res.data;
}

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const now = new Date();
const monthStart = iso(new Date(now.getFullYear(), now.getMonth() - 1, 1));
const monthEnd = iso(new Date(now.getFullYear(), now.getMonth(), 0));
const workdays = [];
for (let d = new Date(now.getFullYear(), now.getMonth() - 1, 1); iso(d) <= monthEnd; d.setDate(d.getDate() + 1)) {
    if (d.getDay() >= 1 && d.getDay() <= 5) workdays.push(iso(d));
}
const cents = (v) => Math.round(Number(v) * 100);
const ids = {};

before(async () => {
    conn = await mysql.createConnection({ host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER, password: process.env.DB_PASSWORD, dateStrings: true });
    await buildDatabase();
    // User #1 is created by migration 001 on a real installation.
    await createUser('admin', 'Super Admin', 1, 1);
    // Run the migration twice: it must be repeatable.
    const migrate = "require('./migrations/010-hr-module')().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})";
    execFileSync(process.execPath, ['-e', migrate], { cwd: ROOT, env, stdio: 'pipe' });
    execFileSync(process.execPath, ['-e', migrate], { cwd: ROOT, env, stdio: 'pipe' });

    // Re-issue the token now that the HR permissions exist.
    await q('DELETE FROM Users WHERE id = 1');
    await createUser('admin', 'Super Admin', 1, 1);
    await createUser('hr', 'HR Manager');
    await createUser('finance', 'Finance Officer');
    await createUser('manager', 'Department Manager');
    await createUser('alice', 'Employee');
    await createUser('bob', 'Employee');
    await createUser('tenant', 'Tenant');
    await createUser('otherhr', 'HR Manager', 2);

    await new Promise((resolve) => mailServer.listen(SMTP_PORT, '127.0.0.1', resolve));
    server = spawn(process.execPath, ['server.js'], { cwd: ROOT, env });
    server.stdout.on('data', (d) => (serverLog += d));
    server.stderr.on('data', (d) => (serverLog += d));
    for (let i = 0; i < 80; i += 1) {
        if (serverLog.includes('app running')) return;
        await new Promise((r) => setTimeout(r, 250));
    }
    throw new Error(`server did not start:\n${serverLog}`);
});

after(async () => {
    server?.kill();
    mailServer.close();
    fs.rmSync(STORAGE, { recursive: true, force: true });
    if (conn) {
        await q(`DROP DATABASE IF EXISTS \`${TEST_DB}\``);
        await conn.end();
    }
    fs.writeFileSync(path.join(__dirname, 'last-server.log'), serverLog);
});

test('foundation: departments, positions, employees and account linking', async () => {
    ids.dept = (await ok('hr', 'POST', '/api/hr/departments', { name: 'Operations', code: 'OPS' })).department.id;
    ids.otherDept = (await ok('hr', 'POST', '/api/hr/departments', { name: 'Sales', code: 'SAL' })).department.id;
    ids.position = (await ok('hr', 'POST', '/api/hr/positions', { title: 'Officer', department_id: ids.dept })).position.id;

    const person = (first, extra) => ({ first_name: first, last_name: 'Test', join_date: '2024-01-01', department_id: ids.dept, position_id: ids.position, ...extra });
    ids.boss = (await ok('admin', 'POST', '/api/hr/employees', person('Maria', { user_id: users.manager.id, basic_salary: '40000' }))).employee.id;
    ids.alice = (await ok('admin', 'POST', '/api/hr/employees', person('Alice', { user_id: users.alice.id, manager_id: ids.boss, basic_salary: '22000' }))).employee.id;
    ids.bob = (await ok('hr', 'POST', '/api/hr/employees', person('Bob', { user_id: users.bob.id, department_id: ids.otherDept, position_id: '' }))).employee.id;

    // HR Manager may not set salaries or bank details.
    await denied('hr', 'POST', '/api/hr/employees', person('Eve', { basic_salary: '999999' }), /permission/i);
    await denied('hr', 'PUT', `/api/hr/employees/${ids.alice}`, { basic_salary: '999999' });
    await ok('admin', 'POST', `/api/hr/salary/employees/${ids.bob}/change`, { new_salary: '15000', effective_date: '2024-01-01', reason: 'Starting salary' });

    await denied('hr', 'DELETE', `/api/hr/employees/${ids.alice}`);
    const detail = await ok('hr', 'GET', `/api/hr/employees/${ids.alice}`);
    assert.match(detail.code, /^EMP\d{4}$/);
});

test('security: authentication, roles, ownership and organisation isolation', async () => {
    assert.equal((await api(null, 'GET', '/api/hr/employees')).status, 401);
    await denied('tenant', 'GET', '/api/hr/employees');
    await denied('tenant', 'GET', '/api/hr/dashboard');
    await denied('tenant', 'GET', '/api/hr/me');
    await denied('alice', 'GET', '/api/hr/employees');
    await denied('alice', 'GET', `/api/hr/employees/${ids.bob}`);
    await denied('alice', 'GET', '/api/hr/payroll');
    await denied('alice', 'GET', '/api/hr/salary/employees');

    const mine = await ok('alice', 'GET', '/api/hr/me');
    assert.equal(mine.employee.id, ids.alice);

    // Department manager: own team only, and no salaries.
    const team = await ok('manager', 'GET', '/api/hr/employees');
    assert.deepEqual(team.data.map((e) => e.id).sort(), [ids.boss, ids.alice].sort());
    assert.equal(team.data[0].basic_salary, undefined);
    await denied('manager', 'GET', `/api/hr/employees/${ids.bob}`);

    // Another organisation sees nothing and cannot write.
    const other = await ok('otherhr', 'GET', '/api/hr/employees');
    assert.equal(other.data.length, 0);
    await denied('otherhr', 'GET', `/api/hr/employees/${ids.alice}`);
    await denied('otherhr', 'PUT', `/api/hr/employees/${ids.alice}`, { first_name: 'Hacked' });
    await denied('otherhr', 'POST', '/api/hr/attendance', { employee_id: ids.alice, date: workdays[0], check_in: '08:30' });
    await denied('otherhr', 'POST', '/api/hr/departments', { name: 'X', code: 'X', head_employee_id: ids.alice });

    // Finance has no access to personnel files or documents.
    await denied('finance', 'GET', `/api/hr/employees/${ids.alice}`);
    await denied('finance', 'GET', `/api/hr/employees/${ids.alice}/documents`);
});

test('documents are private and type-checked', async () => {
    const upload = (content, name) => {
        const form = new FormData();
        form.append('document_type', 'contract');
        form.append('title', 'Contract');
        form.append('visible_to_employee', 'false');
        form.append('file', new Blob([content], { type: 'application/pdf' }), name);
        return form;
    };
    await denied('hr', 'POST', `/api/hr/employees/${ids.alice}/documents`, upload('MZ not a pdf at all', 'x.pdf'));
    await ok('hr', 'POST', `/api/hr/employees/${ids.alice}/documents`, upload('%PDF-1.4 test', 'contract.pdf'));
    const [doc] = await q('SELECT id, storage_key FROM HrEmployeeDocuments WHERE employee_id = ?', [ids.alice]);
    assert.equal((await api(null, 'GET', `/${doc.storage_key}`)).status, 401, 'not served statically');
    assert.equal((await api('hr', 'GET', `/api/hr/employees/documents/${doc.id}/download`)).status, 200);
    await denied('alice', 'GET', `/api/hr/me/documents/${doc.id}/download`);
    await denied('otherhr', 'GET', `/api/hr/employees/documents/${doc.id}/download`);
    await ok('hr', 'DELETE', `/api/hr/employees/documents/${doc.id}`);
    fs.rmSync(path.join(ROOT, 'storage', 'hr', doc.storage_key), { force: true });
});

test('attendance: validation, duplicates, bulk, self check-in and corrections', async () => {
    const day = workdays[0];
    await ok('hr', 'POST', '/api/hr/attendance', { employee_id: ids.alice, date: day, check_in: '08:30', check_out: '17:30' });
    await denied('hr', 'POST', '/api/hr/attendance', { employee_id: ids.alice, date: day, check_in: '09:00' }, /already exists/);
    await denied('hr', 'POST', '/api/hr/attendance', { employee_id: ids.alice, date: '2999-01-01', check_in: '08:30' }, /future/);
    await denied('hr', 'POST', '/api/hr/attendance', { employee_id: ids.alice, date: workdays[1], check_in: '17:00', check_out: '09:00' }, /before check-in/);

    const bulk = await ok('hr', 'POST', '/api/hr/attendance/bulk', { date: day, records: [{ employee_id: ids.alice, status: 'present', check_in: '08:30' }, { employee_id: ids.bob, check_in: '10:00' }] });
    assert.equal(bulk.created, 1);
    assert.equal(bulk.skipped.length, 1);

    await ok('hr', 'POST', '/api/hr/attendance', { employee_id: ids.alice, date: workdays[1], status: 'absent' });

    const inRes = await ok('alice', 'POST', '/api/hr/me/check-in');
    assert.ok(inRes.record.check_in);
    await denied('alice', 'POST', '/api/hr/me/check-in', undefined, /already/);

    await ok('alice', 'POST', '/api/hr/me/corrections', { date: workdays[2], check_in: '08:30', check_out: '17:30', reason: 'Forgot to check in' });
    const [correction] = await ok('manager', 'GET', '/api/hr/attendance/corrections?status=pending');
    await denied('alice', 'POST', `/api/hr/attendance/corrections/${correction.id}/review`, { decision: 'approve' });
    await ok('manager', 'POST', `/api/hr/attendance/corrections/${correction.id}/review`, { decision: 'approve' });
    await denied('manager', 'POST', `/api/hr/attendance/corrections/${correction.id}/review`, { decision: 'approve' });

    const summary = await ok('hr', 'GET', `/api/hr/attendance/summary?month=${monthStart.slice(0, 7)}`);
    assert.equal(summary.data.find((r) => r.employee_id === ids.alice).absent, 1);
});

test('leave: overlap, self-approval, balances, attendance and cancellation', async () => {
    const types = await ok('hr', 'GET', '/api/hr/leave/types');
    const annual = types.find((t) => t.code === 'ANNUAL');
    const unpaid = types.find((t) => t.code === 'UNPAID');

    const submitted = await ok('alice', 'POST', '/api/hr/me/leave', { leave_type_id: unpaid.id, start_date: workdays[3], end_date: workdays[3], reason: 'Personal' });
    await denied('alice', 'POST', '/api/hr/me/leave', { leave_type_id: annual.id, start_date: workdays[3], end_date: workdays[4] }, /overlap/);
    await denied('alice', 'POST', `/api/hr/leave/requests/${submitted.request.id}/decision`, { decision: 'approve' });
    await denied('otherhr', 'POST', `/api/hr/leave/requests/${submitted.request.id}/decision`, { decision: 'approve' });
    await ok('manager', 'POST', `/api/hr/leave/requests/${submitted.request.id}/decision`, { decision: 'approve' });
    await denied('hr', 'POST', `/api/hr/leave/requests/${submitted.request.id}/decision`, { decision: 'approve' }, /already/);
    const [att] = await q('SELECT status FROM HrAttendances WHERE employee_id = ? AND date = ?', [ids.alice, workdays[3]]);
    assert.equal(att.status, 'on_leave');

    // Balance is consumed on approval and restored on cancellation.
    const holiday = await ok('alice', 'POST', '/api/hr/me/leave', { leave_type_id: annual.id, start_date: '2999-01-07', end_date: '2999-01-08' });
    await ok('hr', 'POST', `/api/hr/leave/requests/${holiday.request.id}/decision`, { decision: 'approve' });
    const balanceOf = async () => (await q('SELECT used FROM HrLeaveBalances WHERE employee_id = ? AND leave_type_id = ? AND year = 2999', [ids.alice, annual.id]))[0];
    assert.equal(Number((await balanceOf()).used), Number(holiday.request.days));
    await ok('hr', 'POST', `/api/hr/leave/requests/${holiday.request.id}/cancel`);
    assert.equal(Number((await balanceOf()).used), 0);

    await denied('alice', 'POST', '/api/hr/me/leave', { leave_type_id: annual.id, start_date: '2999-02-01', end_date: '2999-04-01' }, /Insufficient/);
    await denied('hr', 'POST', '/api/hr/leave/balances/adjust', { employee_id: ids.alice, leave_type_id: annual.id, days: 2 }, /Reason/);
    await ok('hr', 'POST', '/api/hr/leave/balances/adjust', { employee_id: ids.alice, leave_type_id: annual.id, days: 2, reason: 'Compensation' });
    const balances = await ok('hr', 'GET', `/api/hr/leave/balances?employee_id=${ids.alice}`);
    assert.equal(balances.data.find((b) => b.leave_type_id === annual.id).adjusted, 2);

    // The employee filter of the list routes returns that employee's rows, and only those.
    for (const url of ['/api/hr/leave/requests', '/api/hr/attendance']) {
        const list = await ok('hr', 'GET', `${url}?employee_id=${ids.alice}`);
        assert.ok(list.data.length > 0, `${url} returned nothing`);
        assert.ok(list.data.every((row) => row.employee_id === ids.alice), `${url} returned other employees`);
    }
});

test('salary: restricted changes, history and components', async () => {
    await denied('hr', 'POST', `/api/hr/salary/employees/${ids.alice}/change`, { new_salary: '50000', effective_date: monthStart, reason: 'x' });
    await denied('manager', 'GET', `/api/hr/salary/employees/${ids.alice}`);
    await denied('admin', 'POST', '/api/hr/salary/components', { name: 'Bad', code: 'BAD', type: 'deduction', category: 'loan' }, /automatically/);
    ids.tax = (await ok('admin', 'POST', '/api/hr/salary/components', { name: 'Test tax', code: 'TAX', type: 'deduction', category: 'tax', calculation: 'percent_of_gross', rate: 10, applies_to_all: true, is_estimate: true })).component.id;
    const components = await ok('admin', 'GET', '/api/hr/salary/components');
    const transport = components.find((c) => c.code === 'TRANSPORT');
    const assignment = { component_id: transport.id, amount: '1000', effective_from: '2024-01-01' };
    await ok('admin', 'POST', `/api/hr/salary/employees/${ids.alice}/components`, assignment);
    await denied('admin', 'POST', `/api/hr/salary/employees/${ids.alice}/components`, assignment, /overlapping/);
    const salary = await ok('finance', 'GET', `/api/hr/salary/employees/${ids.alice}`);
    assert.equal(salary.basic_salary, '22000.00');
    assert.equal(salary.history.length, 1);
});

test('loans: approval, disbursement and no over-repayment', async () => {
    await denied('alice', 'POST', '/api/hr/me/loans', { amount: '900000', repayment_months: 3, reason: 'Too big' }, /exceed/);
    const loan = (await ok('alice', 'POST', '/api/hr/me/loans', { amount: '3000', repayment_months: 3, reason: 'School fees' })).loan;
    ids.loan = loan.id;
    await denied('alice', 'POST', '/api/hr/me/loans', { amount: '100', repayment_months: 1, reason: 'Second' }, /already/);
    await denied('hr', 'POST', `/api/hr/loans/${loan.id}/decision`, { decision: 'approve' });
    await denied('finance', 'POST', `/api/hr/loans/${loan.id}/disburse`, { method: 'cash', reference: 'D1' }, /approved/);
    await ok('finance', 'POST', `/api/hr/loans/${loan.id}/decision`, { decision: 'approve' });
    await ok('finance', 'POST', `/api/hr/loans/${loan.id}/disburse`, { method: 'cash', reference: 'D1' });
    await denied('finance', 'POST', `/api/hr/loans/${loan.id}/repayments`, { amount: '3000.01', reference: 'R1' }, /outstanding/);
});

test('payroll: calculation, approvals, locking, payments and payslips', async () => {
    const period = { period_type: 'monthly', start_date: monthStart, end_date: monthEnd, currency: 'ETB' };
    const created = await ok('hr', 'POST', '/api/hr/payroll', period);
    const run = created.id;
    ids.run = run;
    await denied('hr', 'POST', '/api/hr/payroll', period, /overlapping|No employees/);
    await denied('alice', 'POST', `/api/hr/payroll/${run}/calculate`);
    await denied('otherhr', 'GET', `/api/hr/payroll/${run}`);

    await ok('hr', 'POST', `/api/hr/payroll/${run}/calculate`);
    let detail = await ok('hr', 'GET', `/api/hr/payroll/${run}`);
    const alice = detail.items.find((i) => i.employee_id === ids.alice);
    const item = await ok('hr', 'GET', `/api/hr/payroll/${run}/items/${alice.id}`);

    // 22,000 basic + 1,000 transport; 2 unpaid days (1 absent + 1 unpaid leave); 10% of gross; 1,000 loan.
    const unpaid = Math.round((2200000 * 200) / (workdays.length * 100));
    assert.equal(cents(item.total_earnings), 2300000);
    assert.equal(Number(item.absent_days), 1);
    assert.equal(Number(item.unpaid_leave_days), 1);
    assert.equal(cents(item.lines.find((l) => l.code === 'UNPAID').amount), unpaid);
    assert.equal(cents(item.lines.find((l) => l.code === 'TAX').amount), 230000);
    assert.equal(cents(item.lines.find((l) => l.code === 'LOAN').amount), 100000);
    assert.equal(cents(item.net_salary), 2300000 - unpaid - 230000 - 100000);

    // Recalculating does not duplicate lines.
    await ok('hr', 'POST', `/api/hr/payroll/${run}/calculate`);
    const again = await ok('hr', 'GET', `/api/hr/payroll/${run}/items/${(await ok('hr', 'GET', `/api/hr/payroll/${run}`)).items.find((i) => i.employee_id === ids.alice).id}`);
    assert.equal(again.lines.length, item.lines.length);

    await denied('hr', 'POST', `/api/hr/payroll/${run}/approve`, undefined);
    await ok('hr', 'POST', `/api/hr/payroll/${run}/submit`);
    await denied('hr', 'POST', `/api/hr/payroll/${run}/approve`); // HR Manager has no approval permission
    await denied('finance', 'POST', `/api/hr/payroll/${run}/finalize`, undefined, /approved/i);
    await ok('finance', 'POST', `/api/hr/payroll/${run}/approve`);
    await denied('hr', 'POST', `/api/hr/payroll/${run}/calculate`);
    await denied('hr', 'POST', `/api/hr/payroll/${run}/items/${alice.id}/adjustments`, { type: 'earning', category: 'bonus', name: 'Late bonus', amount: '1', notes: 'x' });
    await ok('finance', 'POST', `/api/hr/payroll/${run}/finalize`);
    await denied('finance', 'POST', `/api/hr/payroll/${run}/finalize`);
    await denied('hr', 'POST', `/api/hr/payroll/${run}/cancel`, { reason: 'oops' });

    const [loan] = await q('SELECT outstanding_balance FROM HrLoans WHERE id = ?', [ids.loan]);
    assert.equal(cents(loan.outstanding_balance), 200000);

    // A later salary change does not rewrite the finalised payroll.
    await ok('admin', 'POST', `/api/hr/salary/employees/${ids.alice}/change`, { new_salary: '25000', effective_date: monthStart, reason: 'Raise' });
    detail = await ok('hr', 'GET', `/api/hr/payroll/${run}`);
    assert.equal(cents(detail.items.find((i) => i.employee_id === ids.alice).net_salary), cents(item.net_salary));

    await denied('hr', 'POST', `/api/hr/payroll/${run}/payments`, { item_ids: [alice.id], reference: 'P0' });
    await denied('finance', 'POST', `/api/hr/payroll/${run}/payments`, { payments: [{ item_id: alice.id, amount: '999999' }], reference: 'P1' }, /exceeds/);
    let paid = await ok('finance', 'POST', `/api/hr/payroll/${run}/payments`, { item_ids: [alice.id], reference: 'P1' });
    assert.equal(paid.status, 'partially_paid');
    await denied('finance', 'POST', `/api/hr/payroll/${run}/payments`, { item_ids: [alice.id], reference: 'P2' }, /already fully paid/);
    paid = await ok('finance', 'POST', `/api/hr/payroll/${run}/payments`, { item_ids: detail.items.filter((i) => i.id !== alice.id).map((i) => i.id), reference: 'P3' });
    assert.equal(paid.status, 'paid');

    // Payslips: own only.
    const slips = await ok('alice', 'GET', '/api/hr/me/payslips');
    assert.equal(slips.length, 1);
    const pdf = await api('alice', 'GET', `/api/hr/payslips/${slips[0].id}/pdf`);
    assert.equal(pdf.status, 200);
    assert.equal(pdf.data.subarray(0, 5).toString(), '%PDF-');
    await denied('bob', 'GET', `/api/hr/payslips/${slips[0].id}`);
    await denied('bob', 'GET', `/api/hr/payslips/${slips[0].id}/pdf`);
    await denied('otherhr', 'GET', `/api/hr/payslips/${slips[0].id}`);
    await denied('alice', 'GET', '/api/hr/payslips');
    assert.equal((await api('hr', 'GET', `/api/hr/payroll/${run}/export?format=csv`)).status, 200);
});

test('recruitment: candidate to employee with onboarding', async () => {
    const vacancy = (await ok('hr', 'POST', '/api/hr/recruitment/vacancies', { title: 'Clerk', department_id: ids.dept, status: 'open' })).vacancy;
    const form = new FormData();
    form.append('first_name', 'Carl');
    form.append('last_name', 'Candidate');
    form.append('email', 'carl@example.test');
    const application = await ok('hr', 'POST', `/api/hr/recruitment/vacancies/${vacancy.id}/applications`, form);
    await denied('otherhr', 'POST', `/api/hr/recruitment/applications/${application.id}/hire`, { join_date: monthEnd });
    const hired = await ok('hr', 'POST', `/api/hr/recruitment/applications/${application.id}/hire`, { join_date: iso(now), probation_end_date: '2999-01-01' });
    await denied('hr', 'POST', `/api/hr/recruitment/applications/${application.id}/hire`, { join_date: iso(now) }, /already/);
    const tasks = await ok('hr', 'GET', `/api/hr/recruitment/onboarding?employee_id=${hired.employee_id}`);
    assert.ok(tasks.length >= 5);
    await ok('hr', 'PUT', `/api/hr/recruitment/onboarding/${tasks[0].id}`, { status: 'done' });
});

test('reports, dashboard, settings and self-service pages respond', async () => {
    const list = await ok('admin', 'GET', '/api/hr/reports');
    assert.equal(list.length, 13);
    for (const { key } of list) {
        await ok('admin', 'GET', `/api/hr/reports/${key}`);
        for (const format of ['csv', 'pdf']) {
            assert.equal((await api('admin', 'GET', `/api/hr/reports/${key}?format=${format}`)).status, 200, `${key} ${format}`);
        }
    }
    await denied('finance', 'GET', '/api/hr/reports/directory');
    await ok('finance', 'GET', '/api/hr/reports/payroll_summary');
    await denied('admin', 'GET', '/api/hr/reports/constructor', undefined, /Unknown/);

    for (const who of ['admin', 'hr', 'manager']) await ok(who, 'GET', '/api/hr/dashboard');
    const team = await ok('manager', 'GET', '/api/hr/dashboard');
    assert.equal(team.scope, 'team');
    assert.equal(team.payroll, undefined);
    assert.equal(team.monthlySalary, undefined);

    await ok('hr', 'GET', '/api/hr/settings');
    await ok('hr', 'PUT', '/api/hr/settings', { contract_alert_days: 45 });
    await denied('alice', 'PUT', '/api/hr/settings', { require_payroll_dual_control: false });

    for (const url of ['', '/attendance', '/leave', '/payslips', '/loans', '/documents', '/onboarding']) await ok('alice', 'GET', `/api/hr/me${url}`);
    for (const url of ['/api/hr/lookups', '/api/hr/departments', '/api/hr/positions', '/api/hr/leave/requests', '/api/hr/attendance', '/api/hr/recruitment/vacancies', `/api/hr/employees/${ids.alice}/history`, '/api/hr/salary/employees']) {
        await ok('admin', 'GET', url);
    }
    const [audit] = await q('SELECT COUNT(*) AS c FROM HrAuditLogs');
    assert.ok(Number(audit.c) > 30);
});

test('dual control: the preparer cannot approve their own payroll', async () => {
    const prev = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - 1, 0);
    const created = await ok('admin', 'POST', '/api/hr/payroll', { period_type: 'monthly', start_date: iso(prev), end_date: iso(end), currency: 'ETB' });
    await ok('admin', 'POST', `/api/hr/payroll/${created.id}/calculate`);
    await ok('admin', 'POST', `/api/hr/payroll/${created.id}/submit`);
    await denied('admin', 'POST', `/api/hr/payroll/${created.id}/approve`, undefined, /dual control/);
    await ok('admin', 'POST', `/api/hr/payroll/${created.id}/cancel`, { reason: 'Test run' });
});

test('photograph, monthly accrual, Excel export and account-link safety', async () => {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWmjOwAAAABJRU5ErkJggg==', 'base64');
    const form = (buffer, type, name) => {
        const data = new FormData();
        data.append('photo', new Blob([buffer], { type }), name);
        return data;
    };
    await denied('hr', 'POST', `/api/hr/employees/${ids.alice}/photo`, form(Buffer.from('%PDF-1.4 not an image'), 'application/pdf', 'x.pdf'), /image/);
    await ok('hr', 'POST', `/api/hr/employees/${ids.alice}/photo`, form(png, 'image/png', 'a.png'));
    const photo = await api('alice', 'GET', '/api/hr/me/photo');
    assert.equal(photo.type, 'image/png');
    assert.ok(photo.data.equals(png));
    await denied('bob', 'GET', `/api/hr/employees/${ids.alice}/photo`);
    await denied('otherhr', 'GET', `/api/hr/employees/${ids.alice}/photo`);
    const detail = await ok('hr', 'GET', `/api/hr/employees/${ids.alice}`);
    assert.equal(detail.has_photo, true);
    assert.equal(detail.photo_key, undefined, 'the storage key must not leave the server');

    // One twelfth per month: in the first month of a leave year only one day of twelve is earned.
    const study = (await ok('hr', 'POST', '/api/hr/leave/types', { name: 'Study leave', code: 'STUDY', annual_entitlement_days: 12, accrual_method: 'monthly' })).type;
    await denied('alice', 'POST', '/api/hr/me/leave', { leave_type_id: study.id, start_date: '2999-01-14', end_date: '2999-01-15' }, /Insufficient/);
    await ok('alice', 'POST', '/api/hr/me/leave', { leave_type_id: study.id, start_date: '2999-01-14', end_date: '2999-01-14' });
    const types = await ok('hr', 'GET', '/api/hr/leave/types');
    assert.ok(types.some((t) => t.code === 'EMERGENCY'), 'emergency leave is seeded');

    for (const [who, url] of [['hr', '/api/hr/reports/directory?format=xlsx'], ['finance', `/api/hr/payroll/${ids.run}/export?format=xlsx`]]) {
        const res = await api(who, 'GET', url);
        assert.match(res.type, /spreadsheetml/, url);
        assert.equal(res.data.subarray(0, 2).toString(), 'PK', url);
    }

    // The user form must not be able to attach a new account to somebody's employee record,
    // not even for an administrator; only HR links accounts.
    await ok('admin', 'POST', '/api/users', { first_name: 'Mallory', last_name: 'Test', username: 't_mallory', email: 'mallory@example.test', phone: '+251922222222', password: PASSWORD, role: (await q("SELECT id FROM Roles WHERE role = 'Employee'"))[0].id, employee_id: ids.boss, active: true, confirmed: true });
    const [mallory] = await q("SELECT employee_id FROM Users WHERE username = 't_mallory'");
    assert.ok(mallory, 'user was created');
    assert.equal(mallory.employee_id, null);
});

test('regression: registration, verification, properties, rental requests, queues, subscriptions, notifications, dashboards, users and roles', async () => {
    const register = async (key, role, phone) => {
        const account = { first_name: key, last_name: 'Test', username: `reg_${key}`, email: `reg_${key}@example.test`, phone, password: PASSWORD, role };
        await ok(null, 'POST', '/api/auth/register', account);
        const login = await ok(null, 'POST', '/api/auth/login', { userOrEmail: account.username, password: PASSWORD });
        assert.ok(login.accessToken, `${role} can sign in`);
        users[key] = { token: login.accessToken };
    };
    await register('renter', 'tenant', '+251933000001');
    await register('owner', 'landlord', '+251933000002');

    // Landlord registration and verification.
    const landlordForm = (fields, files = {}) => {
        const form = new FormData();
        Object.entries(fields).forEach(([name, value]) => form.append(name, value));
        Object.entries(files).forEach(([name, content]) => form.append(name, new Blob([content]), `${name}.pdf`));
        return form;
    };
    const identity = { _national_id: 'ID-1', _ownership_claim: 'owner' };
    const papers = { id_file: '%PDF-1.4 id', ownership_file: '%PDF-1.4 deed' };
    const landlordFiles = () => (fs.existsSync(path.join(STORAGE, 'landlords')) ? fs.readdirSync(path.join(STORAGE, 'landlords')) : []);
    await denied('owner', 'POST', '/api/landlords', landlordForm({ ...identity, _national_id: '  ' }, papers), /ID number is required/);
    await denied('owner', 'POST', '/api/landlords', landlordForm(identity, { ownership_file: papers.ownership_file }), /ID document is required/);
    await denied('owner', 'POST', '/api/landlords', landlordForm(identity, { id_file: papers.id_file }), /ownership document is required/);
    // Details typed into the request are not a document, and could name somebody else's file.
    const forged = JSON.stringify([{ type: 'private', key: 'documents/x.pdf' }]);
    await denied('owner', 'POST', '/api/landlords', { ...identity, _id_document: forged, _ownership_document: forged }, /ID document is required/);
    await denied('owner', 'POST', '/api/landlords', landlordForm(identity, { ...papers, ownership_file: 'MZ program' }), /Only PDF/);
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.deepEqual(landlordFiles(), [], 'a refused registration leaves no file');

    const profile = await ok('owner', 'POST', '/api/landlords', landlordForm({ ...identity, _business_name: 'Test Homes', _city: 'Addis Ababa' }, papers));
    await denied('owner', 'PUT', '/api/landlords', { id: profile.id, _national_id: '' }, /ID number is required/);
    await ok('owner', 'PUT', '/api/landlords', { id: profile.id, _city: 'Adama', _id_document: forged });

    // Documents: private, for the landlord and the people who verify them.
    await createUser('inspector', 'Inspector');
    await createUser('otherinspector', 'Inspector', 2);
    const stored = await ok('owner', 'GET', `/api/landlords/${profile.id}`);
    assert.equal(stored.id_document.length, 1);
    assert.equal(stored.id_document[0].key, undefined, 'the storage key must not leave the server');
    const idUrl = stored.id_document[0].download_path;
    for (const who of ['owner', 'admin', 'inspector']) {
        const file = await api(who, 'GET', idUrl);
        assert.equal(file.status, 200, `${who} opens the document`);
        assert.equal(file.data.toString(), papers.id_file);
    }
    await ok('inspector', 'GET', `/api/landlords/${profile.id}`);
    assert.ok((await ok('inspector', 'GET', '/api/landlords')).some((l) => l.id === profile.id), 'an inspector sees the landlords of their client');
    assert.ok(!(await ok('otherinspector', 'GET', '/api/landlords')).some((l) => l.id === profile.id), 'but not those of another client');
    for (const who of [null, 'renter', 'hr', 'otherinspector']) await denied(who, 'GET', idUrl);
    await denied('otherinspector', 'GET', `/api/landlords/${profile.id}`);
    for (const bad of ['id_document/9', 'national_id/0']) await denied('owner', 'GET', `/api/landlords/${profile.id}/documents/${bad}`);
    const pending = await ok('inspector', 'GET', '/api/admin/pending');
    assert.ok(pending.landlords.some((l) => l.id === profile.id));
    assert.ok(!JSON.stringify(pending).includes('storage') && pending.landlords.every((l) => !l.id_document));
    // Changing the claim replaces the document and deletes the old file.
    await ok('owner', 'PUT', '/api/landlords', landlordForm({ id: profile.id, _ownership_claim: 'authorized' }, { authorization_file: '%PDF-1.4 letter' }));
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.equal(landlordFiles().length, 2);
    await denied('owner', 'PUT', '/api/landlords/verify', { id: profile.id, _status: 'verified' });
    await ok('admin', 'PUT', '/api/landlords/verify', { id: profile.id, _status: 'verified' });

    // A landlord sees their own profile in the list and nobody else's; a tenant sees no list.
    await register('owner2', 'landlord', '+251933000003');
    const other = await ok('owner2', 'POST', '/api/landlords', landlordForm({ ...identity, _national_id: 'ID-2', _business_name: 'Other Homes' }, papers));
    await denied('owner2', 'GET', idUrl);
    assert.deepEqual((await ok('owner', 'GET', '/api/landlords')).map((l) => l.id), [profile.id]);
    assert.deepEqual((await ok('owner2', 'GET', '/api/landlords')).map((l) => l.id), [other.id]);
    await denied('renter', 'GET', '/api/landlords');
    const everyone = (await ok('admin', 'GET', '/api/landlords')).map((l) => l.id);
    assert.ok(everyone.includes(profile.id) && everyone.includes(other.id), 'an administrator sees every landlord');

    // Subscription management, then property management.
    await denied('owner', 'POST', '/api/properties', { _title: 'Flat' }, /subscription/i);
    await ok('admin', 'POST', '/api/subscriptions/plans', { code: 'test_plan', name: 'Test plan', price: 100, price_cents: 10000, currency: 'ETB', min_properties: 0, max_properties: 5 });
    const [plan] = await q('SELECT id FROM SubscriptionPlans ORDER BY id DESC LIMIT 1');
    const invoice = await ok('owner', 'POST', '/api/subscriptions/billing/subscribe', { plan_id: plan.id, payment_method: 'bank_transfer', payment_reference: 'REF-1' });
    const [bill] = await q('SELECT id FROM SubscriptionBillings ORDER BY id DESC LIMIT 1');
    assert.ok(invoice && bill, 'an invoice was raised');
    await ok('admin', 'PUT', `/api/subscriptions/billing/${bill.id}`, { status: 'paid' });
    await ok('owner', 'GET', '/api/subscriptions/me');
    await ok('owner', 'POST', '/api/properties', { _title: 'Two-bedroom flat', _city: 'Addis Ababa', _price: 9000, _currency: 'ETB', _bedrooms: 2 });
    const [property] = await q("SELECT id FROM Properties WHERE title = 'Two-bedroom flat'");
    await ok('admin', 'PUT', '/api/properties/verify', { id: property.id, _status: 'verified' });
    const listed = await ok(null, 'GET', '/api/public/properties');
    assert.ok(JSON.stringify(listed).includes('Two-bedroom flat'), 'the verified property is public');

    // Rental requests and queues.
    await ok('renter', 'POST', '/api/rental-requests', { _property_id: property.id, _message: 'Interested' });
    await ok('renter', 'GET', '/api/rental-requests');
    await ok('renter', 'GET', '/api/queue/my');
    await ok('owner', 'GET', `/api/queue/property/${property.id}`);

    // Notifications and the existing dashboards.
    for (const who of ['renter', 'owner', 'admin']) {
        await ok(who, 'GET', '/api/notifications');
        await ok(who, 'GET', '/api/dashboard/overview');
    }
    await ok('admin', 'GET', '/api/admin/dashboard');

    // User and role management.
    await ok('admin', 'GET', '/api/users');
    await ok('admin', 'POST', '/api/roles', { role: 'Regression Role', plural: 'Regression Roles', color: '#000000' });
    const roles = await ok('admin', 'GET', '/api/roles');
    assert.ok(JSON.stringify(roles).includes('Regression Role'));

    // Rental users have no way into HR.
    await denied('renter', 'GET', '/api/hr/employees');
    await denied('owner', 'GET', '/api/hr/payroll');
});

test('password reset: emailed link, one use, expiry and limits', async () => {
    await createUser('forgetful', 'Tenant');
    await createUser('disabled', 'Tenant');
    await q('UPDATE Users SET active = 0 WHERE id = ?', [users.disabled.id]);
    await q("UPDATE Users SET refresh_token = 'old-session' WHERE id = ?", [users.forgetful.id]);
    const ask = (email) => api(null, 'POST', '/api/auth/reset_password', { email });
    const change = (resetToken, newPassword) => api(null, 'POST', '/api/auth/set_new_password', { resetToken, newPassword });
    const login = (password) => api(null, 'POST', '/api/auth/login', { userOrEmail: 'forgetful@example.test', password });
    const linkOf = (mail) => new URL(/href="([^"]+)"/.exec(mail.body)[1]);

    // Unknown and disabled accounts get the same answer, and no email.
    const unknown = await ask('nobody@example.test');
    const disabled = await ask('disabled@example.test');
    assert.equal(mailbox.length, 0);

    const first = await ask('forgetful@example.test');
    assert.equal(first.status, 200);
    assert.deepEqual([unknown.data, disabled.data], [first.data, first.data]);
    assert.equal(mailbox.length, 1);
    assert.deepEqual(mailbox[0].to, ['forgetful@example.test']);
    const link = linkOf(mailbox[0]);
    assert.equal(link.origin + link.pathname, 'http://localhost:5173/auth/reset-password');
    const token = link.searchParams.get('token');

    // The database holds a fingerprint, not the link, and the link is not a login.
    const [row] = await q('SELECT reset_password_token AS stored FROM Users WHERE id = ?', [users.forgetful.id]);
    assert.match(row.stored, /^[0-9a-f]{64}$/);
    assert.notEqual(row.stored, token);
    assert.throws(() => jwt.verify(token, process.env.ACCESS_TOKEN_SECRET));

    // A newer link replaces the older one.
    await ask('forgetful@example.test');
    const latest = linkOf(mailbox[1]).searchParams.get('token');
    assert.ok((await change(token, 'New-Passw0rd!')).data.error, 'the older link is refused');

    // Wrong input is refused with an answer.
    for (const bad of [undefined, '', 'abc', { a: 1 }, row.stored, users.forgetful.token]) {
        assert.equal((await change(bad, 'New-Passw0rd!')).data.error, true);
    }
    const expired = jwt.sign({ id: users.forgetful.id }, `${process.env.ACCESS_TOKEN_SECRET}:reset-password`, { expiresIn: -10 });
    assert.equal((await change(expired, 'New-Passw0rd!')).data.error, true);
    assert.equal((await change(latest, '123')).data.error, true, 'short passwords are refused');

    // The link works once, and ends the old session.
    assert.ok(!(await change(latest, 'New-Passw0rd!')).data.error);
    assert.equal((await change(latest, 'Other-Passw0rd!')).data.error, true);
    const [after] = await q('SELECT refresh_token FROM Users WHERE id = ?', [users.forgetful.id]);
    assert.equal(after.refresh_token, '');
    assert.equal((await login(PASSWORD)).status, 401);
    assert.ok((await login('New-Passw0rd!')).data.accessToken);

    // Three requests per address in 15 minutes.
    assert.equal((await ask('forgetful@example.test')).status, 200);
    assert.equal((await ask('Forgetful@example.test')).status, 429);
    assert.equal((await ask('')).status, 400);
});
