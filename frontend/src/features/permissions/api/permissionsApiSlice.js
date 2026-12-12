import { apiSlice } from "@/app/api/apiSlice";

export const permissionsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getPermissions: builder.query({
      query: () => "/api/roles/permissions",
      providesTags: ["Permissions"],
    }),
    getGroupedPermissions: builder.query({
      query: () => "/api/roles/permissions_grouped",
      providesTags: ["Permissions"],
    }),
  }),
});

export const {
  useGetPermissionsQuery,
  useGetGroupedPermissionsQuery,
} = permissionsApiSlice;
