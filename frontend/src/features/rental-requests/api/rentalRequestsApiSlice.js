import { apiSlice } from "@/app/api/apiSlice";

export const rentalRequestsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getRentalRequests: builder.query({
      query: (params = {}) => ({
        url: "/api/rental-requests",
        params,
      }),
      providesTags: ["RentalRequests"],
    }),
    getRentalRequest: builder.query({
      query: (id) => `/api/rental-requests/${id}`,
      providesTags: ["RentalRequests"],
    }),
    createRentalRequest: builder.mutation({
      query: (data) => ({
        url: "/api/rental-requests",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["RentalRequests", "Queue", "Properties"],
    }),
    updateRentalRequestStatus: builder.mutation({
      query: (data) => ({
        url: "/api/rental-requests/status",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["RentalRequests", "Queue", "Properties", "AdminDashboard"],
    }),
    // The tenant takes a finished request off their own list; the landlord still sees it.
    hideRentalRequest: builder.mutation({
      query: (id) => ({
        url: "/api/rental-requests/hide",
        method: "PUT",
        body: { id },
      }),
      invalidatesTags: ["RentalRequests"],
    }),
  }),
});

export const {
  useGetRentalRequestsQuery,
  useGetRentalRequestQuery,
  useCreateRentalRequestMutation,
  useUpdateRentalRequestStatusMutation,
  useHideRentalRequestMutation,
} = rentalRequestsApiSlice;
