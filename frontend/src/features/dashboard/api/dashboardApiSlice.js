import { apiSlice } from "@/app/api/apiSlice";

export const dashboardApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardOverview: builder.query({
      query: () => "/api/dashboard/overview",
      providesTags: ["AdminDashboard", "Subscriptions", "SubscriptionBilling"],
    }),
  }),
});

export const { useGetDashboardOverviewQuery } = dashboardApiSlice;
