
import apiRequest from "./apiClient";

const API_URL = "/api/auth";

const authApi = {
    login: async (identifier, password) => {
        const result = await apiRequest(
            `${API_URL}/login`,
            {
                method: "POST",
                body: JSON.stringify({
                    identifier,
                    password,
                }),
            },
            {
                auth: false,
                handleUnauthorized: false,
            }
        );

        return result.data;
    },

    getMe: async (token) => {
        const result = await apiRequest(
            `${API_URL}/me`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            },
            {
                auth: false,
                handleUnauthorized: false,
            }
        );

        return result.data;
    },
};

export default authApi;
