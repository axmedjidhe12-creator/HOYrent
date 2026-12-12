import { apiSlice } from "@/app/api/apiSlice";

export const rentalAdminApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getRentalAdminDashboard: builder.query({
      query: () => "/api/admin/dashboard",
      providesTags: ["AdminDashboard"],
    }),
    getPendingVerifications: builder.query({
      query: () => "/api/admin/pending",
      providesTags: ["Verifications"],
    }),
    getVerificationLogs: builder.query({
      query: (params = {}) => ({
        url: "/api/admin/verifications",
        params,
      }),
      providesTags: ["Verifications"],
    }),
  }),
});

export const {
  useGetRentalAdminDashboardQuery,
  useGetPendingVerificationsQuery,
  useGetVerificationLogsQuery,
} = rentalAdminApiSlice;
