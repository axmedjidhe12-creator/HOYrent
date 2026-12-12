import { apiSlice } from "@/app/api/apiSlice";

export const clientsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getClients: builder.query({
      query: () => "/api/clients",
      transformResponse: (response) => (Array.isArray(response) ? response : []),
      providesTags: ["Clients"],
    }),
    getClient: builder.query({
      query: (id) => `/api/clients/${id}`,
      providesTags: ["Clients"],
    }),
    createClient: builder.mutation({
      query: (data) => ({
        url: "/api/clients",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Clients"],
    }),
    updateClient: builder.mutation({
      query: (data) => ({
        url: "/api/clients",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Clients"],
    }),
    deleteClient: builder.mutation({
      query: (data) => ({
        url: "/api/clients",
        method: "DELETE",
        body: data,
      }),
      invalidatesTags: ["Clients"],
    }),
  }),
});

export const {
  useGetClientsQuery,
  useGetClientQuery,
  useCreateClientMutation,
  useUpdateClientMutation,
  useDeleteClientMutation,
} = clientsApiSlice;
