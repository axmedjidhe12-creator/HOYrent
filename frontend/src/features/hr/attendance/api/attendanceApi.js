import { useHrAction, useHrQuery } from "@/features/hr/lib/useHr";

export const useGetAttendanceQuery = (params) => useHrQuery("/attendance", params);
export const useGetAttendanceSummaryQuery = (params) => useHrQuery("/attendance/summary", params);
export const useGetCorrectionsQuery = (params) => useHrQuery("/attendance/corrections", params);
export const useGetSchedulesQuery = () => useHrQuery("/attendance/schedules");
export const useGetHolidaysQuery = () => useHrQuery("/attendance/holidays");

export function useAttendanceActions() {
  const [run, busy] = useHrAction();
  return {
    busy,
    createRecord: (body) => run("/attendance", body),
    createBulk: (body) => run("/attendance/bulk", body),
    correctRecord: (id, body) => run(`/attendance/${id}`, body, "PUT"),
    deleteRecord: (id) => run(`/attendance/${id}`, undefined, "DELETE"),
    reviewCorrection: (id, body) => run(`/attendance/corrections/${id}/review`, body),
    createSchedule: (body) => run("/attendance/schedules", body),
    updateSchedule: (id, body) => run(`/attendance/schedules/${id}`, body, "PUT"),
    createHoliday: (body) => run("/attendance/holidays", body),
    deleteHoliday: (id) => run(`/attendance/holidays/${id}`, undefined, "DELETE"),
  };
}
