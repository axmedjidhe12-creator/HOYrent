import { useHrQuery } from "@/features/hr/lib/useHr";

/** Shared HR lookups: departments, positions, employees, leave types and currencies. */
export const useGetLookupsQuery = (options) => useHrQuery("/lookups", undefined, options);

/** System users that are not yet linked to an employee record. */
export const useGetLinkableUsersQuery = (options) => useHrQuery("/lookups/linkable-users", undefined, options);
