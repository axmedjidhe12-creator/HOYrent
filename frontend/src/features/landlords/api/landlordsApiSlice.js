import { apiSlice } from "@/app/api/apiSlice";

export const landlordsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getLandlords: builder.query({
      query: () => "/api/landlords",
      providesTags: ["Landlords"],
    }),
    getLandlord: builder.query({
      query: (id) => `/api/landlords/${id}`,
      providesTags: ["Landlords"],
    }),
    getMyLandlordProfile: builder.query({
      query: () => "/api/landlords/me",
      providesTags: ["Landlords"],
    }),
    createLandlord: builder.mutation({
      query: (data) => ({
        url: "/api/landlords",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Landlords"],
    }),
    updateLandlord: builder.mutation({
      query: (data) => ({
        url: "/api/landlords",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Landlords"],
    }),
    verifyLandlord: builder.mutation({
      query: (data) => ({
        url: "/api/landlords/verify",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Landlords", "Verifications", "AdminDashboard"],
    }),
  }),
});

export const {
  useGetLandlordsQuery,
  useGetLandlordQuery,
  useGetMyLandlordProfileQuery,
  useCreateLandlordMutation,
  useUpdateLandlordMutation,
  useVerifyLandlordMutation,
} = landlordsApiSlice;
