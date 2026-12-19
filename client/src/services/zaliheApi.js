import apiRequest from "./apiClient";

const BASE_URL = "/api/zalihe";

const zaliheApi = {
  getAll: (filters = {}) => {
    const params = new URLSearchParams();

    if (filters.kategorijaId) {
      params.append("kategorijaId", filters.kategorijaId);
    }

    if (filters.status) {
      params.append("status", filters.status);
    }

    const query = params.toString();

    return apiRequest(`${BASE_URL}${query ? `?${query}` : ""}`);
  },

  getOpcijeIzmjene: () => apiRequest(`${BASE_URL}/opcije-izmjene`),

  getById: (id) => apiRequest(`${BASE_URL}/${id}`),
  getHistorija: (artikalId) => apiRequest(`${BASE_URL}/${artikalId}/historija`),
  getPakovanja: (artikalId) => apiRequest(`${BASE_URL}/${artikalId}/pakovanja`),

  createPakovanje: (artikalId, data) =>
    apiRequest(`${BASE_URL}/${artikalId}/pakovanja`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  
      getPromet: (filters = {}) => {
    const params = new URLSearchParams();

    if (filters.artikalId) {
      params.append("artikalId", filters.artikalId);
    }

    if (filters.tip) {
      params.append("tip", filters.tip);
    }

    if (filters.datumOd) {
      params.append("datumOd", filters.datumOd);
    }

    if (filters.datumDo) {
      params.append("datumDo", filters.datumDo);
    }

    const query = params.toString();

    return apiRequest(`${BASE_URL}/promet${query ? `?${query}` : ""}`);
  },

  updateArtikal: (artikalId, data) =>
    apiRequest(`${BASE_URL}/${artikalId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  updatePakovanje: (artikalId, pakovanjeId, data) =>
    apiRequest(`${BASE_URL}/${artikalId}/pakovanja/${pakovanjeId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deactivatePakovanje: (artikalId, pakovanjeId, razlog = null) =>
    apiRequest(
      `${BASE_URL}/${artikalId}/pakovanja/${pakovanjeId}/deaktiviraj`,
      {
        method: "PATCH",
        body: JSON.stringify({ Razlog: razlog }),
      },
    ),
};

export default zaliheApi;
