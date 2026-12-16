
import axios from "axios";
import qs from "qs";

const API_URL = import.meta.env.VITE_API_URL;

const api = axios.create({
    baseURL: `${API_URL}/api`,
    withCredentials: true,
    paramsSerializer: (params) =>
        qs.stringify(params, { arrayFormat: "repeat" })
});

export default api;
