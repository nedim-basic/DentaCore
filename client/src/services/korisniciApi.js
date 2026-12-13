import apiRequest from "./apiClient";

const korisniciApi = {
  getAll: async ({
    page = 1,
    limit = 10,
    search = "",
    aktivni = true,
  } = {}) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      search,
      aktivni: String(aktivni),
    });

    return apiRequest(`/api/korisnici?${params.toString()}`);
  },

  getById: async (id) => {
    return apiRequest(`/api/korisnici/${id}`);
  },

  create: async (data) => {
    return apiRequest("/api/korisnici", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  update: async (id, data) => {
    return apiRequest(`/api/korisnici/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  deactivate: async (id) => {
    return apiRequest(`/api/korisnici/${id}`, {
      method: "DELETE",
    });
  },

  getDopustenja: async (id) => {
    return apiRequest(`/api/korisnici/${id}/dopustenja`);
  },

  updateDopustenja: async (id, dopustenja) => {
    return apiRequest(`/api/korisnici/${id}/dopustenja`, {
      method: "PUT",
      body: JSON.stringify({ dopustenja }),
    });
  },

  getAllUloge: async () => {
    return apiRequest("/api/korisnici/uloge");
  },

  getDopustenjaUloge: async (id) => {
    return apiRequest(`/api/korisnici/uloge/${id}/dopustenja`);
  },

  updateDopustenjaUloge: async (id, dopustenja) => {
    return apiRequest(`/api/korisnici/uloge/${id}/dopustenja`, {
      method: "PUT",
      body: JSON.stringify({ dopustenja }),
    });
  },
  getKorisniciUloge: async (ulogaId) =>
    apiRequest(`/api/korisnici/uloge/${ulogaId}/korisnici`),

  updateKorisniciUloge: async (ulogaId, korisnikIDs) =>
    apiRequest(`/api/korisnici/uloge/${ulogaId}/korisnici`, {
      method: "PUT",
      body: JSON.stringify({ korisnikIDs }),
    }),
};

export default korisniciApi;
