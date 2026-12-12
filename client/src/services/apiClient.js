
const apiRequest = async (
    url,
    options = {},
    { auth = true, handleUnauthorized = true } = {}
) => {
    const token = localStorage.getItem("token");

    const headers = {
        ...(options.body && !(options.body instanceof FormData)
            ? { "Content-Type": "application/json" }
            : {}),
        ...options.headers,
    };

    if (auth && token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
        ...options,
        headers,
    });

    const responseText = await response.text();

    let result = null;

    if (responseText) {
        try {
            result = JSON.parse(responseText);
        } catch {
            result = null;
        }
    }

    if (response.status === 401) {
        if (handleUnauthorized) {
            window.dispatchEvent(new Event("auth:unauthorized"));
        }

        throw new Error(
            result?.message || "Sesija je istekla. Prijavite se ponovo."
        );
    }

    if (!response.ok) {
        throw new Error(
            result?.message ||
            "Došlo je do greške prilikom komunikacije sa serverom."
        );
    }

    return result;
};

export default apiRequest;
