import { useHrAction, useHrQuery } from "@/features/hr/lib/useHr";

export const useGetPositionsQuery = () => useHrQuery("/positions");

export function usePositionActions() {
  const [run, busy] = useHrAction();
  return {
    busy,
    createPosition: (body) => run("/positions", body),
    updatePosition: (id, body) => run(`/positions/${id}`, body, "PUT"),
    deletePosition: (id) => run(`/positions/${id}`, undefined, "DELETE"),
  };
}
