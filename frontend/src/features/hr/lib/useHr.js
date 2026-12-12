import { useCallback } from "react";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { env } from "@/config/env";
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

/** Download a protected file (PDF, CSV, document) with the access token. */
export function useHrDownload() {
  const token = useSelector((state) => state.auth.token);
  return useCallback(
    async (url, filename) => {
      try {
        const response = await fetch(`${env.apiUrl}/api/hr${url}`, {
          headers: { authorization: `Bearer ${token}` },
          credentials: "include",
        });
        if (!response.ok || response.headers.get("content-type")?.includes("application/json")) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body.message || "Download failed");
        }
        const header = response.headers.get("content-disposition") || "";
        const link = document.createElement("a");
        link.href = URL.createObjectURL(await response.blob());
        link.download = filename || decodeURIComponent(header.split('filename="')[1]?.split('"')[0] || "download");
        link.click();
        URL.revokeObjectURL(link.href);
      } catch (err) {
        toast.error(err.message);
      }
    },
    [token]
  );
}

/** `can("Manage Salary", …)` — Super Admin can do everything. */
export function useCan() {
  const { canAccess, isSuperAdmin } = usePermissions();
  return useCallback((...permissions) => isSuperAdmin || canAccess(permissions), [canAccess, isSuperAdmin]);
}
