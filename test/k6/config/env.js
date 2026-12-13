// ---------------------------------------------------------------------------
// VARIÁVEIS DE AMBIENTE
// Todos os parâmetros do teste podem ser sobrescritos via `-e NOME=valor`
// (ex.: k6 run -e BASE_URL=http://localhost:3000 -e VUS=50 ...).
// Os valores abaixo são apenas os padrões usados quando nada é informado.
// ---------------------------------------------------------------------------

const toInt = (value, fallback) => {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toFloat = (value, fallback) => {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

// URL da API alvo
export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

// Credenciais do administrador (usadas na função setup)
export const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'admin@ecommerce.local';
export const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || '123456';

// Perfil de carga: load (padrão) | closed | open | smoke
export const PROFILE = (__ENV.PROFILE || 'load').toLowerCase();

// Modelo FECHADO (ramping-vus): quantidade de usuários virtuais no platô
export const VUS = toInt(__ENV.VUS, 40);
export const RAMP_UP = __ENV.RAMP_UP || '30s';
export const STEADY = __ENV.STEADY || '2m';
export const RAMP_DOWN = __ENV.RAMP_DOWN || '30s';

// Modelo ABERTO (constant-arrival-rate): compras (iterações) iniciadas por segundo
export const CHECKOUT_RATE = toInt(__ENV.CHECKOUT_RATE, 5);
export const CHECKOUT_DURATION = __ENV.CHECKOUT_DURATION || '3m';
export const CHECKOUT_PRE_VUS = toInt(__ENV.CHECKOUT_PRE_VUS, 20);
export const CHECKOUT_MAX_VUS = toInt(__ENV.CHECKOUT_MAX_VUS, 150);

// Think time (segundos) – intervalo aleatório entre ações do usuário
export const THINK_TIME_MIN = toFloat(__ENV.THINK_TIME_MIN, 0.5);
export const THINK_TIME_MAX = toFloat(__ENV.THINK_TIME_MAX, 1.5);

// SLO definido no desafio
export const SLO_AVG_LATENCY_MS = toInt(__ENV.SLO_AVG_LATENCY_MS, 400);
export const SLO_ERROR_RATE = toFloat(__ENV.SLO_ERROR_RATE, 0.01);

// Quantidade de produtos criados pelo setup para o fluxo de compra
export const SETUP_PRODUCTS = toInt(__ENV.SETUP_PRODUCTS, 10);
