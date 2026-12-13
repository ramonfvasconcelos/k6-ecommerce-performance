# Testes de Performance com k6 – E-commerce Performance Lab API

Projeto de teste de carga com [k6](https://k6.io) para a
[E-commerce Performance Lab API](https://github.com/tiagotaq/ecommerce_performance_lab_api).

O teste simula dois tipos de usuário ao mesmo tempo:

| Cenário | Modelo de carga | O que o usuário faz |
|---|---|---|
| `navegacao_catalogo` | **Fechado** (`ramping-vus`, quantidade de VUs) | Cliente já cadastrado faz login, lista categorias, filtra produtos, abre detalhe e estoque, busca produtos, consulta perfil e pedidos |
| `compras_checkout` | **Aberto** (`constant-arrival-rate`, throughput) | Novo cliente se cadastra com dados únicos, faz login, adiciona um produto ao carrinho, confere o carrinho, finaliza o pedido e consulta o pedido criado |

---

## Sumário

1. [Pré-requisitos](#1-pré-requisitos)
2. [Como executar](#2-como-executar)
3. [Estrutura do projeto](#3-estrutura-do-projeto)
4. [Onde cada conceito foi aplicado](#4-onde-cada-conceito-foi-aplicado)
5. [Resultados e endpoints fora do SLO](#5-resultados-e-endpoints-fora-do-slo)

---

## 1. Pré-requisitos

- [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) **v0.49+** (testado com **k6 v1.4.2**). É a versão que traz o web dashboard embutido.
- Node.js 18+ (para subir a API).

## 2. Como executar

### 2.1 Subir a API (em um terminal)

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api
npm install
npm start          # http://localhost:3000
```

> A API guarda tudo em memória. **Reinicie a API antes de cada execução** para começar sempre do mesmo estado.

### 2.2 Rodar o teste (em outro terminal, na raiz deste repositório)

**Smoke test** (1 iteração de cada fluxo, valida o script em segundos):

```bash
k6 run -e PROFILE=smoke test/k6/tests/ecommerce-load.test.js
```

**Teste de carga completo + web dashboard exportado em HTML** (~3 minutos):

Linux / macOS / Git Bash:

```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/dashboard.html \
k6 run test/k6/tests/ecommerce-load.test.js
```

Windows (PowerShell):

```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="reports/dashboard.html"
k6 run test/k6/tests/ecommerce-load.test.js
```

Durante a execução o dashboard fica disponível ao vivo em <http://localhost:5665>.
Ao final, o HTML é salvo em `reports/dashboard.html`.

> ⚠️ **É esperado que o k6 termine com thresholds reprovados (exit code 99).** Os thresholds
> representam o SLO do desafio (média ≤ 400 ms e ≤ 1% de erros por endpoint), e a API
> possui endpoints que violam esse SLO sob carga. Os thresholds reprovados apontam
> exatamente quais endpoints são esses. Veja a [seção 5](#5-resultados-e-endpoints-fora-do-slo).

### 2.3 Parâmetros via variáveis de ambiente

Qualquer parâmetro pode ser alterado com `-e NOME=valor`:

| Variável | Padrão | Descrição |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | URL da API |
| `PROFILE` | `load` | `load` (os 2 cenários), `closed` (só modelo fechado), `open` (só modelo aberto), `smoke` |
| `VUS` | `40` | VUs no platô do modelo fechado |
| `RAMP_UP` / `STEADY` / `RAMP_DOWN` | `30s` / `2m` / `30s` | Duração dos stages do modelo fechado |
| `CHECKOUT_RATE` | `5` | Compras iniciadas por segundo (modelo aberto) |
| `CHECKOUT_DURATION` | `3m` | Duração do modelo aberto |
| `CHECKOUT_PRE_VUS` / `CHECKOUT_MAX_VUS` | `20` / `150` | VUs pré-alocadas / máximas no modelo aberto |
| `THINK_TIME_MIN` / `THINK_TIME_MAX` | `0.5` / `1.5` | Intervalo (s) do think time |
| `SLO_AVG_LATENCY_MS` / `SLO_ERROR_RATE` | `400` / `0.01` | Valores do SLO usados nos thresholds |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@ecommerce.local` / `123456` | Usuário admin usado no `setup()` |
| `SETUP_PRODUCTS` | `10` | Produtos criados pelo `setup()` para o fluxo de compra |

Exemplo: `k6 run -e PROFILE=open -e CHECKOUT_RATE=10 test/k6/tests/ecommerce-load.test.js`

---

## 3. Estrutura do projeto

```
.
├── README.md
├── reports/
│   ├── dashboard.html            # Web dashboard exportado de uma execução
│   ├── summary.json              # Resumo da execução (--summary-export)
│   └── k6-console-output.txt     # Saída completa do terminal da execução
├── docs/
│   └── evidencias/               # Bônus: relatório + gráficos + prints dos endpoints fora do SLO
└── test/
    └── k6/
        ├── tests/
        │   └── ecommerce-load.test.js   # Ponto de entrada: options, setup e cenários
        ├── config/
        │   ├── env.js                   # Variáveis de ambiente e valores padrão
        │   ├── options.js               # Cenários (stages, modelos aberto/fechado) e thresholds
        │   └── endpoints.js             # Nome (tag) de cada endpoint
        ├── data/
        │   ├── users.json               # Massa: clientes pré-cadastrados
        │   └── search-criteria.json     # Massa: termos e filtros de busca
        ├── lib/
        │   ├── data/test-data.js        # SharedArray que carrega a massa
        │   ├── http/client.js           # Cliente HTTP (URL, headers, token, tags)
        │   ├── metrics/custom-metrics.js# Métricas customizadas
        │   └── utils/
        │       ├── data-generator.js    # Geração de dados únicos
        │       └── think-time.js        # Think time (sleep)
        ├── services/                    # Uma função por endpoint, com seus checks
        │   ├── auth.service.js
        │   ├── catalog.service.js
        │   ├── cart.service.js
        │   └── orders.service.js
        └── flows/                       # Jornadas de usuário
            ├── setup.flow.js            # Preparação da massa (setup)
            ├── browse-catalog.flow.js   # Navegação (modelo fechado)
            └── checkout.flow.js         # Compra (modelo aberto)
```

---

## 4. Onde cada conceito foi aplicado

### 4.1 Ramp-up e Ramp-down (stages)

📄 `test/k6/config/options.js`, cenário `navegacao_catalogo`

O executor `ramping-vus` sobe de 0 até `VUS` usuários (ramp-up), mantém um platô e desce até 0 (ramp-down):

```js
stages: [
  { duration: RAMP_UP, target: VUS },   // ramp-up: 0 -> VUS
  { duration: STEADY, target: VUS },    // platô
  { duration: RAMP_DOWN, target: 0 },   // ramp-down: VUS -> 0
],
```

As durações e o número de VUs vêm de variáveis de ambiente (`RAMP_UP`, `STEADY`, `RAMP_DOWN`, `VUS`).

### 4.2 Think Time (sleep)

📄 `test/k6/lib/utils/think-time.js`, usado em `flows/browse-catalog.flow.js` e `flows/checkout.flow.js`

A função `thinkTime()` chama `sleep()` com um tempo aleatório entre `THINK_TIME_MIN` e `THINK_TIME_MAX`, simulando o usuário lendo a página entre uma ação e outra:

```js
export function thinkTime(min = THINK_TIME_MIN, max = THINK_TIME_MAX) {
  const seconds = min + Math.random() * (max - min);
  sleep(seconds);
  return seconds * 1000;
}
```

Ela retorna o tempo dormido para que as métricas de jornada (`checkout_duration` e `browse_journey_duration`) desconsiderem o think time.

### 4.3 Checks

📄 `test/k6/services/*.service.js`

Cada função de serviço valida a resposta do seu endpoint. Os checks conferem o status code e também o conteúdo. Exemplo de `services/auth.service.js`:

```js
check(res, {
  'login: status 200': (r) => r.status === 200,
  'login: token JWT retornado': (r) => typeof safeJson(r, 'token') === 'string',
});
```

Outros exemplos: o carrinho contém o produto adicionado (`cart.service.js`), o pedido foi criado com status `PENDING` (`orders.service.js`), o detalhe do produto retorna o mesmo `id` solicitado (`catalog.service.js`) e o setup verifica se a API está no ar (`flows/setup.flow.js`).

### 4.4 Thresholds

📄 `test/k6/config/options.js`, objeto `thresholds`

- **Globais (SLO do desafio):** `http_req_duration: ['avg<400']` e `http_req_failed: ['rate<0.01']`, além de `checks: ['rate>0.95']`.
- **Por endpoint:** um laço cria o mesmo SLO para **cada endpoint**, usando a tag `name`. É isso que mostra no resumo exatamente qual endpoint viola o SLO:

```js
Object.values(ENDPOINTS).forEach((name) => {
  thresholds[`http_req_duration{name:${name}}`] = [`avg<${SLO_AVG_LATENCY_MS}`];
  thresholds[`http_req_failed{name:${name}}`] = [`rate<${SLO_ERROR_RATE}`];
});
```

- **Sobre métricas customizadas:** `checkout_duration: ['p(95)<3000']`, `order_success_rate: ['rate>0.99']`, `slo_latency_breach: ['rate<0.05']`.

### 4.5 Geração dinâmica de dados únicos

📄 `test/k6/lib/utils/data-generator.js`, usado em `flows/checkout.flow.js` e `flows/setup.flow.js`

A API rejeita e-mail repetido com `409`. Para garantir unicidade mesmo com várias VUs em paralelo e em execuções repetidas, `uniqueId()` combina o id da VU, o número da iteração no cenário, o timestamp e um sufixo aleatório:

```js
return `${vu}${iter}${Date.now()}${randomString(4)}`;
```

- `generateUser()` gera nome, **e-mail único** e senha para `POST /auth/register` (um usuário novo a cada iteração do checkout).
- `generateCategory()` e `generateProduct()` geram categoria e produtos com **nomes únicos**, criados no `setup()`.

### 4.6 Reaproveitamento de dados de outra request

O teste reaproveita dados em vários pontos:

| Dado | Gerado em | Reaproveitado em | Arquivo |
|---|---|---|---|
| **Token JWT** | `POST /auth/login` | `POST /cart/items`, `GET /cart`, `POST /orders`, `GET /orders/:id` (header `Authorization: Bearer`) | `flows/checkout.flow.js` |
| **Token JWT** (guardado na sessão da VU) | `POST /auth/login` na 1ª iteração | `GET /auth/me` e `GET /orders` em **todas** as iterações seguintes da VU | `flows/browse-catalog.flow.js` (variável `session`) |
| **Token do admin** | `POST /auth/login` no `setup()` | `POST /categories` e `POST /products` | `flows/setup.flow.js` |
| **Id da categoria** | `POST /categories` | `POST /products` (`categoryId`) | `flows/setup.flow.js` |
| **Id do produto** | resposta de `GET /products` | `GET /products/:id` e `GET /products/:id/stock` | `flows/browse-catalog.flow.js` |
| **Id do pedido** | resposta de `POST /orders` | `GET /orders/:id` | `flows/checkout.flow.js` |
| **E-mail/senha** gerados | `POST /auth/register` | `POST /auth/login` | `flows/checkout.flow.js` |

O header com o token é montado em um único lugar, `lib/http/client.js`:

```js
if (token) headers.Authorization = `Bearer ${token}`;
```

### 4.7 Variáveis de ambiente

📄 `test/k6/config/env.js`

Todos os parâmetros são lidos de `__ENV` e têm um valor padrão, por exemplo:

```js
export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
export const VUS = toInt(__ENV.VUS, 40);
export const CHECKOUT_RATE = toInt(__ENV.CHECKOUT_RATE, 5);
```

Isso permite mudar URL, credenciais, perfil de carga, quantidade de VUs, throughput, think time e o próprio SLO sem alterar o código (lista completa na [seção 2.3](#23-parâmetros-via-variáveis-de-ambiente)). O web dashboard também é ativado por variáveis de ambiente (`K6_WEB_DASHBOARD` e `K6_WEB_DASHBOARD_EXPORT`).

### 4.8 Massa de dados em arquivo externo com SharedArray (Data Driven Test)

📄 `test/k6/lib/data/test-data.js`, com dados em `test/k6/data/`

```js
export const users = new SharedArray('clientes', function () {
  return JSON.parse(open('../../data/users.json'));
});
export const searchCriteria = new SharedArray('criterios_busca', function () {
  return JSON.parse(open('../../data/search-criteria.json'));
});
```

- `users.json`: 60 clientes pré-cadastrados na API. Em `flows/browse-catalog.flow.js` cada VU usa um cliente diferente: `users[(exec.vu.idInTest - 1) % users.length]`.
- `search-criteria.json`: termo de busca, categoria e faixa de preço. A cada iteração um critério é sorteado e usado em `GET /products` e `GET /search/products`.

O `SharedArray` lê os arquivos uma única vez e compartilha os dados em memória entre todas as VUs.

### 4.9 Função setup

📄 `test/k6/tests/ecommerce-load.test.js` (exporta `setup()`), implementação em `test/k6/flows/setup.flow.js`

Executada **uma vez** antes das VUs:

1. Faz `GET /status` e **aborta o teste** (`exec.test.abort`) se a API não estiver no ar.
2. Faz login como **admin**.
3. Com o token do admin, cria **1 categoria e 10 produtos** com nomes únicos e estoque alto.
4. Retorna `{ adminToken, categoryId, productIds }`.

O retorno chega como `data` na função do cenário `checkout(data)`. O fluxo de compra sorteia um produto de `data.productIds` para colocar no carrinho. O estoque alto garante que nenhum erro `409 Estoque insuficiente` seja causado pelo próprio teste.

### 4.10 Métricas customizadas

📄 `test/k6/lib/metrics/custom-metrics.js`

| Métrica | Tipo | Onde é alimentada | O que mede |
|---|---|---|---|
| `checkout_duration` | Trend | `flows/checkout.flow.js` | Tempo da jornada de compra, sem o think time |
| `browse_journey_duration` | Trend | `flows/browse-catalog.flow.js` | Tempo da jornada de navegação, sem o think time |
| `order_success_rate` | Rate | `services/orders.service.js` | % de pedidos criados com sucesso |
| `slo_latency_breach` | Rate | `lib/http/client.js` | % de requests acima de 400 ms (com a tag `name` do endpoint) |
| `users_registered` | Counter | `services/auth.service.js` | Usuários cadastrados com sucesso |
| `orders_created` | Counter | `services/orders.service.js` | Pedidos criados com sucesso |
| `app_errors_5xx` | Counter | `lib/http/client.js` | Respostas 5xx (erros da aplicação), por endpoint |

### 4.11 Carga com modelo fechado (quantidade de usuários virtuais)

📄 `test/k6/config/options.js`, cenário `navegacao_catalogo`

Executor **`ramping-vus`**: a carga é definida pela **quantidade de VUs** (até `VUS=40`). Cada VU só começa uma nova iteração quando termina a anterior. Por isso o throughput cai quando a API fica lenta, que é o comportamento de um sistema fechado.

```js
navegacao_catalogo: {
  executor: 'ramping-vus',
  exec: 'browseCatalog',
  startVUs: 0,
  stages: [ ... ],
}
```

### 4.12 Carga com modelo aberto (throughput)

📄 `test/k6/config/options.js`, cenário `compras_checkout`

Executor **`constant-arrival-rate`**: a carga é definida pelo **throughput**, ou seja, `CHECKOUT_RATE` (5) jornadas de compra iniciadas **por segundo**, independentemente do tempo de resposta. O k6 aloca VUs (de `preAllocatedVUs` até `maxVUs`) conforme necessário para manter a taxa.

```js
compras_checkout: {
  executor: 'constant-arrival-rate',
  exec: 'checkout',
  rate: CHECKOUT_RATE,
  timeUnit: '1s',
  duration: CHECKOUT_DURATION,
  preAllocatedVUs: CHECKOUT_PRE_VUS,
  maxVUs: CHECKOUT_MAX_VUS,
}
```

Os dois modelos rodam **em paralelo** no perfil padrão (`PROFILE=load`). Também podem rodar isolados com `PROFILE=closed` ou `PROFILE=open`.

### 4.13 Modularização

O teste é dividido em camadas, cada uma com uma responsabilidade (ver [estrutura](#3-estrutura-do-projeto)):

- **`tests/`**: ponto de entrada. Só importa `options`, `setup` e os fluxos, e liga cada cenário à sua função (`exec`).
- **`config/`**: variáveis de ambiente, cenários, thresholds e nomes dos endpoints.
- **`data/`** + **`lib/data/`**: massa de dados e sua carga via SharedArray.
- **`lib/`**: código reutilizável (cliente HTTP, métricas, geração de dados, think time).
- **`services/`**: uma função por endpoint, com seus checks (reutilizadas por todos os fluxos).
- **`flows/`**: jornadas de usuário que combinam os serviços.

Os módulos usam `import`/`export` de ES Modules.

---

## 5. Resultados e endpoints fora do SLO

**SLO:** latência média ≤ **400 ms** e taxa de erros ≤ **1%** para todos os endpoints.

O resumo do k6 mostra cada endpoint separadamente, graças aos thresholds por tag `name`.
Execução de referência: `reports/dashboard.html`, `reports/summary.json` e `reports/k6-console-output.txt`.

| Endpoint | Latência média | Taxa de erros | Situação |
|---|---|---|---|
| `GET /search/products` | **1,11 s** | 0% | ❌ Latência acima do SLO |
| `GET /products` | **530 ms** | 0% | ❌ Latência acima do SLO |
| `POST /orders` | 56 ms | **87,7%** (HTTP 503) | ❌ Erros acima do SLO |
| `GET /orders` | 54 ms | **24,9%** (HTTP 503) | ❌ Erros acima do SLO |
| Demais 12 endpoints | < 25 ms | 0% | ✅ Dentro do SLO |

Os erros são **erros da aplicação** (`503 Falha temporária ao processar a solicitação`). Eles não são causados pelo teste:
cada compra usa um usuário recém-criado (carrinho exclusivo) e produtos com estoque alto. No smoke test,
com baixa carga, todos os endpoints passam com 0% de erro.

A análise completa, com gráficos, requests, prints do dashboard e causa raiz, está em [`docs/evidencias/RELATORIO-EVIDENCIAS.md`](docs/evidencias/RELATORIO-EVIDENCIAS.md) (também em [PDF](docs/evidencias/RELATORIO-EVIDENCIAS.pdf)).
