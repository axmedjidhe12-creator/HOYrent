import { useHrAction, useHrQuery } from "@/features/hr/lib/useHr";

export const useGetLoansQuery = (params) => useHrQuery("/loans", params);
export const useGetLoanQuery = (id) => useHrQuery(`/loans/${id}`, undefined, { skip: !id });

export function useLoanActions() {
  const [run, busy] = useHrAction();
  return {
    busy,
    createLoan: (body) => run("/loans", body),
    decideLoan: (id, body) => run(`/loans/${id}/decision`, body),
    disburseLoan: (id, body) => run(`/loans/${id}/disburse`, body),
    recordRepayment: (id, body) => run(`/loans/${id}/repayments`, body),
    cancelLoan: (id) => run(`/loans/${id}/cancel`),
  };
}
