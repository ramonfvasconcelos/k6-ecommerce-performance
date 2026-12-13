import { check } from 'k6';
import { get, post, safeJson } from '../lib/http/client.js';
import { ENDPOINTS } from '../config/endpoints.js';
import { orderSuccessRate, ordersCreated } from '../lib/metrics/custom-metrics.js';

export function createOrder(token) {
  const res = post('/orders', undefined, ENDPOINTS.ORDER_CREATE, token);
  const ok = check(res, {
    'pedido: status 201': (r) => r.status === 201,
    'pedido: criado com status PENDING': (r) => safeJson(r, 'status') === 'PENDING',
  });
  orderSuccessRate.add(ok);
  if (ok) ordersCreated.add(1);
  return safeJson(res, 'id');
}

export function getOrder(token, orderId) {
  const res = get(`/orders/${orderId}`, ENDPOINTS.ORDER_DETAIL, token);
  check(res, {
    'detalhe pedido: status 200': (r) => r.status === 200,
    'detalhe pedido: id correto': (r) => safeJson(r, 'id') === orderId,
  });
  return res;
}

export function listOrders(token) {
  const res = get('/orders', ENDPOINTS.ORDERS_LIST, token);
  check(res, {
    'pedidos: status 200': (r) => r.status === 200,
    'pedidos: retorna lista': (r) => Array.isArray(safeJson(r, 'items')),
  });
  return res;
}
