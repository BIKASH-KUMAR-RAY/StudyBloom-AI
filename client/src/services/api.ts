import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  timeout: 35_000,
});

let getAuthToken: (() => Promise<string | null>) | undefined;

export function setAuthTokenGetter(getter?: () => Promise<string | null>) {
  getAuthToken = getter;
}

api.interceptors.request.use(async (config) => {
  const token = await getAuthToken?.();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error),
);
