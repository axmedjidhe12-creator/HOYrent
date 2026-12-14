import { useHrQuery } from "./useHr";

/** Loads an HR list and picks one record by id, for edit pages of resources without a single-record endpoint. */
export function useListRecord(url, id, what = "Record") {
  const { data, loading, error } = useHrQuery(url);
  const rows = Array.isArray(data) ? data : data?.data || [];
  const record = rows.find((row) => String(row.id) === String(id)) || null;
  return { record, loading, error: error || (!loading && data && !record ? `${what} not found` : null) };
}
