import { apiSlice } from "@/app/api/apiSlice";

export const profileApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    changePassword: builder.mutation({
      query: (data) => ({
        url: "/api/users/profile/update",
        method: "PUT",
        body: data,
      }),
    }),
  }),
});

export const { useChangePasswordMutation } = profileApiSlice;
