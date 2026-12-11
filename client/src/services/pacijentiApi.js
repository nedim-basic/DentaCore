
const API_URL = "/api/pacijenti";

async function request(url, options = {}) {
    const response = await fetch(url, {
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
        ...options,
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Došlo je do greške.");
    }

    return result;
}

const pacijentiApi = {
    getAll: (params = {}) => {
        const query = new URLSearchParams(params);
        return request(`${API_URL}?${query}`);
    },

    getById: (id) => request(`${API_URL}/${id}`),

    create: (data) =>
        request(API_URL, {
            method: "POST",
            body: JSON.stringify(data),
        }),

    update: (id, data) =>
        request(`${API_URL}/${id}`, {
            method: "PUT",
            body: JSON.stringify(data),
        }),

    deactivate: (id) =>
        request(`${API_URL}/${id}`, {
            method: "DELETE",
        }),
};

export default pacijentiApi;
