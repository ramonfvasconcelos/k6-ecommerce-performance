import { Counter, Rate, Trend } from 'k6/metrics';

// ---------------------------------------------------------------------------
// MÉTRICAS CUSTOMIZADAS
// ---------------------------------------------------------------------------

// Trend: duração total (ms) da jornada de compra (cadastro -> pedido)
export const checkoutDuration = new Trend('checkout_duration', true);

// Trend: duração total (ms) da jornada de navegação no catálogo
export const browseDuration = new Trend('browse_journey_duration', true);

// Rate: % de pedidos (POST /orders) criados com sucesso
export const orderSuccessRate = new Rate('order_success_rate');

// Rate: % de requisições que ultrapassaram o SLO de latência (400ms),
// marcada com a tag `name` do endpoint para análise individual
export const sloLatencyBreach = new Rate('slo_latency_breach');

// Counters: volume de negócio gerado pelo teste
export const usersRegistered = new Counter('users_registered');
export const ordersCreated = new Counter('orders_created');
export const appErrors5xx = new Counter('app_errors_5xx');
