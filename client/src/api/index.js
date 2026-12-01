import axios from "axios";

// In production VITE_API_URL is the Render service origin, for example:
// https://finance-tracker-api.onrender.com
// Keep the `/api` prefix here because Express mounts all application routes there.
const configuredApiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");
const baseURL = configuredApiUrl
  ? `${configuredApiUrl}${configuredApiUrl.endsWith("/api") ? "" : "/api"}`
  : "/api";

const API = axios.create({
  baseURL,
});

// Attach JWT token to every request if it exists
API.interceptors.request.use((req) => {
  const user = JSON.parse(localStorage.getItem("user"));
  if (user?.token) {
    req.headers.Authorization = `Bearer ${user.token}`;
  }
  return req;
});

// Auth
export const registerUser = (data) => API.post("/auth/register", data);
export const loginUser = (data) => API.post("/auth/login", data);
export const getMe = () => API.get("/auth/me");

// Transactions
export const getTransactions = (params) => API.get("/transactions", { params });
export const addTransaction = (data) => API.post("/transactions", data);
export const deleteTransaction = (id) => API.delete(`/transactions/${id}`);
export const getSummary = () => API.get("/transactions/summary");
