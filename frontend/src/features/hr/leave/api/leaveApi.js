import { useHrAction, useHrDownload, useHrQuery } from "@/features/hr/lib/useHr";

export const useGetLeaveRequestsQuery = (params) => useHrQuery("/leave/requests", params);
export const useGetLeaveBalancesQuery = (params) => useHrQuery("/leave/balances", params);
export const useGetBalanceTransactionsQuery = (balanceId) => useHrQuery(`/leave/balances/${balanceId}/transactions`, undefined, { skip: !balanceId });
export const useGetLeaveTypesQuery = () => useHrQuery("/leave/types");

export function useLeaveActions() {
  const [run, busy] = useHrAction();
  const download = useHrDownload();
  return {
    busy,
    createRequest: (body) => run("/leave/requests", body),
    decideRequest: (id, body) => run(`/leave/requests/${id}/decision`, body),
    cancelRequest: (id) => run(`/leave/requests/${id}/cancel`),
    downloadDocument: (id) => download(`/leave/requests/${id}/document`),
    adjustBalance: (body) => run("/leave/balances/adjust", body),
    createType: (body) => run("/leave/types", body),
    updateType: (id, body) => run(`/leave/types/${id}`, body, "PUT"),
  };
}
