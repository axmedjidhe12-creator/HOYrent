import { useHrQuery } from "@/features/hr/lib/useHr";

export const useGetHrDashboardQuery = () => useHrQuery("/dashboard");
