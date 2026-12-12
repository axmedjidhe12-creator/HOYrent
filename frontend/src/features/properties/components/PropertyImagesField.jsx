import * as React from "react";
import { ImagePlusIcon, Trash2Icon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Turn API image filepath into a usable src (absolute or relative). */
export function getPropertyImageSrc(image) {
  if (!image) return null;
  if (typeof image === "string") return image;
  return image.url || image.filepath || image.preview || null;
}

/** Keep relative paths when round-tripping images back to the API. */
export function toStoredImage(image) {
  const filepath = image?.filepath || image?.url || "";
  let relative = filepath;
  try {
    relative = new URL(filepath).pathname;
  } catch {
    // already relative
  }
  return {
    filename: image.filename || relative.split("/").pop() || "image",
    filepath: relative,
    mimetype: image.mimetype || "image/jpeg",
    size: image.size || 0,
  };
}

export function normalizePropertyImages(images) {
  if (!images) return [];
  if (Array.isArray(images)) return images.filter(Boolean);
  if (typeof images === "string") {
    try {
      const parsed = JSON.parse(images);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Multi-image picker with live previews for new files and existing uploads.
 * value shape: { existing: object[], files: File[] }
 */
export function PropertyImagesField({
  value = { existing: [], files: [] },
  onChange,
  maxImages = 12,
  disabled = false,
  className,
}) {
  const inputRef = React.useRef(null);
  const [lightbox, setLightbox] = React.useState(null);
  const existing = value.existing || [];
  const files = value.files || [];

  const filePreviews = React.useMemo(
    () =>
      files.map((file) => ({
        file,
        preview: URL.createObjectURL(file),
        name: file.name,
      })),
    [files]
  );

  React.useEffect(() => {
    return () => {
      filePreviews.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, [filePreviews]);

  const total = existing.length + files.length;
  const remaining = Math.max(0, maxImages - total);

  const emit = (nextExisting, nextFiles) => {
    onChange?.({ existing: nextExisting, files: nextFiles });
  };

  const handleSelect = (event) => {
    const selected = Array.from(event.target.files || []);
    if (!selected.length) return;
    const accepted = selected
      .filter((file) => file.type.startsWith("image/"))
      .slice(0, remaining);
    emit(existing, [...files, ...accepted]);
    event.target.value = "";
  };

  const removeExisting = (index) => {
    emit(
      existing.filter((_, i) => i !== index),
      files
    );
  };

  const removeFile = (index) => {
    emit(
      existing,
      files.filter((_, i) => i !== index)
    );
  };

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium">Property images</p>
          <p className="text-xs text-muted-foreground">
            Add up to {maxImages} photos. {total}/{maxImages} selected.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || remaining <= 0}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlusIcon />
          Add images
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          disabled={disabled || remaining <= 0}
          onChange={handleSelect}
        />
      </div>

      {total === 0 ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/30 px-4 py-8 text-center transition-colors hover:bg-muted/50 disabled:pointer-events-none disabled:opacity-50"
        >
          <ImagePlusIcon className="size-8 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium">Upload property photos</p>
            <p className="text-xs text-muted-foreground">
              PNG, JPG, or WEBP — multiple files supported
            </p>
          </div>
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {existing.map((image, index) => {
            const src = getPropertyImageSrc(image);
            return (
              <div
                key={`existing-${image.filepath || index}`}
                className="group relative aspect-[4/3] overflow-hidden rounded-lg border bg-muted"
              >
                <button
                  type="button"
                  className="absolute inset-0"
                  onClick={() => setLightbox({ src, label: image.filename })}
                >
                  <img
                    src={src}
                    alt={image.filename || `Property image ${index + 1}`}
                    className="size-full object-cover"
                  />
                </button>
                <Button
                  type="button"
                  variant="destructive"
                  size="icon-sm"
                  className="absolute top-2 right-2 opacity-0 transition-opacity group-hover:opacity-100"
                  disabled={disabled}
                  onClick={() => removeExisting(index)}
                >
                  <Trash2Icon />
                  <span className="sr-only">Remove image</span>
                </Button>
              </div>
            );
          })}

          {filePreviews.map((item, index) => (
            <div
              key={`file-${item.name}-${index}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-lg border bg-muted"
            >
              <button
                type="button"
                className="absolute inset-0"
                onClick={() => setLightbox({ src: item.preview, label: item.name })}
              >
                <img
                  src={item.preview}
                  alt={item.name}
                  className="size-full object-cover"
                />
              </button>
              <span className="absolute bottom-2 left-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                New
              </span>
              <Button
                type="button"
                variant="destructive"
                size="icon-sm"
                className="absolute top-2 right-2 opacity-0 transition-opacity group-hover:opacity-100"
                disabled={disabled}
                onClick={() => removeFile(index)}
              >
                <Trash2Icon />
                <span className="sr-only">Remove image</span>
              </Button>
            </div>
          ))}

          {remaining > 0 ? (
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-lg border border-dashed bg-muted/20 text-muted-foreground transition-colors hover:bg-muted/40 disabled:pointer-events-none"
            >
              <ImagePlusIcon className="size-5" />
              <span className="text-xs">Add more</span>
            </button>
          ) : null}
        </div>
      )}

      {lightbox ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightbox(null)}
        >
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="absolute top-4 right-4"
            onClick={() => setLightbox(null)}
          >
            <XIcon />
          </Button>
          <img
            src={lightbox.src}
            alt={lightbox.label || "Preview"}
            className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Read-only gallery for property detail / list previews.
 */
export function PropertyImageGallery({ images = [], title = "Property" }) {
  const items = normalizePropertyImages(images);
  const [active, setActive] = React.useState(0);
  const [lightbox, setLightbox] = React.useState(false);

  React.useEffect(() => {
    setActive(0);
  }, [items.length, items[0]?.filepath]);

  if (!items.length) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground">
        No images uploaded
      </div>
    );
  }

  const current = items[Math.min(active, items.length - 1)];
  const currentSrc = getPropertyImageSrc(current);

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        className="relative aspect-[16/10] overflow-hidden rounded-lg border bg-muted"
        onClick={() => setLightbox(true)}
      >
        <img
          src={currentSrc}
          alt={`${title} photo ${active + 1}`}
          className="size-full object-cover"
        />
        <span className="absolute right-3 bottom-3 rounded bg-black/60 px-2 py-1 text-xs text-white">
          {active + 1} / {items.length}
        </span>
      </button>

      {items.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {items.map((image, index) => {
            const src = getPropertyImageSrc(image);
            return (
              <button
                key={`${src}-${index}`}
                type="button"
                onClick={() => setActive(index)}
                className={cn(
                  "relative size-16 shrink-0 overflow-hidden rounded-md border",
                  index === active && "ring-2 ring-ring"
                )}
              >
                <img
                  src={src}
                  alt={`${title} thumbnail ${index + 1}`}
                  className="size-full object-cover"
                />
              </button>
            );
          })}
        </div>
      ) : null}

      {lightbox ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightbox(false)}
        >
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="absolute top-4 right-4"
            onClick={() => setLightbox(false)}
          >
            <XIcon />
          </Button>
          <img
            src={currentSrc}
            alt={`${title} full preview`}
            className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      ) : null}
    </div>
  );
}

export function PropertyThumbnail({ images, alt = "Property", className }) {
  const items = normalizePropertyImages(images);
  const src = getPropertyImageSrc(items[0]);

  if (!src) {
    return (
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded border bg-muted",
          className
        )}
      >
        <ImagePlusIcon className="size-4 text-muted-foreground" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "size-10 shrink-0 overflow-hidden rounded border bg-muted",
        className
      )}
    >
      <img src={src} alt={alt} className="size-full object-cover" />
    </div>
  );
}
