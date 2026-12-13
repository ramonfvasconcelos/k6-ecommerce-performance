import { check } from 'k6';
import exec from 'k6/execution';
import { get } from '../lib/http/client.js';
import { ENDPOINTS } from '../config/endpoints.js';
import { ADMIN_EMAIL, ADMIN_PASSWORD, BASE_URL, SETUP_PRODUCTS } from '../config/env.js';
import { login } from '../services/auth.service.js';
import { createCategory, createProduct } from '../services/catalog.service.js';
import { generateCategory, generateProduct } from '../lib/utils/data-generator.js';

// ---------------------------------------------------------------------------
// SETUP: executado UMA vez antes das VUs começarem.
// 1. Verifica se a API está no ar (aborta o teste se não estiver)
// 2. Faz login como admin e REAPROVEITA o token para criar massa via API
// 3. Cria uma categoria e N produtos com nomes únicos e estoque alto
// O objeto retornado é entregue como parâmetro `data` para todas as VUs.
// ---------------------------------------------------------------------------
export function setupTestData() {
  const health = get('/status', ENDPOINTS.STATUS);
  const up = check(health, { 'setup: API disponível': (r) => r.status === 200 });
  if (!up) exec.test.abort(`API indisponível em ${BASE_URL}. Suba a API antes de rodar o teste.`);

  const adminToken = login(ADMIN_EMAIL, ADMIN_PASSWORD);
  if (!adminToken) exec.test.abort('Não foi possível autenticar o administrador no setup.');

  const categoryId = createCategory(generateCategory(), adminToken);

  const productIds = [];
  for (let i = 0; i < SETUP_PRODUCTS; i += 1) {
    const id = createProduct(generateProduct(categoryId), adminToken);
    if (id) productIds.push(id);
  }
  if (productIds.length === 0) exec.test.abort('Setup não conseguiu criar produtos para o fluxo de compra.');

  console.log(`[setup] categoria ${categoryId} e ${productIds.length} produtos criados: ${productIds.join(', ')}`);
  return { adminToken, categoryId, productIds };
}
