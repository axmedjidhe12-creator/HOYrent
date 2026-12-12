import { useSelector } from "react-redux";
import {
  selectAppName,
  selectAppTagline,
  selectBranding,
} from "@/features/settings/store/brandingSlice";

export function useBranding() {
  return useSelector(selectBranding);
}

export function useAppName() {
  return useSelector(selectAppName);
}

export function useAppTagline() {
  return useSelector(selectAppTagline);
}
