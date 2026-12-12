import { apiSlice } from "@/app/api/apiSlice";

export const queueApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getMyQueues: builder.query({
      query: (userId) => ({
        url: "/api/queue/my",
        params: userId ? { uid: userId } : undefined,
      }),
      providesTags: ["Queue", "RentalRequests"],
    }),
    getUserQueues: builder.query({
      query: (userId) => `/api/queue/user/${userId}`,
      providesTags: ["Queue", "RentalRequests"],
    }),
    getPropertyQueue: builder.query({
      query: (propertyId) => `/api/queue/property/${propertyId}`,
      providesTags: ["Queue"],
    }),
    getMyQueuePosition: builder.query({
      query: ({ propertyId, userId }) => ({
        url: `/api/queue/my-position/${propertyId}`,
        params: userId ? { uid: userId } : undefined,
      }),
      providesTags: ["Queue"],
    }),
    leaveQueue: builder.mutation({
      query: (data) => ({
        url: "/api/queue/leave",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Queue", "RentalRequests"],
    }),
    expireQueue: builder.mutation({
      query: (data) => ({
        url: "/api/queue/expire",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Queue", "RentalRequests"],
    }),
  }),
});

export const {
  useGetMyQueuesQuery,
  useGetUserQueuesQuery,
  useGetPropertyQueueQuery,
  useGetMyQueuePositionQuery,
  useLeaveQueueMutation,
  useExpireQueueMutation,
} = queueApiSlice;
