import { apiSlice } from "@/app/api/apiSlice";

export const propertiesApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getProperties: builder.query({
      query: (params = {}) => ({
        url: "/api/properties",
        params,
      }),
      providesTags: ["Properties"],
    }),
    getVerifiedProperties: builder.query({
      query: (params = {}) => ({
        url: "/api/properties/verified",
        params,
      }),
      providesTags: ["Properties"],
    }),
    getProperty: builder.query({
      query: (id) => `/api/properties/${id}`,
      providesTags: ["Properties"],
    }),
    createProperty: builder.mutation({
      query: (data) => ({
        url: "/api/properties",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Properties"],
    }),
    updateProperty: builder.mutation({
      query: (data) => ({
        url: "/api/properties",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Properties"],
    }),
    verifyProperty: builder.mutation({
      query: (data) => ({
        url: "/api/properties/verify",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Properties", "Verifications", "AdminDashboard"],
    }),
    deleteProperty: builder.mutation({
      query: (data) => ({
        url: "/api/properties",
        method: "DELETE",
        body: data,
      }),
      invalidatesTags: ["Properties"],
    }),
  }),
});

export const {
  useGetPropertiesQuery,
  useGetVerifiedPropertiesQuery,
  useGetPropertyQuery,
  useCreatePropertyMutation,
  useUpdatePropertyMutation,
  useVerifyPropertyMutation,
  useDeletePropertyMutation,
} = propertiesApiSlice;
