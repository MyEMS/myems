import axios from 'axios';
import { getUser } from '@/utils/storage';
import { expireLocalSession, isSessionExpiredDescription } from '@/utils/session';

/**
 * Shared axios instance.
 * - baseURL comes from VITE_API_BASE_URL ("/api"), proxied by Vite (dev) or Nginx (prod)
 * - Every business request carries the User-UUID / Token headers, same contract
 *   as the legacy myems-admin $http calls
 * - Errors are normalized to { status, title, description } where description is
 *   an API.* translation key produced by myems-api
 * - Session expiry / missing session clears local login state and returns to /login
 */
const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 30000
});

http.interceptors.request.use((config) => {
  if (!config.skipAuth) {
    const user = getUser();
    if (user && user.uuid && user.token) {
      config.headers['User-UUID'] = user.uuid;
      config.headers['Token'] = user.token;
    }
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = {
      status: error.response ? error.response.status : 0,
      title: 'API.ERROR',
      description: 'API.ERROR',
      raw: error
    };
    if (error.response && error.response.data) {
      normalized.title = error.response.data.title || normalized.title;
      normalized.description = error.response.data.description || normalized.description;
    } else if (error.code === 'ECONNABORTED') {
      normalized.description = 'API.REQUEST_TIMEOUT';
    } else {
      normalized.description = 'API.NETWORK_ERROR';
    }

    const config = error.config || {};
    if (
      !config.skipAuth &&
      !config.skipSessionExpire &&
      isSessionExpiredDescription(normalized.description)
    ) {
      expireLocalSession(normalized.description);
    }

    return Promise.reject(normalized);
  }
);

export default http;
