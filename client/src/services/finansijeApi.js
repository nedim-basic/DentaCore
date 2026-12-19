import apiRequest from "./apiClient";

const buildQuery = (paramsObj = {}) => {
  const params = new URLSearchParams();
  Object.entries(paramsObj).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  const qs = params.toString();
  return qs ? `?${qs}` : "";
};

const finansijeApi = {
  getSummary: async ({ from, to } = {}) =>
    apiRequest(`/api/finansije/summary${buildQuery({ from, to })}`),

  getLookups: async () => apiRequest("/api/finansije/lookups"),

  getAllRacuni: async ({
    page = 1,
    limit = 10,
    search = "",
    status = "",
    from = "",
    to = "",
    sortBy = "datum",
    sortOrder = "desc",
  } = {}) =>
    apiRequest(
      `/api/finansije/racuni${buildQuery({
        page,
        limit,
        search,
        status,
        from,
        to,
        sortBy,
        sortOrder,
      })}`,
    ),

  getRacunById: async (id) => apiRequest(`/api/finansije/racuni/${id}`),

  createRacun: async (data) =>
    apiRequest("/api/finansije/racuni", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  addPlacanje: async (racunId, data) =>
    apiRequest(`/api/finansije/racuni/${racunId}/placanja`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  cancelRacun: async (racunId, napomena) =>
    apiRequest(`/api/finansije/racuni/${racunId}/ponisti`, {
      method: "PATCH",
      body: JSON.stringify({ Napomena: napomena }),
    }),
};

export default finansijeApi;
