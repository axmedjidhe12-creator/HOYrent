import { useCallback } from "react";
import { toast } from "sonner";
import { useDownload } from "@/hooks/useDownload";
import { usePermissions } from "@/hooks/usePermissions";
import { useHrGetQuery, useHrSendMutation } from "../api/hrApiSlice";

/** GET an HR resource. The API reports business errors as `{ error: true }`. */
export function useHrQuery(url, params, { skip = false } = {}) {
  const clean = params
    ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined))
    : undefined;
  const { data, isLoading, isFetching, error } = useHrGetQuery({ url, params: clean }, { skip });
  const failure = data?.error ? data.message : error ? error.data?.message || "Could not load the data" : null;
  return {
    data: failure ? undefined : data,
    loading: isLoading || (isFetching && !data),
    error: failure,
  };
}

/** Run an HR write. Shows the server message and resolves to the response, or null on failure. */
export function useHrAction() {
  const [send, { isLoading }] = useHrSendMutation();
  const run = useCallback(
    async (url, body, method = "POST") => {
      try {
        const result = await send({ url, body, method }).unwrap();
        if (result?.error) {
          toast.error(result.message || "Something went wrong");
          return null;
        }
        if (result?.message) toast.success(result.message);
        return result;
      } catch (err) {
        toast.error(err?.data?.message || "Something went wrong");
        return null;
      }
    },
    [send]
  );
  return [run, isLoading];
}

/** Download a protected HR file (PDF, CSV, document). */
export function useHrDownload() {
  const download = useDownload();
  return useCallback((url, filename) => download(`/api/hr${url}`, filename), [download]);
}

/** `can("Manage Salary", …)` — Super Admin can do everything. */
export function useCan() {
  const { canAccess, isSuperAdmin } = usePermissions();
  return useCallback((...permissions) => isSuperAdmin || canAccess(permissions), [canAccess, isSuperAdmin]);
}
