import { apiSlice } from "@/app/api/apiSlice";

export const rolesApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getRoles: builder.query({
      query: () => "/api/roles",
      providesTags: ["Roles"],
    }),
    getUserRoles: builder.query({
      query: () => "/api/roles/user",
      providesTags: ["Roles", "Users"],
    }),
    getMyRole: builder.query({
      query: () => "/api/roles/mine",
      providesTags: ["Roles"],
    }),
    createRole: builder.mutation({
      query: (data) => ({
        url: "/api/roles",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Roles", "Users", "Activities"],
    }),
    updateRole: builder.mutation({
      query: (data) => ({
        url: "/api/roles",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Roles", "Users", "Activities"],
    }),
    deleteRole: builder.mutation({
      query: (data) => ({
        url: "/api/roles",
        method: "DELETE",
        body: data,
      }),
      invalidatesTags: ["Roles", "Users", "Activities"],
    }),
  }),
});

export const {
  useGetRolesQuery,
  useGetUserRolesQuery,
  useGetMyRoleQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
} = rolesApiSlice;
