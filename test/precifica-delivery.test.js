import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  custoPorUnidadeAproveitavel,
  fatorDeCorrecao,
  custoDePreparo,
  custoDosIngredientes,
  custoDoProduto,
  cmv,
  rateioEntrega,
  lucroNoCanal,
  precoMinimo,
  precoParaLucroAlvo,
  precoPorCmvAlvo,
  precoNoCanal,
  arredondarPara90,
  descontoMaximoCombo,
} from '../src/index.js';

const perto = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

test('custoPorUnidadeAproveitavel considera a perda', () => {
  // 1 kg por R$ 40, rende 800 g → R$ 0,05/g; 150 g custam R$ 7,50
  assert.equal(custoPorUnidadeAproveitavel(40, 1000, 800), 0.05);
  assert.equal(custoPorUnidadeAproveitavel(40, 1000, 800) * 150, 7.5);
  // sem perda informada, custo é preço ÷ quantidade
  assert.equal(custoPorUnidadeAproveitavel(40, 1000), 0.04);
  // 50% de perda dobra o custo por grama
  assert.equal(custoPorUnidadeAproveitavel(100, 1000, 500), 0.2);
  assert.throws(() => custoPorUnidadeAproveitavel(40, 1000, 1200), RangeError);
  assert.throws(() => custoPorUnidadeAproveitavel(40, 0), RangeError);
});

test('fatorDeCorrecao', () => {
  assert.equal(fatorDeCorrecao(1000, 800), 0.8);
  assert.equal(fatorDeCorrecao(1000, 1000), 1);
});

test('custoDePreparo divide a receita pelo rendimento', () => {
  const receita = [
    { quantidade: 2, custoPorUnidade: 10 }, // R$ 20
    { quantidade: 100, custoPorUnidade: 0.05 }, // R$ 5
  ];
  assert.equal(custoDePreparo(receita, 500), 0.05); // 25 ÷ 500 g
  assert.equal(custoDePreparo(receita, 250), 0.1);
});

test('custoDosIngredientes e custoDoProduto', () => {
  const ingredientes = [
    { quantidade: 150, custoPorUnidade: 0.05 }, // blend: 7,50
    { quantidade: 1, custoPorUnidade: 1.2 }, // pão
    { quantidade: 2, custoPorUnidade: 0.8 }, // queijo: 1,60
  ];
  assert.ok(perto(custoDosIngredientes(ingredientes), 10.3));
  assert.ok(perto(custoDoProduto(ingredientes, 1.5), 11.8));
  assert.ok(perto(custoDoProduto(ingredientes), 10.3));
});

test('cmv', () => {
  assert.ok(perto(cmv(9.63, 19.9), 0.4839, 1e-4));
  assert.equal(cmv(30, 100), 0.3);
});

test('rateioEntrega é proporcional com teto no custo da entrega', () => {
  assert.ok(perto(rateioEntrega(8, 15, 30), 4)); // metade do ticket → metade
  assert.equal(rateioEntrega(8, 30, 30), 8); // item = ticket → entrega inteira
  assert.equal(rateioEntrega(8, 60, 30), 8); // item acima do ticket → teto
  assert.equal(rateioEntrega(8, 0, 30), 0);
});

test('lucroNoCanal: WhatsApp com cartão e entrega própria', () => {
  // preço 19,90; custo 9,63; taxas 7,2% (cartão+fixos); entrega 8, ticket 30
  const r = lucroNoCanal({
    preco: 19.9,
    custo: 9.63,
    taxasPercentuais: 0.072,
    entregaPorPedido: 8,
    ticketMedio: 30,
  });
  assert.ok(perto(r.entregaRateada, 5.3067, 1e-4));
  assert.ok(perto(r.lucro, 19.9 - 9.63 - 19.9 * 0.072 - 5.3067, 1e-4));
  assert.ok(perto(r.cmv, 0.4839, 1e-4));
});

test('lucroNoCanal: app entrega, sem rateio de motoboy', () => {
  const r = lucroNoCanal({ preco: 24.9, custo: 9.63, taxasPercentuais: 0.152 });
  assert.equal(r.entregaRateada, 0);
  assert.ok(perto(r.lucro, 24.9 - 9.63 - 24.9 * 0.152));
});

test('precoMinimo e precoParaLucroAlvo fecham a conta', () => {
  const base = { custo: 9.63, taxasPercentuais: 0.072, entregaPorPedido: 8, ticketMedio: 30 };
  const minimo = precoMinimo(base);
  assert.ok(perto(lucroNoCanal({ preco: minimo, ...base }).lucro, 0, 1e-9));

  const alvo = precoParaLucroAlvo({ ...base, lucroAlvoPercentual: 0.1 });
  assert.ok(alvo > minimo);
  assert.ok(perto(lucroNoCanal({ preco: alvo, ...base }).lucroPercentual, 0.1, 1e-9));

  // taxas + lucro-alvo >= 100% não tem solução
  assert.throws(() => precoParaLucroAlvo({ custo: 10, taxasPercentuais: 0.95, lucroAlvoPercentual: 0.1 }), RangeError);
});

test('precoPorCmvAlvo', () => {
  assert.ok(perto(precoPorCmvAlvo(9.63, 0.3), 32.1));
});

test('precoNoCanal preserva o lucro em R$ do WhatsApp no iFood', () => {
  const whatsapp = lucroNoCanal({
    preco: 19.9, custo: 9.63, taxasPercentuais: 0.072, entregaPorPedido: 8, ticketMedio: 30,
  });
  // iFood: comissão 12% + pagamento 3,2% + fixos 3,7% = 18,9%; entrega própria
  const precoIfood = precoNoCanal({
    custo: 9.63,
    lucroAlvoReais: whatsapp.lucro,
    taxasPercentuais: 0.189,
    entregaPorPedido: 8,
    ticketMedio: 30,
  });
  assert.ok(precoIfood > 19.9);
  const conferencia = lucroNoCanal({
    preco: precoIfood, custo: 9.63, taxasPercentuais: 0.189, entregaPorPedido: 8, ticketMedio: 30,
  });
  assert.ok(perto(conferencia.lucro, whatsapp.lucro, 1e-9));
});

test('arredondarPara90 sempre para cima', () => {
  assert.equal(arredondarPara90(28.1), 28.9);
  assert.equal(arredondarPara90(28.9), 28.9);
  assert.equal(arredondarPara90(28.91), 29.9);
  assert.equal(arredondarPara90(28), 28.9);
  assert.equal(arredondarPara90(0.01), 0.9);
  assert.equal(arredondarPara90(32.1), 32.9);
});

test('descontoMaximoCombo', () => {
  const r = descontoMaximoCombo({
    precoSeparado: 39.8,
    custoCombo: 21.26,
    lucroAlvoPercentual: 0.1,
    taxasPercentuais: 0.072,
    entregaPorPedido: 8,
    ticketMedio: 30,
  });
  assert.ok(r.precoMinimoCombo < 39.8);
  assert.ok(perto(r.descontoMaximoReais, 39.8 - r.precoMinimoCombo));
  const conferencia = lucroNoCanal({
    preco: r.precoMinimoCombo, custo: 21.26, taxasPercentuais: 0.072, entregaPorPedido: 8, ticketMedio: 30,
  });
  assert.ok(perto(conferencia.lucroPercentual, 0.1, 1e-9));
});
