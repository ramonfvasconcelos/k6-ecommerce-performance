import { check } from 'k6';
import { get, post, safeJson } from '../lib/http/client.js';
import { ENDPOINTS } from '../config/endpoints.js';
import { usersRegistered } from '../lib/metrics/custom-metrics.js';

export function register(user) {
  const res = post('/auth/register', user, ENDPOINTS.REGISTER);
  const ok = check(res, {
    'cadastro: status 201': (r) => r.status === 201,
    'cadastro: e-mail retornado igual ao enviado': (r) => safeJson(r, 'user.email') === user.email,
  });
  if (ok) usersRegistered.add(1);
  return res;
}

// Retorna o token JWT (ou undefined) – o token é REAPROVEITADO nas próximas requests
export function login(email, password) {
  const res = post('/auth/login', { email, password }, ENDPOINTS.LOGIN);
  check(res, {
    'login: status 200': (r) => r.status === 200,
    'login: token JWT retornado': (r) => typeof safeJson(r, 'token') === 'string',
  });
  return safeJson(res, 'token');
}

export function me(token, expectedEmail) {
  const res = get('/auth/me', ENDPOINTS.ME, token);
  check(res, {
    'auth/me: status 200': (r) => r.status === 200,
    'auth/me: token pertence ao usuário logado': (r) => safeJson(r, 'user.email') === expectedEmail,
  });
  return res;
}
