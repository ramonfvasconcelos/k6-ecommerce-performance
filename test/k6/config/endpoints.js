// Nome lógico (tag `name`) de cada endpoint.
// Agrupa URLs com parâmetros (ex.: /products/123) em uma única série de métricas
// e permite criar thresholds e analisar resultados POR ENDPOINT.
export const ENDPOINTS = {
  STATUS: 'GET /status',
  REGISTER: 'POST /auth/register',
  LOGIN: 'POST /auth/login',
  ME: 'GET /auth/me',
  CATEGORIES: 'GET /categories',
  CATEGORY_CREATE: 'POST /categories',
  PRODUCTS_LIST: 'GET /products',
  PRODUCT_DETAIL: 'GET /products/:id',
  PRODUCT_STOCK: 'GET /products/:id/stock',
  PRODUCT_CREATE: 'POST /products',
  SEARCH: 'GET /search/products',
  CART_GET: 'GET /cart',
  CART_ADD: 'POST /cart/items',
  ORDER_CREATE: 'POST /orders',
  ORDERS_LIST: 'GET /orders',
  ORDER_DETAIL: 'GET /orders/:id',
};
