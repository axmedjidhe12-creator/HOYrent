// House-and-key mark of the HooyRent logo (viewBox 103 x 166).
export const MARK_PATH = [
  // roof with its eaves
  "M0 45 L51.5 0 L103 45 L96.95 51.9 L51.5 12.2 L6.05 51.9 Z",
  // chimney
  "M74 9 H88 V34 L74 22 Z",
  // walls
  "M14 40 H23 V80 H14 Z",
  "M80 40 H89 V80 H80 Z",
  // floor
  "M14 75 H89 V80 Q89 87 82 87 H21 Q14 87 14 80 Z",
  // key blade with its teeth
  "M38 84 H65 V106 L59 110 V115 L65 119 V128 L61 131 V135 L65 139 V151 L54 165 L52 165 V93 H46 V160 L38 152 Z",
].join(" ");
export const DOOR_PATH = "M41.5 73 V58 A10 10 0 0 1 61.5 58 V73 Z";

/** "HooyRent" → ["Hooy", "Rent"], drawn in two colours; null for any other name. */
export function splitBrandName(name) {
  return /^(hooy)\s*(rent)$/i.exec(name?.trim() ?? "")?.slice(1) ?? null;
}
