# Relatório de Evidências: endpoints fora do SLO

**Projeto:** k6-ecommerce-performance
**Sistema testado:** [E-commerce Performance Lab API](https://github.com/tiagotaq/ecommerce_performance_lab_api), rodando localmente em `http://localhost:3000`
**Ferramenta:** k6 v1.4.2
**Data da execução:** 13/12/2026, 19:52–19:55 (BRT)
**Artefatos da execução:** [`reports/dashboard.html`](../../reports/dashboard.html), [`reports/summary.json`](../../reports/summary.json), [`reports/k6-console-output.txt`](../../reports/k6-console-output.txt)

---

## 1. Resumo

O teste de carga encontrou **4 endpoints que violam o SLO** (latência média ≤ 400 ms e erros ≤ 1%):

| # | Endpoint | Problema | Valor medido | SLO |
|---|---|---|---|---|
| 1 | `GET /search/products` | **Latência** | média **1,11 s** (mediana 2 s, p95 2,01 s) | ≤ 400 ms |
| 2 | `GET /products` | **Latência** | média **530 ms** (mediana 800 ms, p95 815 ms) | ≤ 400 ms |
| 3 | `POST /orders` | **Erros** | **87,7%** de falhas (786 de 896, HTTP 503) | ≤ 1% |
| 4 | `GET /orders` | **Erros** | **24,9%** de falhas (197 de 791, HTTP 503) | ≤ 1% |

Os outros **12 endpoints** testados na mesma execução ficaram com latência média abaixo de 25 ms e **0% de erros**.

Os problemas **dependem da carga**. Com 1 usuário (smoke test), os 4 endpoints respondem em ~51 ms e sem erros. Eles degradam quando o throughput total da API passa de ~30 a 60 req/s.

---

## 2. Como o teste foi executado

| Item | Valor |
|---|---|
| Comando | `K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/dashboard.html k6 run test/k6/tests/ecommerce-load.test.js` |
| Cenário 1: modelo fechado | `navegacao_catalogo` (`ramping-vus`): 0→40 VUs em 30 s, 2 min em 40 VUs, 40→0 em 30 s |
| Cenário 2: modelo aberto | `compras_checkout` (`constant-arrival-rate`): 5 compras/s por 3 min |
| Think time | 0,5 s a 1,5 s entre ações |
| Throughput total | média **55 req/s**, platô **~61 req/s**, pico **82 req/s** |
| Total de requisições | 10.180 |
| Estado inicial | API reiniciada imediatamente antes da execução (dados em memória) |

### Como garantimos que os erros são da aplicação e não do teste

- **Cada compra usa um usuário novo e único** (`generateUser()`). O carrinho é exclusivo da iteração, então não existe "carrinho vazio" causado por duas VUs compartilhando o mesmo usuário.
- **Os produtos comprados são criados no `setup()` com estoque de 1.000.000**, o que elimina `409 Estoque insuficiente`.
- **No smoke test todos os checks passam e há 0% de erro** em todos os endpoints (ver [`smoke-baixa-carga.txt`](smoke-baixa-carga.txt)).
- **Todos os erros foram `HTTP 503`**, nenhum 4xx. A mensagem é `Falha temporária ao processar a solicitação`, gerada pela própria API.
- **O log da API registrou exatamente 983 erros**, o mesmo total de falhas medido pelo k6 (`http_req_failed: 983 out of 10180`). Ver [`api-log-erros-503.txt`](api-log-erros-503.txt).

---

## 3. Visão geral: por endpoint

![Latência média por endpoint](01-latencia-media-por-endpoint.png)

![Taxa de erros por endpoint](02-taxa-de-erros-por-endpoint.png)

Thresholds reprovados no final da execução (saída do k6):

```
level=error msg="thresholds on metrics 'checks, http_req_duration{name:GET /products},
http_req_duration{name:GET /search/products}, http_req_failed, http_req_failed{name:GET /orders},
http_req_failed{name:POST /orders}, order_success_rate, slo_latency_breach' have been crossed"
```

---

## 4. Endpoint 1: `GET /search/products` (latência)

### Request realizada

Fluxo `browse-catalog.flow.js` → `services/catalog.service.js`:

```js
export function searchProducts(criteria) {
  const res = get(`/search/products?${toQuery(criteria)}`, ENDPOINTS.SEARCH);
  check(res, {
    'busca: status 200': (r) => r.status === 200,
    'busca: retornou itens': (r) => (safeJson(r, 'total') || 0) > 0,
  });
  return res;
}
```

Exemplo de request (critério sorteado de `data/search-criteria.json`):

```
GET http://localhost:3000/search/products?q=notebook&category=Electronics&minPrice=100&maxPrice=5000
```

### Métricas (k6)

```
{ name:GET /search/products }......: avg=1.11s  min=50.06ms  med=2s  max=2.04s  p(90)=2s  p(95)=2.01s
{name:GET /search/products}  ✗ 'avg<400' avg=1.11s
```

| | Baixa carga (smoke) | Sob carga |
|---|---|---|
| Latência média | 51 ms | **1.110 ms** (2,8× o SLO) |
| Mediana | 51 ms | **2.000 ms** |
| Erros | 0% | 0% |

**Comportamento:** a degradação é **abrupta**. O endpoint responde em ~50 ms enquanto o throughput está baixo e salta direto para ~2 s quando a API passa de ~60 req/s (por volta de 25 s de teste, no gráfico abaixo). Ele volta a ~50 ms assim que a carga cai no ramp-down.

---

## 5. Endpoint 2: `GET /products` (latência)

### Request realizada

```js
export function listProducts(filters) {
  const res = get(`/products?${toQuery(filters)}`, ENDPOINTS.PRODUCTS_LIST);
  check(res, {
    'produtos: status 200': (r) => r.status === 200,
    'produtos: retorno paginado': (r) => Array.isArray(safeJson(r, 'items')) && safeJson(r, 'page') !== undefined,
  });
  return res;
}
```

```
GET http://localhost:3000/products?category=Electronics&minPrice=100&maxPrice=5000&page=1&limit=10
```

### Métricas (k6)

```
{ name:GET /products }.............: avg=529.81ms  min=51.7ms  med=800.46ms  max=834.39ms  p(90)=808.2ms  p(95)=815.04ms
{name:GET /products}  ✗ 'avg<400' avg=529.81ms
```

| | Baixa carga (smoke) | Sob carga |
|---|---|---|
| Latência média | 51 ms | **530 ms** |
| Mediana | 51 ms | **800 ms** |
| Erros | 0% | 0% |

**Comportamento:** a degradação é **gradual**. Por volta de 10 s de teste, ainda no ramp-up, a latência sobe de ~50 ms para ~200 ms. Quando o throughput passa de ~60 req/s, ela chega a ~800 ms e permanece acima do SLO durante todo o platô.

### Latência × throughput ao longo do teste

![Latência x throughput](03-latencia-x-throughput.png)

As duas curvas acompanham o throughput (linha azul): sobem no ramp-up, ficam altas no platô e voltam ao normal no ramp-down.

---

## 6. Endpoint 3: `POST /orders` (erros)

### Request realizada

Fluxo `checkout.flow.js` (usuário recém-cadastrado, token do login, carrinho com produto do setup) → `services/orders.service.js`:

```js
export function createOrder(token) {
  const res = post('/orders', undefined, ENDPOINTS.ORDER_CREATE, token);
  const ok = check(res, {
    'pedido: status 201': (r) => r.status === 201,
    'pedido: criado com status PENDING': (r) => safeJson(r, 'status') === 'PENDING',
  });
  orderSuccessRate.add(ok);
  ...
}
```

```
POST http://localhost:3000/orders
Authorization: Bearer <token obtido em POST /auth/login>
```

Resposta de erro recebida:

```
HTTP/1.1 503 Service Unavailable
{"error":"Falha temporária ao processar a solicitação"}
```

### Métricas (k6)

```
{ name:POST /orders }..............: 87.72% 786 out of 896      (http_req_failed)
{name:POST /orders}  ✗ 'rate<0.01' rate=87.72%
order_success_rate ✗ 'rate>0.99' rate=12.27%   (110 out of 896)
✗ pedido: status 201
  ↳ 12% — ✓ 110 / ✗ 786
```

Distribuição de status (dados brutos da execução): **201 → 110**, **503 → 786**.

**Impacto de negócio:** somente **12,3%** das jornadas de compra terminaram em pedido. O cadastro, o login e o carrinho funcionaram em 100% dos casos.

---

## 7. Endpoint 4: `GET /orders` (erros)

### Request realizada

Fluxo `browse-catalog.flow.js` (área do cliente, reaproveitando o token da sessão da VU):

```js
export function listOrders(token) {
  const res = get('/orders', ENDPOINTS.ORDERS_LIST, token);
  check(res, {
    'pedidos: status 200': (r) => r.status === 200,
    'pedidos: retorna lista': (r) => Array.isArray(safeJson(r, 'items')),
  });
  return res;
}
```

```
GET http://localhost:3000/orders
Authorization: Bearer <token>
```

### Métricas (k6)

```
{ name:GET /orders }...............: 24.90% 197 out of 791      (http_req_failed)
{name:GET /orders}  ✗ 'rate<0.01' rate=24.90%
✗ pedidos: status 200
  ↳ 75% — ✓ 594 / ✗ 197
```

Distribuição de status: **200 → 594**, **503 → 197**.

### Taxa de erros × throughput ao longo do teste

![Erros x throughput](04-erros-x-throughput.png)

- `POST /orders` começa a falhar com throughput bem baixo (~10 req/s) e fica perto de 90% de erro durante quase todo o teste.
- `GET /orders` só passa a falhar quando o throughput passa de ~30 req/s, e a taxa de erro cresce conforme a carga aumenta.

---

## 8. Web dashboard da execução

Visão geral (request rate, p95 de duração e taxa de falhas ao longo do tempo):

![Dashboard overview](05-dashboard-overview.png)

Resumo do dashboard com as métricas customizadas (`order_success_rate` = 12,3%, `slo_latency_breach` = 8,5%, `app_errors_5xx` = 983):

![Dashboard summary](06-dashboard-summary.png)

---

## 9. Causa raiz (análise do código da API)

O código da API confirma o que o teste mostrou. Os 4 endpoints chamam `applyProfile()` (`src/utils/performance.js`). Essa função lê quantas requisições a API recebeu no último segundo, **somando todos os endpoints** (`src/services/requestRateMonitor.js`), e injeta atraso ou erro 503 de acordo com essa taxa:

```js
async function applyProfile(profile) {
  const rate = getRequestsPerSecond(); let delay = 50, errorChance = 0;
  if (profile === 'gradual-latency') delay = rate <= 30 ? 50 : rate <= 60 ? 200 : rate <= 100 ? 800 : 2500;
  if (profile === 'abrupt-latency') delay = rate <= 60 ? 50 : 2000;
  if (profile === 'gradual-errors') { delay = 50; errorChance = rate <= 30 ? 0 : rate <= 60 ? .15 : rate <= 100 ? .30 : .80; }
  if (profile === 'abrupt-errors') { delay = 50; errorChance = rate <= 10 ? 0 : .90; }
  await wait(delay);
  if (Math.random() < errorChance) { ... error.status = 503; throw error; }
}
```

| Endpoint (`src/app.js`) | Perfil | Comportamento | Observado no teste |
|---|---|---|---|
| `GET /products` | `gradual-latency` | 50 ms → 200 ms (>30 rps) → 800 ms (>60 rps) → 2,5 s (>100 rps) | ✅ 200 ms no ramp-up, ~800 ms no platô |
| `GET /search/products` | `abrupt-latency` | 50 ms → 2 s acima de 60 rps | ✅ salto de 50 ms para 2 s |
| `GET /orders` | `gradual-errors` | 0% → 15% (>30 rps) → 30% (>60 rps) → 80% (>100 rps) | ✅ 24,9% (platô entre 60 e 80 rps) |
| `POST /orders` | `abrupt-errors` | 0% → 90% acima de 10 rps | ✅ 87,7% |

O log da API mostra a origem dos erros (trecho completo em [`api-log-erros-503.txt`](api-log-erros-503.txt)):

```
[2026-12-13T22:52:21.895Z] Error: Falha temporária ao processar a solicitação
    at applyProfile (/home/claude/api/src/utils/performance.js:10:52)
    at async /home/claude/api/src/app.js:51:51
```

(`app.js:51` é a rota `POST /orders`.)

---

## 10. Como reproduzir

```bash
# terminal 1: API
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api && npm install && npm start

# terminal 2: teste (na raiz deste repositório)
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/dashboard.html \
k6 run test/k6/tests/ecommerce-load.test.js

# linha de base (sem carga): os mesmos endpoints passam no SLO
k6 run -e PROFILE=smoke test/k6/tests/ecommerce-load.test.js
```

## 11. Conclusão e recomendações

| Endpoint | Severidade | Recomendação |
|---|---|---|
| `POST /orders` | **Crítica**: 88% das compras falham com apenas ~10 req/s | Corrigir a falha sob concorrência. Até lá, criar alerta de taxa de 5xx e prever retry idempotente no cliente |
| `GET /search/products` | **Alta**: degradação abrupta para 2 s | Investigar o gargalo acima de 60 rps (cache de buscas, índice para filtro por texto/categoria) |
| `GET /orders` | **Alta**: 25% de erro no platô | Mesmo tratamento do `POST /orders`. A taxa cresce com a carga, então limitar ou escalar antes de 30 rps |
| `GET /products` | **Média**: 530 ms de média, piora gradualmente | Cache da listagem/paginação e teste de stress acima de 100 rps (pela análise do código, chega a 2,5 s) |
