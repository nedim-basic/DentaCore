
import apiRequest from "./apiClient";

const BASE_URL = "/api/proizvodjaci";

const proizvodjaciApi = {
    getAll: (aktivna) => {
        const query = aktivna !== undefined
            ? `?aktivna=${aktivna}`
            : "";

        return apiRequest(`${BASE_URL}${query}`);
    },

    getById: (id) =>
        apiRequest(`${BASE_URL}/${id}`),

    create: (data) =>
        apiRequest(BASE_URL, {
            method: "POST",
            body: JSON.stringify(data),
        }),

    update: (id, data) =>
        apiRequest(`${BASE_URL}/${id}`, {
            method: "PUT",
            body: JSON.stringify(data),
        }),

    deactivate: (id) =>
        apiRequest(`${BASE_URL}/${id}/deaktiviraj`, {
            method: "PATCH",
        }),
};

export default proizvodjaciApi;
