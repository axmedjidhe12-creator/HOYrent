import { apiSlice } from "@/app/api/apiSlice";

/** All HR reads share one tag, so any HR change refreshes every HR view. */
export const hrApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    hrGet: builder.query({
      query: ({ url, params }) => ({ url: `/api/hr${url}`, params }),
      providesTags: ["Hr"],
    }),
    hrSend: builder.mutation({
      query: ({ url, method = "POST", body }) => ({ url: `/api/hr${url}`, method, body }),
      invalidatesTags: ["Hr", "Notifications"],
    }),
  }),
});

export const { useHrGetQuery, useHrSendMutation } = hrApiSlice;
