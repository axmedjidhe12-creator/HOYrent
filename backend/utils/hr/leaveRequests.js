// Leave request workflow shared by the HR routes and employee self-service.
const db = require('../../database');
const Employee = require('../../models/Employee');
const HrLeaveRequest = require('../../models/HrLeaveRequest');
const HrLeaveType = require('../../models/HrLeaveType');
const HrEmployeeDocument = require('../../models/HrEmployeeDocument');
const HrDepartment = require('../../models/HrDepartment');
const { HR, HrError, stamp } = require('./hrAccess');
const { audit } = require('./hrAudit');
const { validateRequest, applyApproval, reverseApproval } = require('./leaveService');
const { notifyPermissionHolders, notifyEmployee } = require('./hrNotify');
const { getUpload, savePrivateFile, removePrivateFile } = require('./hrFiles');
const { today } = require('./workCalendar');
const v = require('./validate');

async function lockEmployee(id, transaction) {
    const employee = await Employee.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!employee) throw new HrError('Employee not found', 404);
    return employee;
}

/** The employee's direct manager and department head (the assigned reviewers). */
async function reviewerEmployeeIds(employee) {
    const department = employee.department_id ? await HrDepartment.findByPk(employee.department_id) : null;
    return [...new Set([employee.manager_id, department?.head_employee_id].filter((id) => id && id !== employee.id))];
}

async function notifyReviewers(req, employee, message) {
    const link = '/hr/leave';
    for (const id of await reviewerEmployeeIds(employee)) await notifyEmployee(req, id, { message, link });
    await notifyPermissionHolders(req, { permissions: [HR.LEAVE_VIEW], message, link });
}

async function saveSupportingDocument(req, employee, file, transaction) {
    const saved = await savePrivateFile(file, 'leave');
    try {
        return await HrEmployeeDocument.create(
            {
                employee_id: employee.id,
                document_type: 'leave_support',
                title: `Leave supporting document - ${saved.original_name}`.slice(0, 250),
                ...saved,
                visible_to_employee: true,
                ...stamp(req),
                record_company_id: employee.record_company_id,
                record_client_id: employee.record_client_id,
            },
            { transaction }
        );
    } catch (err) {
        removePrivateFile(saved.storage_key);
        throw err;
    }
}

/** Create a pending request (body: leave_type_id, start_date, end_date, reason; optional file 'document'). */
async function submitLeave(req, employeeId) {
    const body = req.body || {};
    const start = v.date(body.start_date, { field: 'Start date', required: true });
    const end = v.date(body.end_date, { field: 'End date', required: true });
    const typeId = v.id(body.leave_type_id, { field: 'Leave type', required: true });
    const reason = v.text(body.reason, { field: 'Reason' });
    const file = getUpload(req, 'document');

    const { request, employee, type } = await db.transaction(async (t) => {
        const employee = await lockEmployee(employeeId, t);
        const type = await HrLeaveType.findByPk(typeId, { transaction: t });
        const { days } = await validateRequest(employee, type, start, end, { transaction: t, documentId: file ? 1 : null });
        const document = file ? await saveSupportingDocument(req, employee, file, t) : null;
        const request = await HrLeaveRequest.create(
            {
                employee_id: employee.id,
                leave_type_id: type.id,
                start_date: start,
                end_date: end,
                days,
                reason,
                document_id: document?.id ?? null,
                ...stamp(req),
                record_company_id: employee.record_company_id,
                record_client_id: employee.record_client_id,
            },
            { transaction: t }
        );
        await audit(req, { entity: 'leave_request', entity_id: request.id, employee_id: employee.id, action: 'submit', summary: `${type.name}: ${start} - ${end} (${days} days)` }, t);
        return { request, employee, type };
    });

    await notifyReviewers(req, employee, `${employee.first_name} ${employee.last_name} requested ${type.name} (${start} - ${end})`);
    return request;
}

/** approve | reject | request_info */
async function decideLeave(req, requestId) {
    const decision = v.oneOf(req.body?.decision, ['approve', 'reject', 'request_info'], { field: 'Decision', required: true });
    const comments = v.text(req.body?.comments, { field: 'Comments', required: decision !== 'approve' });
    const status = { approve: 'approved', reject: 'rejected', request_info: 'info_requested' }[decision];
    let skipped = [];

    const { request, type } = await db.transaction(async (t) => {
        const request = await HrLeaveRequest.findByPk(requestId, { transaction: t, lock: t.LOCK.UPDATE });
        if (!['pending', 'info_requested'].includes(request.status)) throw new HrError(`This request is already ${request.status}`);
        const employee = await lockEmployee(request.employee_id, t);
        const type = await HrLeaveType.findByPk(request.leave_type_id, { transaction: t });
        if (decision === 'approve') {
            ({ skipped } = await applyApproval(request, employee, type, { transaction: t, userId: req.user.id }));
        }
        request.status = status;
        request.reviewer_id = req.user.id;
        request.reviewed_at = new Date();
        request.review_comments = comments;
        request.updated_by = req.user.id;
        await request.save({ transaction: t });
        await audit(req, { entity: 'leave_request', entity_id: request.id, employee_id: request.employee_id, action: status, summary: comments }, t);
        return { request, type };
    });

    await notifyEmployee(req, request.employee_id, {
        message:
            status === 'info_requested'
                ? `More information is needed for your ${type.name} request: ${comments}`
                : `Your ${type.name} request (${request.start_date} - ${request.end_date}) was ${status}`,
        link: '/my-hr?tab=leave',
    });
    return { request, skipped };
}

/**
 * Cancel a request. Employees may cancel their own open requests and approved
 * leave that has not started; approvers may cancel any open or approved request.
 */
async function cancelLeave(req, requestId, { asApprover }) {
    return db.transaction(async (t) => {
        const request = await HrLeaveRequest.findByPk(requestId, { transaction: t, lock: t.LOCK.UPDATE });
        if (!['pending', 'info_requested', 'approved'].includes(request.status)) throw new HrError(`A ${request.status} request cannot be cancelled`);
        if (request.status === 'approved') {
            if (!asApprover && request.start_date <= today()) {
                throw new HrError('Leave that has already started can only be cancelled by an approver');
            }
            const employee = await lockEmployee(request.employee_id, t);
            const type = await HrLeaveType.findByPk(request.leave_type_id, { transaction: t });
            await reverseApproval(request, employee, type, { transaction: t, userId: req.user.id });
        }
        request.status = 'cancelled';
        request.updated_by = req.user.id;
        await request.save({ transaction: t });
        await audit(req, { entity: 'leave_request', entity_id: request.id, employee_id: request.employee_id, action: 'cancel', summary: v.text(req.body?.reason) }, t);
        return request;
    });
}

/** Employee answers an information request; the request returns to the queue. */
async function respondLeave(req, requestId) {
    const response = v.text(req.body?.response, { field: 'Response', required: true });
    const file = getUpload(req, 'document');
    const { request, employee } = await db.transaction(async (t) => {
        const request = await HrLeaveRequest.findByPk(requestId, { transaction: t, lock: t.LOCK.UPDATE });
        if (request.status !== 'info_requested') throw new HrError('No information was requested for this leave');
        const employee = await lockEmployee(request.employee_id, t);
        if (file) request.document_id = (await saveSupportingDocument(req, employee, file, t)).id;
        request.reason = [request.reason, `Response: ${response}`].filter(Boolean).join('\n');
        request.status = 'pending';
        request.updated_by = req.user.id;
        await request.save({ transaction: t });
        await audit(req, { entity: 'leave_request', entity_id: request.id, employee_id: employee.id, action: 'respond', summary: response }, t);
        return { request, employee };
    });
    await notifyReviewers(req, employee, `${employee.first_name} ${employee.last_name} replied to your information request`);
    return request;
}

module.exports = { submitLeave, decideLeave, cancelLeave, respondLeave };
