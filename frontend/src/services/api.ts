import axios from "axios";

const api = axios.create({
  baseURL: "/api",

  headers: {
    "Content-Type": "application/json"
  },

  timeout: 10000
});

export interface ServerStatus {
  bootId: string;
}

export const getServerStatus = async () => {
  const response = await api.get<ServerStatus>(
    "/status"
  );

  return response.data;
};

export default api;