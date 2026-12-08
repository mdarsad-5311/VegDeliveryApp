import { Platform } from 'react-native';

export const STORAGE_KEY_AUTH_TOKEN = '@vegdelivery_auth_token';

export const PRODUCTION_API_BASE_URL =
  'https://mdarsad5311.pythonanywhere.com/api';

/**
 * Local development Base URL helper (available for manual dev overrides):
 * - Android Emulator: 10.0.2.2 routes to host machine localhost (127.0.0.1)
 * - iOS Simulator: localhost (127.0.0.1)
 */
export const getLocalDevBaseURL = () =>
  Platform.OS === 'android'
    ? 'http://10.0.2.2:8000/api'
    : 'http://localhost:8000/api';

/**
 * Active API Base URL:
 * Defaults to the production PythonAnywhere HTTPS backend.
 * Can be explicitly overridden (e.g. global.__API_BASE_URL__ = getLocalDevBaseURL())
 */
export const getBaseURL = () => {
  if (global.__API_BASE_URL__) {
    return global.__API_BASE_URL__;
  }
  return PRODUCTION_API_BASE_URL;
};

/**
 * Media Base URL for resolving product and category images
 */
export const getMediaBaseURL = () => {
  const apiBase = getBaseURL();
  return apiBase.replace(/\/api\/?$/, '');
};

/**
 * Resolves relative and absolute image URLs safely across Android and iOS
 */
export const resolveImageUrl = imageUri => {
  if (!imageUri || typeof imageUri !== 'string') return null;
  const trimmed = imageUri.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    if (trimmed.startsWith('http://mdarsad5311.pythonanywhere.com')) {
      return trimmed.replace('http://', 'https://');
    }
    // If running on Android emulator with a local dev server, rewrite loopback
    if (Platform.OS === 'android') {
      if (trimmed.includes('localhost:8000')) {
        return trimmed.replace('localhost:8000', '10.0.2.2:8000');
      }
      if (trimmed.includes('127.0.0.1:8000')) {
        return trimmed.replace('127.0.0.1:8000', '10.0.2.2:8000');
      }
    }
    return trimmed;
  }

  const base = getMediaBaseURL();
  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${base}${path}`;
};
