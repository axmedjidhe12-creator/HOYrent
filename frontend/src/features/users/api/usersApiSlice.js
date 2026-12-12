import { apiSlice } from "@/app/api/apiSlice";

export const usersApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query({
      query: () => "/api/users",
      providesTags: ["Users"],
    }),
    getUser: builder.query({
      query: (id) => `/api/users/${id}`,
      providesTags: ["Users"],
    }),
    createUser: builder.mutation({
      query: (data) => ({
        url: "/api/users",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Users", "Roles", "Activities"],
    }),
    updateUser: builder.mutation({
      query: (data) => ({
        url: "/api/users",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Users", "Roles", "Activities"],
    }),
    deleteUser: builder.mutation({
      query: (data) => ({
        url: "/api/users",
        method: "DELETE",
        body: data,
      }),
      invalidatesTags: ["Users", "Roles", "Activities"],
    }),
  }),
});

export const {
  useGetUsersQuery,
  useGetUserQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} = usersApiSlice;
