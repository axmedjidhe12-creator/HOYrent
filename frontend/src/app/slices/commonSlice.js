import { createSlice } from "@reduxjs/toolkit";
import roles from "./role";

const initialState = {
  // Common UI state
  openSidebar: false,
  header: "",
  subtitle: "Please fill out the form below with the necessary information.",
  // Use a map to store IDs for different features to avoid conflicts
  editIds: sessionStorage.getItem("hoyrent_edit_ids") 
    ? JSON.parse(sessionStorage.getItem("hoyrent_edit_ids")) 
    : {},
  bulkEditIds: [],

  // Permissions configuration (mapping of feature -> required strings)
  permissions: {
    ...roles,
  },
};

const commonSlice = createSlice({
  name: "common",
  initialState,
  reducers: {
    setSidebar: (state, action) => {
      state.openSidebar = action.payload;
    },
    setEditId: (state, action) => {
      // Expecting payload: { feature: string, id: number|string }
      const { feature, id } = action.payload;
      if (feature) {
        state.editIds[feature] = id;
        sessionStorage.setItem("hoyrent_edit_ids", JSON.stringify(state.editIds));
      }
    },
    setBulkEditIds: (state, action) => {
      state.bulkEditIds = action.payload ?? [];
    },
  },
});

export const selectEditId = (feature) => (state) => state.common.editIds[feature] || 0;

export const { setSidebar, setEditId, setBulkEditIds } = commonSlice.actions;
export default commonSlice.reducer;
