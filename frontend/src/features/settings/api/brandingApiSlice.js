import { apiSlice } from "@/app/api/apiSlice";

export const brandingApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getBranding: builder.query({
      query: () => "/api/branding",
      providesTags: ["Branding"],
    }),
    getPublicBranding: builder.query({
      query: (params = {}) => ({
        url: "/api/branding/public",
        params:
          params.client_id != null ? { client_id: params.client_id } : undefined,
      }),
      providesTags: ["Branding"],
    }),
    updateBranding: builder.mutation({
      query: (data) => ({
        url: "/api/branding",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Branding"],
    }),
  }),
});

export const {
  useGetBrandingQuery,
  useGetPublicBrandingQuery,
  useUpdateBrandingMutation,
} = brandingApiSlice;
