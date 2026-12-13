import { check } from 'k6';
import { get, post, safeJson } from '../lib/http/client.js';
import { ENDPOINTS } from '../config/endpoints.js';

export function addItem(token, productId, quantity) {
  const res = post('/cart/items', { productId, quantity }, ENDPOINTS.CART_ADD, token);
  check(res, {
    'carrinho add: status 201': (r) => r.status === 201,
    'carrinho add: produto está no carrinho': (r) => (safeJson(r, 'items') || []).some((i) => i.productId === productId),
  });
  return res;
}

export function getCart(token) {
  const res = get('/cart', ENDPOINTS.CART_GET, token);
  check(res, {
    'carrinho: status 200': (r) => r.status === 200,
    'carrinho: possui itens': (r) => (safeJson(r, 'items') || []).length > 0,
  });
  return res;
}
