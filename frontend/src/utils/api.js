
import axios from "axios";
import qs from "qs";

const API_URL =
    import.meta.env.VITE_API_URL ||
    "https://foodappproject-xf56.onrender.com";

const api = axios.create({
    baseURL: `${API_URL.replace(/\/+$/, "")}/api`,
    withCredentials: true,
    paramsSerializer: (params) =>
        qs.stringify(params, { arrayFormat: "repeat" })
});

export default api;
