/**
 * precifica-delivery — fórmulas de precificação para delivery brasileiro.
 *
 * Biblioteca de funções puras, sem dependências, para pequenos negócios de
 * delivery (hamburguerias, marmitas, pizzarias) calcularem custo, margem e
 * preço por canal (WhatsApp, iFood, 99Food, Keeta) sem planilha confusa.
 *
 * Convenções:
 * - Valores monetários em reais (R$), como números (ex.: 34.9).
 * - Percentuais como frações decimais (ex.: 0.12 = 12%).
 * - Nenhuma função arredonda por dentro; arredonde só na exibição,
 *   ou use {@link arredondarPara90} para preço de cardápio.
 */

function validarNumero(nome, valor, { min = -Infinity, exclusivo = false } = {}) {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    throw new TypeError(`${nome} deve ser um número finito, recebido: ${valor}`);
  }
  if (exclusivo ? valor <= min : valor < min) {
    throw new RangeError(`${nome} deve ser ${exclusivo ? '>' : '>='} ${min}, recebido: ${valor}`);
  }
  return valor;
}

/**
 * Custo por unidade aproveitável de um insumo comprado, já considerando a
 * perda no preparo (limpeza, cocção, descarte) pelo fator de correção.
 *
 * Exemplo: 1 kg de carne por R$ 40 que rende 800 g limpos
 * → custoPorUnidadeAproveitavel(40, 1000, 800) = R$ 0,05/g.
 *
 * @param {number} precoCompra Preço total pago na compra (R$).
 * @param {number} quantidadeComprada Quantidade comprada (g, ml ou un).
 * @param {number} [quantidadeAproveitavel] Quanto sobra após a perda, na
 *   mesma unidade. Se omitido, assume perda zero.
 * @returns {number} Custo por unidade aproveitável (R$/g, R$/ml ou R$/un).
 */
export function custoPorUnidadeAproveitavel(precoCompra, quantidadeComprada, quantidadeAproveitavel = quantidadeComprada) {
  validarNumero('precoCompra', precoCompra, { min: 0 });
  validarNumero('quantidadeComprada', quantidadeComprada, { min: 0, exclusivo: true });
  validarNumero('quantidadeAproveitavel', quantidadeAproveitavel, { min: 0, exclusivo: true });
  if (quantidadeAproveitavel > quantidadeComprada) {
    throw new RangeError('quantidadeAproveitavel não pode ser maior que quantidadeComprada');
  }
  return precoCompra / quantidadeAproveitavel;
}

/**
 * Fator de correção de um insumo: fração aproveitável da compra.
 * 0,8 significa 20% de perda.
 *
 * @param {number} quantidadeComprada Quantidade comprada.
 * @param {number} quantidadeAproveitavel Quanto sobra após a perda.
 * @returns {number} Fator entre 0 (exclusivo) e 1.
 */
export function fatorDeCorrecao(quantidadeComprada, quantidadeAproveitavel) {
  validarNumero('quantidadeComprada', quantidadeComprada, { min: 0, exclusivo: true });
  validarNumero('quantidadeAproveitavel', quantidadeAproveitavel, { min: 0, exclusivo: true });
  if (quantidadeAproveitavel > quantidadeComprada) {
    throw new RangeError('quantidadeAproveitavel não pode ser maior que quantidadeComprada');
  }
  return quantidadeAproveitavel / quantidadeComprada;
}

/**
 * Custo por unidade de um preparo feito na casa (molho, blend, massa):
 * soma do custo dos ingredientes dividida pelo rendimento final.
 *
 * @param {Array<{quantidade: number, custoPorUnidade: number}>} ingredientes
 *   Ingredientes da receita, com quantidade usada e custo por unidade.
 * @param {number} rendimento Quantidade final do preparo (g, ml ou un).
 * @returns {number} Custo por unidade do preparo.
 */
export function custoDePreparo(ingredientes, rendimento) {
  validarNumero('rendimento', rendimento, { min: 0, exclusivo: true });
  return custoDosIngredientes(ingredientes) / rendimento;
}

/**
 * Soma do custo dos ingredientes de uma receita.
 *
 * @param {Array<{quantidade: number, custoPorUnidade: number}>} ingredientes
 * @returns {number} Custo total dos ingredientes (R$).
 */
export function custoDosIngredientes(ingredientes) {
  if (!Array.isArray(ingredientes)) {
    throw new TypeError('ingredientes deve ser um array de { quantidade, custoPorUnidade }');
  }
  return ingredientes.reduce((total, item, i) => {
    validarNumero(`ingredientes[${i}].quantidade`, item?.quantidade, { min: 0 });
    validarNumero(`ingredientes[${i}].custoPorUnidade`, item?.custoPorUnidade, { min: 0 });
    return total + item.quantidade * item.custoPorUnidade;
  }, 0);
}

/**
 * Custo total de um produto: ingredientes + embalagem.
 *
 * @param {Array<{quantidade: number, custoPorUnidade: number}>} ingredientes
 * @param {number} [embalagem=0] Custo da embalagem por unidade (R$).
 * @returns {number} Custo total do produto (R$).
 */
export function custoDoProduto(ingredientes, embalagem = 0) {
  validarNumero('embalagem', embalagem, { min: 0 });
  return custoDosIngredientes(ingredientes) + embalagem;
}

/**
 * CMV (custo da mercadoria vendida) como fração do preço.
 * CMV de 0,30 = o custo consome 30% do preço.
 *
 * @param {number} custo Custo total do produto (R$).
 * @param {number} preco Preço de venda (R$).
 * @returns {number} CMV em fração decimal.
 */
export function cmv(custo, preco) {
  validarNumero('custo', custo, { min: 0 });
  validarNumero('preco', preco, { min: 0, exclusivo: true });
  return custo / preco;
}

/**
 * Rateio do custo de entrega de um pedido para um item, proporcional ao
 * preço do item em relação ao ticket médio, **com teto**: um item nunca
 * carrega mais que o custo inteiro da entrega.
 *
 * (Ratear sem teto faz um combo caro "pagar" mais que o motoboy inteiro —
 * erro comum em calculadoras de precificação.)
 *
 * @param {number} custoEntregaPedido Custo da entrega por pedido (R$).
 * @param {number} precoItem Preço do item (R$).
 * @param {number} ticketMedio Ticket médio do negócio (R$).
 * @returns {number} Parcela da entrega atribuída ao item (R$).
 */
export function rateioEntrega(custoEntregaPedido, precoItem, ticketMedio) {
  validarNumero('custoEntregaPedido', custoEntregaPedido, { min: 0 });
  validarNumero('precoItem', precoItem, { min: 0 });
  validarNumero('ticketMedio', ticketMedio, { min: 0, exclusivo: true });
  return custoEntregaPedido * Math.min(1, precoItem / ticketMedio);
}

/**
 * Lucro (margem) de um item num canal de venda.
 *
 * lucro = preço − custo − preço × (taxas %) − rateio da entrega − custo fixo por pedido rateado
 *
 * @param {object} params
 * @param {number} params.preco Preço de venda no canal (R$).
 * @param {number} params.custo Custo total do produto (R$).
 * @param {number} [params.taxasPercentuais=0] Soma das taxas sobre o preço,
 *   em fração: cartão + comissão do app + imposto + cupom etc.
 * @param {number} [params.entregaPorPedido=0] Custo de entrega por pedido
 *   quando a entrega é do restaurante (R$). Use 0 se o app entrega.
 * @param {number} [params.ticketMedio] Ticket médio para ratear a entrega;
 *   obrigatório se entregaPorPedido > 0.
 * @param {number} [params.custoFixoPorPedido=0] Custo fixo por pedido já
 *   rateado (ex.: campanha do app, taxa de entrega do app) (R$).
 * @returns {{lucro: number, lucroPercentual: number, cmv: number, entregaRateada: number}}
 */
export function lucroNoCanal({ preco, custo, taxasPercentuais = 0, entregaPorPedido = 0, ticketMedio, custoFixoPorPedido = 0 }) {
  validarNumero('preco', preco, { min: 0, exclusivo: true });
  validarNumero('custo', custo, { min: 0 });
  validarNumero('taxasPercentuais', taxasPercentuais, { min: 0 });
  validarNumero('entregaPorPedido', entregaPorPedido, { min: 0 });
  validarNumero('custoFixoPorPedido', custoFixoPorPedido, { min: 0 });
  const entregaRateada = entregaPorPedido > 0 ? rateioEntrega(entregaPorPedido, preco, ticketMedio) : 0;
  const lucro = preco - custo - preco * taxasPercentuais - entregaRateada - custoFixoPorPedido;
  return { lucro, lucroPercentual: lucro / preco, cmv: custo / preco, entregaRateada };
}

/**
 * Resolve o preço a partir de um numerador (custo + lucro desejado + fixos),
 * considerando que o rateio da entrega é proporcional ao preço até o teto
 * do ticket médio e fixo acima dele. Por isso a solução é por partes:
 * primeiro tenta a fórmula proporcional; se o preço passar do ticket,
 * resolve com a entrega como custo fixo por pedido.
 */
function resolverPreco(numerador, { taxasPercentuais = 0, entregaPorPedido = 0, ticketMedio, lucroAlvoPercentual = 0 }) {
  validarNumero('taxasPercentuais', taxasPercentuais, { min: 0 });
  validarNumero('entregaPorPedido', entregaPorPedido, { min: 0 });
  validarNumero('lucroAlvoPercentual', lucroAlvoPercentual, { min: 0 });
  const base = 1 - taxasPercentuais - lucroAlvoPercentual;
  if (base <= 0) {
    throw new RangeError('taxas + lucro-alvo consomem 100% ou mais do preço: nenhum preço fecha a conta');
  }
  if (entregaPorPedido === 0) {
    return numerador / base;
  }
  validarNumero('ticketMedio', ticketMedio, { min: 0, exclusivo: true });
  const denominadorProporcional = base - entregaPorPedido / ticketMedio;
  if (denominadorProporcional > 0) {
    const precoProporcional = numerador / denominadorProporcional;
    if (precoProporcional <= ticketMedio) {
      return precoProporcional;
    }
  }
  // Preço acima do ticket: a entrega vira custo fixo (teto do rateio).
  return (numerador + entregaPorPedido) / base;
}

/**
 * Preço mínimo para não ter prejuízo (lucro zero) num canal.
 *
 * preço = (custo + custo fixo por pedido) ÷ (1 − taxas% − entrega/ticket)
 *
 * @param {object} params
 * @param {number} params.custo Custo total do produto (R$).
 * @param {number} [params.taxasPercentuais=0] Taxas sobre o preço (fração).
 * @param {number} [params.entregaPorPedido=0] Entrega por pedido (R$).
 * @param {number} [params.ticketMedio] Ticket médio (R$), se houver entrega.
 * @param {number} [params.custoFixoPorPedido=0] Custo fixo por pedido (R$).
 * @returns {number} Preço mínimo sem prejuízo (R$).
 */
export function precoMinimo({ custo, custoFixoPorPedido = 0, ...resto }) {
  validarNumero('custo', custo, { min: 0 });
  validarNumero('custoFixoPorPedido', custoFixoPorPedido, { min: 0 });
  return resolverPreco(custo + custoFixoPorPedido, resto);
}

/**
 * Preço para atingir um lucro-alvo percentual num canal.
 *
 * preço = (custo + custo fixo por pedido) ÷ (1 − taxas% − entrega/ticket − lucro-alvo%)
 *
 * @param {object} params
 * @param {number} params.custo Custo total do produto (R$).
 * @param {number} params.lucroAlvoPercentual Lucro desejado (fração do preço).
 * @param {number} [params.taxasPercentuais=0] Taxas sobre o preço (fração).
 * @param {number} [params.entregaPorPedido=0] Entrega por pedido (R$).
 * @param {number} [params.ticketMedio] Ticket médio (R$), se houver entrega.
 * @param {number} [params.custoFixoPorPedido=0] Custo fixo por pedido (R$).
 * @returns {number} Preço para o lucro-alvo (R$).
 */
export function precoParaLucroAlvo({ custo, custoFixoPorPedido = 0, ...resto }) {
  validarNumero('custo', custo, { min: 0 });
  validarNumero('custoFixoPorPedido', custoFixoPorPedido, { min: 0 });
  return resolverPreco(custo + custoFixoPorPedido, resto);
}

/**
 * Preço sugerido por uma meta de CMV: preço = custo ÷ CMV-alvo.
 * Útil como referência, mas confira sempre contra o preço que o mercado
 * da sua região aceita — meta de CMV sozinha pode gerar preço invendável.
 *
 * @param {number} custo Custo total do produto (R$).
 * @param {number} cmvAlvo CMV desejado (fração, ex.: 0,30).
 * @returns {number} Preço sugerido (R$).
 */
export function precoPorCmvAlvo(custo, cmvAlvo) {
  validarNumero('custo', custo, { min: 0 });
  validarNumero('cmvAlvo', cmvAlvo, { min: 0, exclusivo: true });
  return custo / cmvAlvo;
}

/**
 * Preço num canal (ex.: iFood) que preserva o mesmo lucro em R$ obtido
 * em outro canal (ex.: WhatsApp), já considerando as taxas do novo canal.
 *
 * preçoCanal = (custo + lucroAlvoReais + custo fixo) ÷ (1 − taxas% − entrega/ticket)
 *
 * @param {object} params
 * @param {number} params.custo Custo total do produto (R$).
 * @param {number} params.lucroAlvoReais Lucro em R$ que se quer preservar.
 * @param {number} [params.taxasPercentuais=0] Taxas do canal de destino.
 * @param {number} [params.entregaPorPedido=0] Entrega por pedido no destino
 *   (0 quando o app entrega).
 * @param {number} [params.ticketMedio] Ticket médio (R$), se houver entrega.
 * @param {number} [params.custoFixoPorPedido=0] Custo fixo por pedido (R$).
 * @returns {number} Preço no canal de destino (R$).
 */
export function precoNoCanal({ custo, lucroAlvoReais, custoFixoPorPedido = 0, ...resto }) {
  validarNumero('custo', custo, { min: 0 });
  validarNumero('lucroAlvoReais', lucroAlvoReais);
  validarNumero('custoFixoPorPedido', custoFixoPorPedido, { min: 0 });
  return resolverPreco(custo + lucroAlvoReais + custoFixoPorPedido, resto);
}

/**
 * Arredonda um preço **para cima** até o próximo valor terminado em ,90,
 * o padrão de cardápio brasileiro (28,10 → 28,90; 28,90 → 28,90;
 * 28,91 → 29,90).
 *
 * @param {number} preco Preço calculado (R$).
 * @returns {number} Preço de cardápio terminado em ,90.
 */
export function arredondarPara90(preco) {
  validarNumero('preco', preco, { min: 0 });
  const centavos = Math.ceil(preco * 100 - 1e-9);
  const resto = centavos % 100;
  const ajuste = resto <= 90 ? 90 - resto : 190 - resto;
  return (centavos + ajuste) / 100;
}

/**
 * Desconto máximo de um combo sem quebrar o lucro-alvo: diferença entre
 * o preço comprando os itens separados e o menor preço de combo que ainda
 * entrega o lucro-alvo.
 *
 * @param {object} params
 * @param {number} params.precoSeparado Soma dos preços dos itens separados.
 * @param {number} params.custoCombo Custo total do combo (itens + embalagem).
 * @param {number} params.lucroAlvoPercentual Lucro mínimo aceito (fração).
 * @param {number} [params.taxasPercentuais=0] Taxas sobre o preço (fração).
 * @param {number} [params.entregaPorPedido=0] Entrega por pedido (R$).
 * @param {number} [params.ticketMedio] Ticket médio (R$), se houver entrega.
 * @param {number} [params.custoFixoPorPedido=0] Custo fixo por pedido (R$).
 * @returns {{precoMinimoCombo: number, descontoMaximoReais: number, descontoMaximoPercentual: number}}
 */
export function descontoMaximoCombo({ precoSeparado, custoCombo, ...resto }) {
  validarNumero('precoSeparado', precoSeparado, { min: 0, exclusivo: true });
  const precoMinimoCombo = precoParaLucroAlvo({ custo: custoCombo, ...resto });
  const descontoMaximoReais = precoSeparado - precoMinimoCombo;
  return {
    precoMinimoCombo,
    descontoMaximoReais,
    descontoMaximoPercentual: descontoMaximoReais / precoSeparado,
  };
}
