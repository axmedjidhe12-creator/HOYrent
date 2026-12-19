import { translate } from "@/i18n/translate";

/** A day on a chart axis: "Dec 19", in the chosen language. */
export const formatDay = (value) =>
  translate(new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" }));
