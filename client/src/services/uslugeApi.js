
import apiRequest from "./apiClient";

const uslugeApi = {
  getAll: async ({
    page = 1,
    limit = 10,
    search = "",
    aktivne,
    sortBy = "naziv",
    sortOrder = "asc",
  } = {}) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      search,
      sortBy,
      sortOrder,
    });

    if (aktivne !== undefined) {
      params.set("aktivne", String(aktivne));
    }

    return apiRequest(`/api/usluge?${params.toString()}`);
  },

  getById: async (id) =>
    apiRequest(`/api/usluge/${id}`),

  create: async (data) =>
    apiRequest("/api/usluge", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: async (id, data) =>
    apiRequest(`/api/usluge/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deactivate: async (id) =>
    apiRequest(`/api/usluge/${id}`, {
      method: "DELETE",
    }),
};

export default uslugeApi;
