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
