import { useHrAction, useHrDownload, useHrQuery } from "@/features/hr/lib/useHr";

export const useGetPayrollsQuery = (params, options) => useHrQuery("/payroll", params, options);
export const useGetPayrollQuery = (id) => useHrQuery(`/payroll/${id}`);
export const useGetPayrollItemQuery = (payrollId, itemId) => useHrQuery(`/payroll/${payrollId}/items/${itemId}`);
export const useGetPayslipsQuery = (params) => useHrQuery("/payslips", params);

export function usePayrollActions() {
  const [run, busy] = useHrAction();
  const download = useHrDownload();
  return {
    busy,
    createPayroll: (body) => run("/payroll", body),
    /** Workflow steps such as recalculate, submit, approve or lock. */
    runStep: (id, step, body) => run(`/payroll/${id}/${step}`, body),
    recordPayment: (id, body) => run(`/payroll/${id}/payments`, body),
    removeItem: (id, itemId) => run(`/payroll/${id}/items/${itemId}`, undefined, "DELETE"),
    addAdjustment: (id, itemId, body) => run(`/payroll/${id}/items/${itemId}/adjustments`, body),
    deleteAdjustment: (id, adjustmentId) => run(`/payroll/${id}/adjustments/${adjustmentId}`, undefined, "DELETE"),
    exportPayroll: (id, format) => download(`/payroll/${id}/export?format=${format}`),
    downloadPayslip: (payslipId) => download(`/payslips/${payslipId}/pdf`),
  };
}
