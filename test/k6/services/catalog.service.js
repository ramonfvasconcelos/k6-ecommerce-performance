import { check } from 'k6';
import { get, post, safeJson, toQuery } from '../lib/http/client.js';
import { ENDPOINTS } from '../config/endpoints.js';

export function listCategories() {
  const res = get('/categories', ENDPOINTS.CATEGORIES);
  check(res, {
    'categorias: status 200': (r) => r.status === 200,
    'categorias: lista não vazia': (r) => (safeJson(r, 'items') || []).length > 0,
  });
  return res;
}

export function createCategory(category, token) {
  const res = post('/categories', category, ENDPOINTS.CATEGORY_CREATE, token);
  check(res, { 'criar categoria: status 201': (r) => r.status === 201 });
  return safeJson(res, 'id');
}

export function listProducts(filters) {
  const res = get(`/products?${toQuery(filters)}`, ENDPOINTS.PRODUCTS_LIST);
  check(res, {
    'produtos: status 200': (r) => r.status === 200,
    'produtos: retorno paginado': (r) => Array.isArray(safeJson(r, 'items')) && safeJson(r, 'page') !== undefined,
  });
  return res;
}

export function searchProducts(criteria) {
  const res = get(`/search/products?${toQuery(criteria)}`, ENDPOINTS.SEARCH);
  check(res, {
    'busca: status 200': (r) => r.status === 200,
    'busca: retornou itens': (r) => (safeJson(r, 'total') || 0) > 0,
  });
  return res;
}

export function getProduct(id) {
  const res = get(`/products/${id}`, ENDPOINTS.PRODUCT_DETAIL);
  check(res, {
    'detalhe produto: status 200': (r) => r.status === 200,
    'detalhe produto: id correto': (r) => safeJson(r, 'id') === id,
  });
  return res;
}

export function getStock(id) {
  const res = get(`/products/${id}/stock`, ENDPOINTS.PRODUCT_STOCK);
  check(res, {
    'estoque: status 200': (r) => r.status === 200,
    'estoque: valor numérico': (r) => typeof safeJson(r, 'stock') === 'number',
  });
  return res;
}

export function createProduct(product, token) {
  const res = post('/products', product, ENDPOINTS.PRODUCT_CREATE, token);
  check(res, {
    'criar produto: status 201': (r) => r.status === 201,
    'criar produto: nome único persistido': (r) => safeJson(r, 'name') === product.name,
  });
  return safeJson(res, 'id');
}
