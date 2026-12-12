
import apiRequest from "./apiClient";

const API_URL = "/api/profil";

const profilApi = {
    get: () =>
        apiRequest(API_URL),

    update: (data) =>
        apiRequest(API_URL, {
            method: "PUT",
            body: JSON.stringify(data),
        }),

    changePassword: (data) =>
        apiRequest(`${API_URL}/lozinka`, {
            method: "PUT",
            body: JSON.stringify(data),
        }),

    uploadPhoto: (file) => {
        const formData = new FormData();
        formData.append("slika", file);

        return apiRequest(`${API_URL}/slika`, {
            method: "POST",
            body: formData,
        });
    },

    removePhoto: () =>
        apiRequest(`${API_URL}/slika`, {
            method: "DELETE",
        }),
};

export default profilApi;
