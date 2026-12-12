import { apiSlice } from "@/app/api/apiSlice";
import { encryptLoginCredentials } from "@/utils/encryption";

export const authApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (credentials) => ({
        url: "/api/auth/login",
        method: "POST",
        body: encryptLoginCredentials(credentials),
      }),
    }),
    register: builder.mutation({
      query: (body) => ({
        url: "/api/auth/register",
        method: "POST",
        body,
      }),
    }),
    logout: builder.mutation({
      query: () => ({
        url: "/api/user/logout",
        method: "DELETE",
      }),
    }),
    refreshToken: builder.mutation({
      query: () => ({
        url: "/api/user/token/reqtoken",
        method: "POST",
      }),
    }),
    resetPassword: builder.mutation({
      query: (body) => ({
        url: "/api/auth/reset_password",
        method: "POST",
        body,
      }),
    }),
    setNewPassword: builder.mutation({
      query: (body) => ({
        url: "/api/auth/set_new_password",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useRefreshTokenMutation,
  useResetPasswordMutation,
  useSetNewPasswordMutation,
} = authApiSlice;
