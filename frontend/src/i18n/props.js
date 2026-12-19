import { isTranslating, translate } from "./translate";

/** Text attributes that are read or shown as they are, on any element. */
const TEXT_PROPS = ["placeholder", "aria-label", "alt"];

const translateChild = (child) => (typeof child === "string" ? translate(child) : child);

/** The same props with their texts in the chosen language. `translate="no"` keeps them as written. */
export function translateProps(type, props) {
  if (!isTranslating() || !props || props.translate === "no") return props;

  let next = props;
  const set = (name, value) => {
    if (value === next[name]) return;
    if (next === props) next = { ...props };
    next[name] = value;
  };

  const { children } = props;
  if (typeof children === "string") set("children", translate(children));
  else if (Array.isArray(children) && children.some((child) => typeof child === "string")) {
    set("children", children.map(translateChild));
  }
  for (const name of TEXT_PROPS) {
    if (typeof props[name] === "string") set(name, translate(props[name]));
  }
  if (typeof type === "string" && typeof props.title === "string") set("title", translate(props.title));
  return next;
}
