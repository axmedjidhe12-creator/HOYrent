import { useCallback } from "react";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { env } from "@/config/env";

/** Download a protected file from the API with the access token. */
export function useDownload() {
  const token = useSelector((state) => state.auth.token);
  return useCallback(
    async (path, filename) => {
      try {
        const response = await fetch(`${env.apiUrl}${path}`, {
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
