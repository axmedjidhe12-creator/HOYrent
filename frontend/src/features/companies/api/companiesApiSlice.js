import { apiSlice } from "@/app/api/apiSlice";

export const companiesApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getCompanies: builder.query({
      query: () => "/api/companies",
      providesTags: ["Companies"],
    }),
    getCompany: builder.query({
      query: (id) => `/api/companies/${id}`,
      providesTags: ["Companies"],
    }),
    createCompany: builder.mutation({
      query: (data) => ({
        url: "/api/companies",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Companies"],
    }),
    updateCompany: builder.mutation({
      query: (data) => ({
        url: "/api/companies",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Companies"],
    }),
    deleteCompany: builder.mutation({
      query: (data) => ({
        url: "/api/companies",
        method: "DELETE",
        body: data,
      }),
      invalidatesTags: ["Companies"],
    }),
  }),
});

export const {
  useGetCompaniesQuery,
  useGetCompanyQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useDeleteCompanyMutation,
} = companiesApiSlice;
