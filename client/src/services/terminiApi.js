
import apiRequest from "./apiClient";

const API_URL = "/api/termini";

const terminiApi = {
    getAll: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`${API_URL}?${query}`);
    },

    getById: (id) =>
        apiRequest(`${API_URL}/${id}`),

    create: (data) =>
        apiRequest(API_URL, {
            method: "POST",
            body: JSON.stringify(data),
        }),

    update: (id, data) =>
        apiRequest(`${API_URL}/${id}`, {
            method: "PUT",
            body: JSON.stringify(data),
        }),

    updateStatus: (id, status) =>
        apiRequest(`${API_URL}/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status }),
        }),

    cancel: (id) =>
        apiRequest(`${API_URL}/${id}`, {
            method: "DELETE",
        }),

    getFormOptions: () =>
        apiRequest(`${API_URL}/form-options`),
};

export default terminiApi;
