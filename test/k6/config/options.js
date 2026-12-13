import {
  PROFILE, VUS, RAMP_UP, STEADY, RAMP_DOWN,
  CHECKOUT_RATE, CHECKOUT_DURATION, CHECKOUT_PRE_VUS, CHECKOUT_MAX_VUS,
  SLO_AVG_LATENCY_MS, SLO_ERROR_RATE,
} from './env.js';
import { ENDPOINTS } from './endpoints.js';

// ---------------------------------------------------------------------------
// CENÁRIOS
// ---------------------------------------------------------------------------

// MODELO FECHADO: a carga é definida pela QUANTIDADE DE USUÁRIOS VIRTUAIS.
// Executor `ramping-vus` com STAGES de RAMP-UP, platô e RAMP-DOWN.
const closedModel = {
  navegacao_catalogo: {
    executor: 'ramping-vus',
    exec: 'browseCatalog',
    startVUs: 0,
    stages: [
      { duration: RAMP_UP, target: VUS },   // ramp-up: 0 -> VUS
      { duration: STEADY, target: VUS },    // platô
      { duration: RAMP_DOWN, target: 0 },   // ramp-down: VUS -> 0
    ],
    gracefulRampDown: '10s',
    tags: { modelo: 'fechado' },
  },
};

// MODELO ABERTO: a carga é definida por THROUGHPUT (iterações/segundo),
// independente de quanto tempo cada iteração leva.
// Executor `constant-arrival-rate`: CHECKOUT_RATE compras iniciadas por segundo.
const openModel = {
  compras_checkout: {
    executor: 'constant-arrival-rate',
    exec: 'checkout',
    rate: CHECKOUT_RATE,
    timeUnit: '1s',
    duration: CHECKOUT_DURATION,
    preAllocatedVUs: CHECKOUT_PRE_VUS,
    maxVUs: CHECKOUT_MAX_VUS,
    tags: { modelo: 'aberto' },
  },
};

// Execução rápida para validar o script (1 iteração de cada fluxo)
const smoke = {
  smoke_navegacao: { executor: 'per-vu-iterations', exec: 'browseCatalog', vus: 1, iterations: 1 },
  smoke_checkout: { executor: 'per-vu-iterations', exec: 'checkout', vus: 1, iterations: 1 },
};

const profiles = {
  load: { ...closedModel, ...openModel },
  closed: closedModel,
  open: openModel,
  smoke,
};

// ---------------------------------------------------------------------------
// THRESHOLDS (critérios de aceite = SLO do desafio)
// ---------------------------------------------------------------------------
const thresholds = {
  // SLO global: latência média <= 400ms e até 1% de erros
  http_req_duration: [`avg<${SLO_AVG_LATENCY_MS}`],
  http_req_failed: [`rate<${SLO_ERROR_RATE}`],
  checks: ['rate>0.95'],

  // Métricas customizadas
  checkout_duration: ['p(95)<3000'],
  order_success_rate: ['rate>0.99'],
  slo_latency_breach: ['rate<0.05'],
};

// SLO aplicado a CADA endpoint (usa a tag `name`). É isso que permite apontar,
// no resumo final e no dashboard, exatamente quais endpoints violam o SLO.
Object.values(ENDPOINTS).forEach((name) => {
  thresholds[`http_req_duration{name:${name}}`] = [`avg<${SLO_AVG_LATENCY_MS}`];
  thresholds[`http_req_failed{name:${name}}`] = [`rate<${SLO_ERROR_RATE}`];
});

export const options = {
  scenarios: profiles[PROFILE] || profiles.load,
  thresholds,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)'],
};
