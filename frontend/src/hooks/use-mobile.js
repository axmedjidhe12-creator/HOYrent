import * as React from "react"

/** True while the window matches a CSS media query. */
export function useMediaQuery(query) {
  const subscribe = React.useCallback((onChange) => {
    const list = window.matchMedia(query)
    list.addEventListener("change", onChange)
    return () => list.removeEventListener("change", onChange)
  }, [query])

  return React.useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

/** Below 768px: tables and charts use their phone layout. */
export function useIsMobile() {
  return useMediaQuery("(max-width: 767px)")
}
