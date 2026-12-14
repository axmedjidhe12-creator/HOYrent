import { useHrDownload, useHrQuery } from "@/features/hr/lib/useHr";

export const useGetReportsQuery = () => useHrQuery("/reports");
export const useGetReportQuery = (key, filters) => useHrQuery(`/reports/${key}`, filters, { skip: !key });

export function useReportActions() {
  const download = useHrDownload();
  return { exportReport: (key, query, filename) => download(`/reports/${key}?${query}`, filename) };
}
