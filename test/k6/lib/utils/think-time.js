import { sleep } from 'k6';
import { THINK_TIME_MIN, THINK_TIME_MAX } from '../../config/env.js';

// THINK TIME: simula o tempo que um usuário real leva entre uma ação e outra
// (ler a página, escolher um produto...). Valor aleatório entre MIN e MAX.
// Retorna os milissegundos dormidos, para que as métricas de jornada possam
// descontar o think time e medir só o tempo de resposta da aplicação.
export function thinkTime(min = THINK_TIME_MIN, max = THINK_TIME_MAX) {
  const seconds = min + Math.random() * (max - min);
  sleep(seconds);
  return seconds * 1000;
}
