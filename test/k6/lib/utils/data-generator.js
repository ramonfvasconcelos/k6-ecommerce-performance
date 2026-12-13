import exec from 'k6/execution';

// ---------------------------------------------------------------------------
// GERAÇÃO DINÂMICA DE DADOS ÚNICOS
// A API recusa e-mails repetidos (409). Para garantir unicidade mesmo com
// várias VUs em paralelo e execuções repetidas, o identificador combina:
//   - id da VU no teste (exec.vu.idInTest)
//   - número da iteração no cenário (exec.scenario.iterationInTest)
//   - timestamp em ms + sufixo aleatório
// ---------------------------------------------------------------------------

const FIRST_NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique', 'Isabela', 'João', 'Larissa', 'Marcos'];
const LAST_NAMES = ['Silva', 'Souza', 'Oliveira', 'Santos', 'Pereira', 'Costa', 'Rodrigues', 'Almeida', 'Lima', 'Ferreira'];

export function randomString(length = 6) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < length; i += 1) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

export function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function uniqueId() {
  let vu = 0;
  let iter = 0;
  try {
    vu = exec.vu.idInTest;
    iter = exec.scenario.iterationInTest;
  } catch (e) {
    // setup/teardown não possuem VU/cenário: mantém 0
  }
  return `${vu}${iter}${Date.now()}${randomString(4)}`;
}

export function generateUser() {
  const id = uniqueId();
  const first = randomItem(FIRST_NAMES);
  const last = randomItem(LAST_NAMES);
  return {
    name: `${first} ${last} ${id}`,
    email: `${first}.${last}.${id}@k6perf.test`.toLowerCase(),
    password: `Pwd@${randomString(8)}`,
  };
}

export function generateCategory() {
  return { name: `K6 Categoria ${uniqueId()}` };
}

export function generateProduct(categoryId) {
  return {
    name: `K6 Produto ${uniqueId()}`,
    description: 'Produto criado dinamicamente pelo teste de performance',
    categoryId,
    price: Number((Math.random() * 900 + 100).toFixed(2)),
    stock: 1000000, // estoque alto: evita 409 causados pelo próprio teste
  };
}
