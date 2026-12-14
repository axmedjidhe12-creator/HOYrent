import { useHrAction, useHrDownload, useHrQuery } from "@/features/hr/lib/useHr";

export const useGetEmployeesQuery = (params) => useHrQuery("/employees", params);
export const useGetEmployeeQuery = (id) => useHrQuery(`/employees/${id}`);
export const useGetEmployeeDocumentsQuery = (id) => useHrQuery(`/employees/${id}/documents`);
export const useGetEmployeeHistoryQuery = (id) => useHrQuery(`/employees/${id}/history`);

/** Employee writes. Each resolves to the server response, or null on failure. */
export function useEmployeeActions() {
  const [run, busy] = useHrAction();
  const download = useHrDownload();
  return {
    busy,
    createEmployee: (body) => run("/employees", body),
    updateEmployee: (id, body) => run(`/employees/${id}`, body, "PUT"),
    changeStatus: (id, body) => run(`/employees/${id}/status`, body),
    uploadPhoto: (id, body) => run(`/employees/${id}/photo`, body),
    linkUser: (id, body) => run(`/employees/${id}/link-user`, body),
    archiveEmployee: (id, body) => run(`/employees/${id}/archive`, body),
    restoreEmployee: (id) => run(`/employees/${id}/restore`),
    addDocument: (id, body) => run(`/employees/${id}/documents`, body),
    deleteDocument: (documentId) => run(`/employees/documents/${documentId}`, undefined, "DELETE"),
    downloadDocument: (documentId) => download(`/employees/documents/${documentId}/download`),
  };
}
