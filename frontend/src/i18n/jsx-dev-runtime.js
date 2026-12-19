/** The development version of jsx-runtime.js. */
import * as runtime from "react/jsx-dev-runtime";

import { translateProps } from "./props";

export const Fragment = runtime.Fragment;
export const jsxDEV = (type, props, ...rest) =>
  runtime.jsxDEV(type, translateProps(type, props), ...rest);
