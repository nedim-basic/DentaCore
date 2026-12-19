import apiRequest from "./apiClient";

const API_URL = "/api/dashboard";

const dashboardApi = {
  getDashboard: () => apiRequest(API_URL),
  getAnalytics: (from, to) => {
    const query = new URLSearchParams({ from, to });
    return apiRequest(`${API_URL}/reports?${query}`);
  },
};

export default dashboardApi;
