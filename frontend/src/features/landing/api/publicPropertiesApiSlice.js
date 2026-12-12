import { apiSlice } from "@/app/api/apiSlice";

export const publicPropertiesApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getPublicProperties: builder.query({
      query: (params = {}) => ({
        url: "/api/public/properties",
        params,
      }),
      providesTags: ["PublicProperties"],
    }),
    getPublicProperty: builder.query({
      query: (id) => `/api/public/properties/${id}`,
      providesTags: ["PublicProperties"],
    }),
  }),
});

export const { useGetPublicPropertiesQuery, useGetPublicPropertyQuery } =
  publicPropertiesApiSlice;
