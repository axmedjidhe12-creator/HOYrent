const { PdfDoc, tablePdf, header, PAGE_W, NAVY, MUTED } = require('./simplePdf');
const { toCents } = require('./money');
const { toXlsx } = require('./xlsx');

const csvCell = (v) => {
    let s = v === null || v === undefined ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // block spreadsheet formula injection
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV with UTF-8 BOM so Excel opens it with the right encoding. */
function toCsv(columns, rows) {
    const head = columns.map((c) => csvCell(c.label)).join(',');
    const body = rows.map((r) =>
        columns.map((c) => csvCell(typeof c.format === 'function' ? c.format(r[c.key], r) : r[c.key])).join(',')
    );
    return `﻿${[head, ...body].join('\r\n')}`;
}

function sendExport(res, { format, filename, title, subtitle, organisation, columns, rows }) {
    const safe = String(filename || 'report').replace(/[^\w.-]/g, '_');
    if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${safe}.csv"`);
        return res.send(toCsv(columns, rows));
    }
    if (format === 'xlsx') {
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${safe}.xlsx"`);
        return res.send(toXlsx({ sheet: title, columns, rows }));
    }
    const pdf = tablePdf({ title, subtitle, organisation, columns, rows });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safe}.pdf"`);
    return res.send(pdf);
}

const fmtMoney = (value, currency) => {
    const cents = toCents(value);
    const abs = Math.abs(cents);
    const whole = Math.floor(abs / 100)
        .toString()
        .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${cents < 0 ? '-' : ''}${currency ? `${currency} ` : ''}${whole}.${String(abs % 100).padStart(2, '0')}`;
};

/** Payslip PDF from a finalised payroll item and its lines. */
function payslipPdf({ organisation, item, run, lines, footer }) {
    const doc = new PdfDoc();
    const cur = item.currency;
    header(doc, {
        title: 'PAYSLIP',
        subtitle: [organisation?.address, organisation?.phone, organisation?.email].filter(Boolean).join('  |  '),
        organisation: organisation?.name,
    });

    const rowsLeft = [
        ['Employee', item.employee_name],
        ['Employee ID', item.employee_code],
        ['Department', item.department_name || '-'],
        ['Position', item.position_title || '-'],
    ];
    const rowsRight = [
        ['Payslip no.', item.payslip_number || '-'],
        ['Pay period', `${run.start_date} to ${run.end_date}`],
        ['Payment date', run.payment_date || '-'],
        ['Payment status', item.payment_status === 'paid' ? 'Paid' : 'Unpaid'],
    ];
    let y = 96;
    rowsLeft.forEach(([k, v], i) => {
        doc.text(40, y + i * 16, k, { size: 8, color: MUTED });
        doc.text(120, y + i * 16, v, { size: 9, bold: i === 0 });
        doc.text(320, y + i * 16, rowsRight[i][0], { size: 8, color: MUTED });
        doc.text(400, y + i * 16, rowsRight[i][1], { size: 9 });
    });
    y += 80;

    const earnings = lines.filter((l) => l.type === 'earning');
    const deductions = lines.filter((l) => l.type === 'deduction');
    const colX = [40, 310];
    const colW = 245;
    ['Earnings', 'Deductions'].forEach((label, idx) => {
        doc.rect(colX[idx], y - 12, colW, 18, [0.94, 0.95, 0.97]);
        doc.text(colX[idx] + 6, y, label, { size: 9, bold: true });
        doc.text(colX[idx] + colW - 6, y, `Amount (${cur})`, { size: 8, bold: true, align: 'right' });
    });
    y += 20;
    const max = Math.max(earnings.length, deductions.length, 1);
    for (let i = 0; i < max; i += 1) {
        [earnings[i], deductions[i]].forEach((l, idx) => {
            if (!l) return;
            doc.text(colX[idx] + 6, y, `${l.name}${l.is_estimate ? ' *' : ''}`, { size: 8.5 });
            doc.text(colX[idx] + colW - 6, y, fmtMoney(l.amount), { size: 8.5, align: 'right' });
        });
        doc.line(40, y + 5, PAGE_W - 40, y + 5, { width: 0.3 });
        y += 16;
    }
    y += 4;
    doc.text(46, y, 'Gross salary', { size: 9, bold: true });
    doc.text(40 + colW - 6, y, fmtMoney(item.total_earnings), { size: 9, bold: true, align: 'right' });
    doc.text(316, y, 'Total deductions', { size: 9, bold: true });
    doc.text(310 + colW - 6, y, fmtMoney(item.total_deductions), { size: 9, bold: true, align: 'right' });

    y += 28;
    doc.rect(40, y - 16, PAGE_W - 80, 30, NAVY);
    doc.text(52, y + 3, 'NET SALARY', { size: 11, bold: true, color: [1, 1, 1] });
    doc.text(PAGE_W - 52, y + 3, fmtMoney(item.net_salary, cur), { size: 13, bold: true, color: [1, 1, 1], align: 'right' });

    y += 40;
    if (Number(item.unpaid_leave_days) || Number(item.absent_days)) {
        doc.text(40, y, `Unpaid leave days: ${Number(item.unpaid_leave_days)}   Absent days: ${Number(item.absent_days)}`, { size: 8, color: MUTED });
        y += 14;
    }
    if (lines.some((l) => l.is_estimate)) {
        doc.text(40, y, '* Calculated with an organisation-configured estimate rule, not a confirmed statutory rate.', { size: 7.5, color: MUTED });
        y += 14;
    }
    if (item.payment_method) {
        doc.text(40, y, `Paid via ${String(item.payment_method).replace('_', ' ')} ${item.payment_account || ''}`, { size: 8, color: MUTED });
        y += 14;
    }
    doc.text(40, 800, footer || 'This payslip was generated electronically by HooyRent HR.', { size: 7.5, color: MUTED });
    return doc.toBuffer();
}

module.exports = { toCsv, sendExport, payslipPdf, fmtMoney };
