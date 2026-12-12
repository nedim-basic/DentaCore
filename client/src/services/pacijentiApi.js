
import apiRequest from "./apiClient";

const API_URL = "/api/pacijenti";

const pacijentiApi = {
    getAll: (params = {}) => {
        const query = new URLSearchParams(params);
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

    deactivate: (id) =>
        apiRequest(`${API_URL}/${id}`, {
            method: "DELETE",
        }),
};

export default pacijentiApi;
