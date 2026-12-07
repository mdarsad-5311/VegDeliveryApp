import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  PRODUCTION_API_BASE_URL,
  getLocalDevBaseURL,
  getBaseURL,
  getMediaBaseURL,
  resolveImageUrl,
} from './config';
import {
  getFallbackEmoji,
  getCategoryIcon,
  normalizeCategory,
  normalizeProduct,
  normalizeBackendAddress,
  normalizeAddressPayload,
  normalizeDeliverySlot,
  format12Hour,
  ORDER_STATUS_MAP,
  normalizeBackendOrder,
} from './normalizers';

export {
  PRODUCTION_API_BASE_URL,
  getLocalDevBaseURL,
  getBaseURL,
  getMediaBaseURL,
  resolveImageUrl,
  getFallbackEmoji,
  getCategoryIcon,
  normalizeCategory,
  normalizeProduct,
  normalizeBackendAddress,
  normalizeAddressPayload,
  normalizeDeliverySlot,
  format12Hour,
  ORDER_STATUS_MAP,
  normalizeBackendOrder,
};

export const STORAGE_KEY_AUTH_TOKEN = '@vegdelivery_auth_token';

const apiClient = axios.create({
  baseURL: getBaseURL(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let onUnauthorizedCallback = null;

export const setOnUnauthorizedCallback = callback => {
  onUnauthorizedCallback = callback;
};

// Request interceptor: Attach Token from AsyncStorage
apiClient.interceptors.request.use(
  async config => {
    try {
      const token = await AsyncStorage.getItem(STORAGE_KEY_AUTH_TOKEN);
      if (token) {
        config.headers.Authorization = `Token ${token}`;
      }
    } catch (err) {
      // Proceed without token if storage read fails
    }
    return config;
  },
  error => Promise.reject(error),
);

// Response interceptor: Global error formatting & 401 handling
apiClient.interceptors.response.use(
  response => response,
  async error => {
    if (error.response && error.response.status === 401) {
      try {
        await AsyncStorage.removeItem(STORAGE_KEY_AUTH_TOKEN);
      } catch (_) {}
      if (typeof onUnauthorizedCallback === 'function') {
        onUnauthorizedCallback();
      }
    }
    return Promise.reject(error);
  },
);

/**
 * Formats API errors into user-friendly message strings or field dicts
 */
export const formatApiError = error => {
  if (!error.response) {
    if (error.code === 'ECONNABORTED') {
      return 'Request timed out. Please check your internet connection.';
    }
    return 'Unable to connect to the FreshVeg server. Please check your internet connection and try again.';
  }

  const data = error.response.data;
  if (!data) {
    return 'An unexpected server error occurred. Please try again.';
  }

  if (typeof data === 'string') {
    return data;
  }

  if (data.detail) {
    return data.detail;
  }

  if (data.message) {
    return data.message;
  }

  if (data.non_field_errors && Array.isArray(data.non_field_errors)) {
    return data.non_field_errors[0];
  }

  if (typeof data === 'object') {
    const keys = Object.keys(data);
    for (const key of keys) {
      if (Array.isArray(data[key]) && data[key].length > 0) {
        return data[key][0];
      }
      if (typeof data[key] === 'string') {
        return data[key];
      }
    }
  }

  return data;
};

// Authentication Endpoints
export const authAPI = {
  register: payload => apiClient.post('/auth/register/', payload),
  login: payload => apiClient.post('/auth/login/', payload),
  logout: () => apiClient.post('/auth/logout/'),
  getProfile: () => apiClient.get('/auth/profile/'),
  updateProfile: payload => apiClient.patch('/auth/profile/', payload),
  changePassword: payload => apiClient.post('/auth/change-password/', payload),
  forgotPassword: payload => apiClient.post('/auth/forgot-password/', payload),
  verifyResetOtp: payload => apiClient.post('/auth/verify-reset-otp/', payload),
  resetPassword: payload => apiClient.post('/auth/reset-password/', payload),
};


// Category Endpoints
export const categoryAPI = {
  getAll: (params = {}) => apiClient.get('/categories/', { params }),
  getById: id => apiClient.get(`/categories/${id}/`),
};

// Product Endpoints
export const productAPI = {
  getAll: (params = {}) => apiClient.get('/products/', { params }),
  getById: id => apiClient.get(`/products/${id}/`),
  getFeatured: (params = {}) =>
    apiClient.get('/products/', { params: { is_featured: true, ...params } }),
  search: (query, params = {}) =>
    apiClient.get('/products/', { params: { search: query, ...params } }),
};

/**
 * Normalizes backend address format into UI address object
 */

// Cart Endpoints
export const cartAPI = {
  // Fetch current user's cart: GET /api/cart/
  getCart: () => apiClient.get('/cart/'),

  // Add product to cart: POST /api/cart/add/ with { product_id, quantity }
  addItem: (productId, quantity = 1) =>
    apiClient.post('/cart/add/', {
      product_id: parseInt(productId, 10),
      quantity: Math.max(1, parseInt(quantity, 10) || 1),
    }),

  // Update cart item quantity: PATCH /api/cart/update/{item_id}/ with { quantity }
  updateItem: (itemId, quantity) =>
    apiClient.patch(`/cart/update/${itemId}/`, {
      quantity: Math.max(1, parseInt(quantity, 10) || 1),
    }),

  // Remove individual item from cart: DELETE /api/cart/remove/{item_id}/
  removeItem: itemId => apiClient.delete(`/cart/remove/${itemId}/`),

  // Clear entire cart: POST /api/cart/clear/
  clearCart: () => apiClient.post('/cart/clear/'),
};

// Address Endpoints
export const addressAPI = {
  // List all addresses: GET /api/addresses/
  getAll: () => apiClient.get('/addresses/'),

  // Retrieve address: GET /api/addresses/{id}/
  getById: id => apiClient.get(`/addresses/${id}/`),

  // Create address: POST /api/addresses/
  create: payload =>
    apiClient.post('/addresses/', normalizeAddressPayload(payload)),

  // Update address: PATCH /api/addresses/{id}/
  update: (id, payload) =>
    apiClient.patch(`/addresses/${id}/`, normalizeAddressPayload(payload)),

  // Delete address: DELETE /api/addresses/{id}/
  delete: id => apiClient.delete(`/addresses/${id}/`),

  // Set default address: PATCH /api/addresses/{id}/set-default/
  setDefault: id => apiClient.patch(`/addresses/${id}/set-default/`),
};

// Delivery Slot Endpoints
export const deliverySlotAPI = {
  // List Slots: GET /api/delivery/slots/
  getSlots: (params = {}) => apiClient.get('/delivery/slots/', { params }),
};

// Helper to format HH:MM:SS to 12-hour HH:MM AM/PM
export const orderAPI = {
  // Place Order / Checkout: POST /api/orders/checkout/
  checkout: payload => {
    const pm = (payload.payment_method || payload.paymentMethod || 'COD').toString();
    const formattedPaymentMethod =
      pm.toLowerCase() === 'cod'
        ? 'COD'
        : pm.toLowerCase() === 'upi'
        ? 'UPI'
        : 'online';

    return apiClient.post('/orders/checkout/', {
      address_id: parseInt(payload.address_id || payload.addressId, 10),
      delivery_slot_id:
        payload.delivery_slot_id || payload.deliverySlotId
          ? parseInt(payload.delivery_slot_id || payload.deliverySlotId, 10)
          : null,
      payment_method: formattedPaymentMethod,
      customer_note: payload.customer_note || payload.customerNote || '',
    });
  },

  // List Orders: GET /api/orders/
  getAll: (params = {}) => apiClient.get('/orders/', { params }),

  // Order Detail: GET /api/orders/{order_number}/
  getByOrderNumber: orderNumber => apiClient.get(`/orders/${orderNumber}/`),

  // Cancel Order: POST /api/orders/{order_number}/cancel/
  cancel: (orderNumber, payload = {}) =>
    apiClient.post(`/orders/${orderNumber}/cancel/`, {
      reason: payload.reason || 'Customer requested cancellation',
    }),
};

// Payment Endpoints
export const paymentAPI = {
  // Initiate payment: POST /api/payments/initiate/
  initiate: payload =>
    apiClient.post('/payments/initiate/', {
      order_number: payload.order_number || payload.orderNumber,
      payment_method:
        payload.payment_method || payload.paymentMethod || 'online',
      ...(payload.amount ? { amount: payload.amount } : {}),
    }),

  // Verify payment: POST /api/payments/verify/
  verify: payload =>
    apiClient.post('/payments/verify/', {
      order_number: payload.order_number || payload.orderNumber,
      ...(payload.transaction_id
        ? { transaction_id: payload.transaction_id }
        : {}),
      ...(payload.razorpay_order_id
        ? { razorpay_order_id: payload.razorpay_order_id }
        : {}),
      ...(payload.razorpay_payment_id
        ? { razorpay_payment_id: payload.razorpay_payment_id }
        : {}),
      ...(payload.razorpay_signature
        ? { razorpay_signature: payload.razorpay_signature }
        : {}),
      ...(payload.gateway_signature
        ? { gateway_signature: payload.gateway_signature }
        : {}),
      ...(payload.amount ? { amount: payload.amount } : {}),
      ...(payload.status ? { status: payload.status } : {}),
    }),

  // Real-time payment status: GET /api/orders/{order_number}/payment-status/
  getPaymentStatus: orderNumber =>
    apiClient.get(`/orders/${orderNumber}/payment-status/`),
};

export default apiClient;
