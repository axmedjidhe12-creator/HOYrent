import { toast } from "sonner";

import { translate } from "./translate";

/** Toasts are drawn inside sonner, so their texts are translated on the way in. */
export function translateToasts() {
  for (const kind of ["success", "error", "info", "warning", "message", "loading"]) {
    const show = toast[kind];
    toast[kind] = (message, options) =>
      show(
        translate(message),
        options && { ...options, description: translate(options.description) }
      );
  }
}
