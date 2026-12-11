
const API_URL = "/api/profil";

async function request(url, options = {}) {
    const token = localStorage.getItem("token");

    const response = await fetch(url, {
        ...options,
        headers: {
            ...(options.body instanceof FormData
                ? {}
                : { "Content-Type": "application/json" }),
            ...(token
                ? { Authorization: `Bearer ${token}` }
                : {}),
            ...options.headers,
        },
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Došlo je do greške.");
    }

    return result;
}

const profilApi = {
    get: () => request(API_URL),

    update: (data) =>
        request(API_URL, {
            method: "PUT",
            body: JSON.stringify(data),
        }),

    changePassword: (data) =>
        request(`${API_URL}/lozinka`, {
            method: "PUT",
            body: JSON.stringify(data),
        }),

    uploadPhoto: (file) => {
        const formData = new FormData();
        formData.append("slika", file);

        return request(`${API_URL}/slika`, {
            method: "POST",
            body: formData,
        });
    },

    removePhoto: () =>
        request(`${API_URL}/slika`, {
            method: "DELETE",
        }),
};

export default profilApi;
