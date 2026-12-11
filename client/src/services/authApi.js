
const API_URL = "/api/auth";

const authApi = {
    login: async (identifier, password) => {
        const response = await fetch(`${API_URL}/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                identifier,
                password,
            }),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Prijava nije uspjela."
            );
        }

        return result.data;
    },
};

export default authApi;