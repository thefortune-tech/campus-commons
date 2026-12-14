import axios from "axios";
import { auth } from "./firebase";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ??
  "https://campus-commons-0tb2.onrender.com/api/v1";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(async (config) => {
  const firebaseUser = auth.currentUser;

  if (firebaseUser) {
    const token = await firebaseUser.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});
