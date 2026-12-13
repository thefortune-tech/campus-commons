import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ??
  "https://campus-commons-0tb0.onrender.com/api/v1";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("campus_commons_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});
