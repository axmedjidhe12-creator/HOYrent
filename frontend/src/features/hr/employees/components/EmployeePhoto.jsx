import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { env } from "@/config/env";

/** The photograph is private, so it is fetched with the access token and shown from memory. */
export function EmployeePhoto({ url, hasPhoto, version, name = "" }) {
  const token = useSelector((state) => state.auth.token);
  const [src, setSrc] = useState(null);

  useEffect(() => {
    if (!hasPhoto) return undefined;
    let active = true;
    let objectUrl;
    fetch(`${env.apiUrl}/api/hr${url}`, { headers: { authorization: `Bearer ${token}` }, credentials: "include" })
      .then((response) => (response.ok && response.headers.get("content-type")?.startsWith("image/") ? response.blob() : null))
      .then((blob) => {
        if (!blob || !active) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url, hasPhoto, version, token]);

  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  return (
    <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted text-lg font-semibold text-muted-foreground">
      {hasPhoto && src ? <img src={src} alt={`Photograph of ${name}`} className="size-full object-cover" /> : initials}
    </div>
  );
}
