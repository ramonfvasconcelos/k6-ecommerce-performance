import { group } from 'k6';
import exec from 'k6/execution';
import { users, searchCriteria } from '../lib/data/test-data.js';
import { safeJson } from '../lib/http/client.js';
import { thinkTime } from '../lib/utils/think-time.js';
import { randomItem } from '../lib/utils/data-generator.js';
import { browseDuration } from '../lib/metrics/custom-metrics.js';
import { login, me } from '../services/auth.service.js';
import { listCategories, listProducts, getProduct, getStock, searchProducts } from '../services/catalog.service.js';
import { listOrders } from '../services/orders.service.js';

// Sessão da VU: cada VU possui sua própria cópia deste módulo, então o token
// obtido no primeiro login é REAPROVEITADO em todas as iterações seguintes.
let session = null;

// ---------------------------------------------------------------------------
// FLUXO: cliente já cadastrado navega pelo catálogo (modelo FECHADO)
// ---------------------------------------------------------------------------
export function browseCatalogFlow() {
  const start = Date.now();
  let thinking = 0;

  // Data driven: cada VU usa um cliente diferente do arquivo users.json
  const user = users[(exec.vu.idInTest - 1) % users.length];
  // Data driven: critério de busca sorteado do arquivo search-criteria.json
  const criteria = randomItem(searchCriteria);

  group('01 - Login do cliente', () => {
    if (!session) {
      const token = login(user.email, user.password);
      if (token) session = { token, email: user.email };
    }
  });
  thinking += thinkTime();

  let productId;
  group('02 - Navegar no catálogo', () => {
    listCategories();
    thinking += thinkTime();

    const res = listProducts({
      category: criteria.category,
      minPrice: criteria.minPrice,
      maxPrice: criteria.maxPrice,
      page: 1,
      limit: 10,
    });
    // Reaproveitamento de dados: o id do produto vem da resposta da listagem
    const items = safeJson(res, 'items') || [];
    if (items.length > 0) productId = randomItem(items).id;
  });
  thinking += thinkTime();

  group('03 - Ver detalhe e estoque do produto', () => {
    if (!productId) return;
    getProduct(productId);
    getStock(productId);
  });
  thinking += thinkTime();

  group('04 - Buscar produtos', () => {
    searchProducts({
      q: criteria.q,
      category: criteria.category,
      minPrice: criteria.minPrice,
      maxPrice: criteria.maxPrice,
    });
  });
  thinking += thinkTime();

  group('05 - Área do cliente', () => {
    if (!session) return;
    // Reaproveitamento do token JWT gerado no login
    me(session.token, session.email);
    const res = listOrders(session.token);
    if (res.status === 401) session = null; // força novo login se o token expirar
  });

  browseDuration.add(Date.now() - start - thinking);
  thinkTime();
}
