import { SharedArray } from 'k6/data';

// ---------------------------------------------------------------------------
// DATA DRIVEN TEST com SharedArray
// Os arquivos JSON são lidos UMA única vez (no init) e compartilhados entre
// todas as VUs em memória somente-leitura, em vez de cada VU ter uma cópia.
// ---------------------------------------------------------------------------

// Clientes pré-cadastrados na API (seed) usados no fluxo de navegação
export const users = new SharedArray('clientes', function () {
  return JSON.parse(open('../../data/users.json'));
});

// Critérios de busca/filtro usados nas consultas de catálogo
export const searchCriteria = new SharedArray('criterios_busca', function () {
  return JSON.parse(open('../../data/search-criteria.json'));
});
