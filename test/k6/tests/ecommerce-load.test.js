// ===========================================================================
// Teste de performance – E-commerce Performance Lab API
// Arquivo principal: apenas orquestra. Configuração, massa de dados,
// serviços e fluxos ficam em módulos separados (ver README.md).
// ===========================================================================
import { options as testOptions } from '../config/options.js';
import { setupTestData } from '../flows/setup.flow.js';
import { browseCatalogFlow } from '../flows/browse-catalog.flow.js';
import { checkoutFlow } from '../flows/checkout.flow.js';

export const options = testOptions;

// Executado uma única vez antes do teste; o retorno vira o parâmetro `data`
export function setup() {
  return setupTestData();
}

// Cenário "navegacao_catalogo" (modelo fechado – ramping-vus)
export function browseCatalog() {
  browseCatalogFlow();
}

// Cenário "compras_checkout" (modelo aberto – constant-arrival-rate)
export function checkout(data) {
  checkoutFlow(data);
}

// Função padrão (caso o script seja executado sem cenários)
export default function (data) {
  browseCatalogFlow();
  checkoutFlow(data);
}
