import http from 'k6/http';
import { BASE_URL, SLO_AVG_LATENCY_MS } from '../../config/env.js';
import { sloLatencyBreach, appErrors5xx } from '../metrics/custom-metrics.js';

// Cliente HTTP centralizado: monta URL, headers (incluindo o token Bearer),
// aplica a tag `name` do endpoint e alimenta as métricas customizadas.

function buildParams(name, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return { headers, tags: { name } };
}

function track(res, name) {
  sloLatencyBreach.add(res.timings.duration > SLO_AVG_LATENCY_MS, { name });
  if (res.status >= 500) appErrors5xx.add(1, { name });
  return res;
}

export function get(path, name, token) {
  return track(http.get(`${BASE_URL}${path}`, buildParams(name, token)), name);
}

export function post(path, body, name, token) {
  const payload = body === undefined ? null : JSON.stringify(body);
  return track(http.post(`${BASE_URL}${path}`, payload, buildParams(name, token)), name);
}

// Lê um campo do JSON da resposta sem quebrar a iteração caso o corpo
// não seja um JSON válido (ex.: erro 503 com HTML).
export function safeJson(res, selector) {
  try {
    return res.json(selector);
  } catch (e) {
    return undefined;
  }
}

// Monta query string a partir de um objeto
export function toQuery(params) {
  return Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
    .join('&');
}
