/** React's JSX runtime, with texts in the chosen language. Set as jsxImportSource in vite.config.js. */
import * as runtime from "react/jsx-runtime";

import { translateProps } from "./props";

export const Fragment = runtime.Fragment;
export const jsx = (type, props, key) => runtime.jsx(type, translateProps(type, props), key);
export const jsxs = (type, props, key) => runtime.jsxs(type, translateProps(type, props), key);
