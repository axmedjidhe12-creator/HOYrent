import { useHrAction, useHrQuery } from "@/features/hr/lib/useHr";

export const useGetHrSettingsQuery = () => useHrQuery("/settings");

export function useSettingsActions() {
  const [run, busy] = useHrAction();
  return { busy, updateSettings: (body) => run("/settings", body, "PUT") };
}
