import apiRequest from "./apiClient";

const BASE_URL = "/api/zaposlenici";

const queryString = (params) => new URLSearchParams(params).toString();

const zaposleniciApi = {
  getAll: (params = {}) => apiRequest(`${BASE_URL}?${queryString(params)}`),
  create: (data) => apiRequest(BASE_URL, { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => apiRequest(`${BASE_URL}/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deactivate: (id) => apiRequest(`${BASE_URL}/${id}/deaktiviraj`, { method: "PATCH" }),
  reactivate: (id) => apiRequest(`${BASE_URL}/${id}/aktiviraj`, { method: "PATCH" }),
  getShifts: (params = {}) => apiRequest(`${BASE_URL}/smjene?${queryString(params)}`),
  getActiveOptions: () => apiRequest(`${BASE_URL}/smjene/zaposlenici`),
  createShift: (data) => apiRequest(`${BASE_URL}/smjene`, { method: "POST", body: JSON.stringify(data) }),
  updateShift: (id, data) => apiRequest(`${BASE_URL}/smjene/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteShift: (id) => apiRequest(`${BASE_URL}/smjene/${id}`, { method: "DELETE" }),
};

export default zaposleniciApi;
