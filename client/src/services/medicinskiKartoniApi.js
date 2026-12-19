import apiRequest from "./apiClient";

const BASE_URL = "/api/medicinski-kartoni";

const medicinskiKartoniApi = {
  getByPatient: (patientId) => apiRequest(`${BASE_URL}/${patientId}`),
  updateProfile: (patientId, data) =>
    apiRequest(`${BASE_URL}/${patientId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  addAnamnesis: (patientId, data) =>
    apiRequest(`${BASE_URL}/${patientId}/anamneze`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deactivateAnamnesis: (patientId, entryId, reason = "") =>
    apiRequest(`${BASE_URL}/${patientId}/anamneze/${entryId}/deaktiviraj`, {
      method: "PATCH",
      body: JSON.stringify({ Razlog: reason }),
    }),
  addDiagnosis: (patientId, data) =>
    apiRequest(`${BASE_URL}/${patientId}/dijagnoze`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deactivateDiagnosis: (patientId, entryId, reason = "") =>
    apiRequest(`${BASE_URL}/${patientId}/dijagnoze/${entryId}/deaktiviraj`, {
      method: "PATCH",
      body: JSON.stringify({ Razlog: reason }),
    }),
  saveTooth: (patientId, toothCode, data) =>
    apiRequest(`${BASE_URL}/${patientId}/zubi/${toothCode}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
};

export default medicinskiKartoniApi;
