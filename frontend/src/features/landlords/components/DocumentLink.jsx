import { useDownload } from "@/hooks/useDownload";
import { cn } from "@/lib/utils";

/** A landlord document: private files download with the access token, older ones open by link. */
export function DocumentLink({ doc, className, children }) {
  const download = useDownload();
  const styles = cn("text-left text-sm text-accent-text underline-offset-4 hover:underline", className);

  if (doc?.download_path) {
    return (
      <button type="button" className={styles} onClick={() => download(doc.download_path, doc.filename)}>
        {children}
      </button>
    );
  }
  const href = doc?.filepath || doc?.url;
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer" className={styles}>
      {children}
    </a>
  );
}
