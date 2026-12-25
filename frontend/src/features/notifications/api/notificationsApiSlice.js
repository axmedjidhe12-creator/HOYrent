import { apiSlice } from "@/app/api/apiSlice";

export const notificationsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query({
      query: () => "/api/notifications",
      providesTags: ["Notifications"],
    }),
    getUnreadNotificationCount: builder.query({
      query: () => "/api/notifications/unread-count",
      providesTags: ["Notifications"],
    }),
    markNotificationsSeen: builder.mutation({
      query: (body) => ({
        url: "/api/notifications/seen",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Notifications"],
    }),
    deleteNotification: builder.mutation({
      query: (id) => ({
        url: `/api/notifications/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Notifications"],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkNotificationsSeenMutation,
  useDeleteNotificationMutation,
} = notificationsApiSlice;
