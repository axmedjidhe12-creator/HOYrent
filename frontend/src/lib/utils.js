import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The custom names in index.css; without them twMerge reads "text-h1" as a colour.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["hero", "hero-mobile", "h1", "h2", "h3", "stat", "price"],
      container: ["page"],
    },
  },
});

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
