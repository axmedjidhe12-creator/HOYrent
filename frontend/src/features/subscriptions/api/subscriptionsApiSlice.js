import { apiSlice } from "@/app/api/apiSlice";

export const subscriptionsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSubscriptionPlans: builder.query({
      query: () => "/api/subscriptions/plans",
      providesTags: ["SubscriptionPlans"],
    }),
    createSubscriptionPlan: builder.mutation({
      query: (body) => ({
        url: "/api/subscriptions/plans",
        method: "POST",
        body,
      }),
      invalidatesTags: ["SubscriptionPlans"],
    }),
    updateSubscriptionPlan: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/api/subscriptions/plans/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["SubscriptionPlans", "Subscriptions"],
    }),
    getMySubscription: builder.query({
      query: () => "/api/subscriptions/me",
      providesTags: ["Subscriptions"],
    }),
    /** Creates invoice + pending subscription only when payment is submitted */
    subscribeWithPayment: builder.mutation({
      query: (data) => ({
        url: "/api/subscriptions/billing/subscribe",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Subscriptions", "SubscriptionBilling"],
    }),
    getMyBilling: builder.query({
      query: () => "/api/subscriptions/billing/me",
      providesTags: ["SubscriptionBilling"],
    }),
    getSubscriptions: builder.query({
      query: () => "/api/subscriptions",
      providesTags: ["Subscriptions"],
    }),
    updateSubscription: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/api/subscriptions/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Subscriptions"],
    }),
    getBillingInvoices: builder.query({
      query: () => "/api/subscriptions/billing",
      providesTags: ["SubscriptionBilling"],
    }),
    updateBillingInvoice: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/api/subscriptions/billing/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Subscriptions", "SubscriptionBilling"],
    }),
  }),
});

export const {
  useGetSubscriptionPlansQuery,
  useCreateSubscriptionPlanMutation,
  useUpdateSubscriptionPlanMutation,
  useGetMySubscriptionQuery,
  useSubscribeWithPaymentMutation,
  useGetMyBillingQuery,
  useGetSubscriptionsQuery,
  useUpdateSubscriptionMutation,
  useGetBillingInvoicesQuery,
  useUpdateBillingInvoiceMutation,
} = subscriptionsApiSlice;
