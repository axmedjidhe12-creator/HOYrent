import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";

import { request } from "./api";

/** Loads `path` each time the screen is shown. Pass null to load nothing. */
export function useData(path) {
  const [state, setState] = useState({ data: null, error: "", loading: Boolean(path) });

  const reload = useCallback(async () => {
    if (!path) return setState({ data: null, error: "", loading: false });
    setState((current) => ({ ...current, error: "", loading: true }));
    try {
      setState({ data: await request(path), error: "", loading: false });
    } catch (e) {
      setState({ data: null, error: e.message, loading: false });
    }
  }, [path]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { ...state, reload };
}
