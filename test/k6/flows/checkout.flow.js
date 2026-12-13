import { group } from 'k6';
import { thinkTime } from '../lib/utils/think-time.js';
import { generateUser, randomItem, randomInt } from '../lib/utils/data-generator.js';
import { checkoutDuration } from '../lib/metrics/custom-metrics.js';
import { register, login } from '../services/auth.service.js';
import { addItem, getCart } from '../services/cart.service.js';
import { createOrder, getOrder } from '../services/orders.service.js';

// ---------------------------------------------------------------------------
// FLUXO: novo cliente se cadastra e faz uma compra (modelo ABERTO)
// Cada iteração usa um usuário NOVO e ÚNICO, então cada carrinho é
// exclusivo da iteração e não há conflito entre VUs (evita erros causados
// pelo próprio teste, como "Carrinho vazio" ou "E-mail já cadastrado").
// ---------------------------------------------------------------------------
export function checkoutFlow(data) {
  const start = Date.now();
  let thinking = 0;

  // Geração dinâmica de dados únicos
  const user = generateUser();
  let token;

  group('01 - Cadastro de novo cliente', () => {
    register(user);
  });
  thinking += thinkTime();

  group('02 - Login', () => {
    token = login(user.email, user.password);
  });
  if (!token) return;
  thinking += thinkTime();

  group('03 - Adicionar ao carrinho', () => {
    // Reaproveitamento: produto criado pela função setup() + token do login
    const productId = randomItem(data.productIds);
    addItem(token, productId, randomInt(1, 3));
    thinking += thinkTime();
    getCart(token);
  });
  thinking += thinkTime();

  group('04 - Finalizar pedido', () => {
    const orderId = createOrder(token);
    // Reaproveitamento: id do pedido retornado no POST é usado no GET
    if (orderId) getOrder(token, orderId);
  });

  checkoutDuration.add(Date.now() - start - thinking);
}
