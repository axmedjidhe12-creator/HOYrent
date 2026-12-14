import { useHrAction, useHrDownload, useHrQuery } from "@/features/hr/lib/useHr";

export const useGetMyRecordQuery = () => useHrQuery("/me");
export const useGetMyAttendanceQuery = (params) => useHrQuery("/me/attendance", params);
export const useGetMyLeaveQuery = () => useHrQuery("/me/leave");
export const useGetMyPayslipsQuery = () => useHrQuery("/me/payslips");
export const useGetMyLoansQuery = () => useHrQuery("/me/loans");
export const useGetMyDocumentsQuery = () => useHrQuery("/me/documents");
export const useGetMyOnboardingQuery = () => useHrQuery("/me/onboarding");

export function useSelfServiceActions() {
  const [run, busy] = useHrAction();
  const download = useHrDownload();
  return {
    busy,
    updateContact: (body) => run("/me", body, "PUT"),
    checkIn: () => run("/me/check-in"),
    checkOut: () => run("/me/check-out"),
    requestCorrection: (body) => run("/me/corrections", body),
    cancelCorrection: (id) => run(`/me/corrections/${id}/cancel`),
    requestLeave: (body) => run("/me/leave", body),
    cancelLeave: (id) => run(`/me/leave/${id}/cancel`),
    respondToLeave: (id, body) => run(`/me/leave/${id}/respond`, body),
    applyForLoan: (body) => run("/me/loans", body),
    cancelLoan: (id) => run(`/me/loans/${id}/cancel`),
    downloadPayslip: (id) => download(`/payslips/${id}/pdf`),
    downloadDocument: (id, name) => download(`/me/documents/${id}/download`, name),
  };
}
