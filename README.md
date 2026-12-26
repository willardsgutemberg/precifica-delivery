# precifica-delivery

> **EN summary:** Zero-dependency JavaScript library with pricing formulas for Brazilian food delivery businesses: ingredient cost with yield loss, recipe cost, food cost (CMV), per-channel margin (WhatsApp, iFood, 99Food), break-even price, target-profit price, cross-channel price conversion, and combo discount limits. Pure functions, tested with `node:test`.

Biblioteca JavaScript (ESM, zero dependências) com as fórmulas de precificação que um pequeno delivery brasileiro precisa para parar de precificar no chute.

## O problema

Quem vende hambúrguer, marmita ou pizza por delivery costuma montar o preço assim: custo do ingrediente "de cabeça" + uma margem qualquer. O resultado:

- A **perda no preparo** (a carne que rende 800 g do quilo comprado) não entra na conta, e o custo real some.
- A **comissão do app** (iFood, 99Food, Keeta) e a taxa do cartão comem o preço por dentro, sem aparecer.
- O **motoboy** é rateado errado — às vezes um combo caro "paga" mais que o custo inteiro da entrega.
- O preço do WhatsApp é copiado para o iFood, e cada pedido no app dá menos lucro (ou prejuízo) sem o dono perceber.

Esta biblioteca reúne essas contas em funções puras e testadas, para você usar numa planilha, num site, num bot de WhatsApp ou no seu próprio sistema.

## Instalação

```bash
npm install precifica-delivery
```

Ou copie `src/index.js` para o seu projeto — é um arquivo só, sem dependências. Requer Node 18+ (ou qualquer ambiente com módulos ES).

## Exemplo rápido

```js
import {
  custoPorUnidadeAproveitavel,
  custoDoProduto,
  lucroNoCanal,
  precoNoCanal,
  arredondarPara90,
} from 'precifica-delivery';

// Blend: 1 kg por R$ 40, rende 800 g limpos → R$ 0,05/g
const custoBlend = custoPorUnidadeAproveitavel(40, 1000, 800);

// Burger: 150 g de blend + pão R$ 1,20 + queijo R$ 1,60 + embalagem R$ 1,50
const custo = custoDoProduto(
  [
    { quantidade: 150, custoPorUnidade: custoBlend },
    { quantidade: 1, custoPorUnidade: 1.2 },
    { quantidade: 1, custoPorUnidade: 1.6 },
  ],
  1.5,
); // ≈ R$ 11,80

// No WhatsApp a R$ 34,90: cartão 3,5%, entrega própria R$ 8/pedido, ticket médio R$ 45
const whatsapp = lucroNoCanal({
  preco: 34.9,
  custo,
  taxasPercentuais: 0.035,
  entregaPorPedido: 8,
  ticketMedio: 45,
});
console.log(whatsapp.lucro); // lucro em R$ por burger

// Quanto cobrar no iFood (comissão 12% + pagamento 3,2%) para lucrar o mesmo?
const precoIfood = precoNoCanal({
  custo,
  lucroAlvoReais: whatsapp.lucro,
  taxasPercentuais: 0.12 + 0.032,
  entregaPorPedido: 8,
  ticketMedio: 45,
});
console.log(arredondarPara90(precoIfood)); // preço de cardápio terminado em ,90
```

## API

Convenções: valores em reais (número), percentuais como fração decimal (`0.12` = 12%). Nenhuma função arredonda por dentro.

| Função | O que faz |
| --- | --- |
| `custoPorUnidadeAproveitavel(preco, qtdComprada, qtdAproveitavel)` | Custo por grama/ml/unidade já com a perda do preparo |
| `fatorDeCorrecao(qtdComprada, qtdAproveitavel)` | Fração aproveitável da compra (0,8 = 20% de perda) |
| `custoDePreparo(ingredientes, rendimento)` | Custo por unidade de molho, blend, massa etc. feitos na casa |
| `custoDosIngredientes(ingredientes)` | Soma dos ingredientes de uma receita |
| `custoDoProduto(ingredientes, embalagem)` | Ingredientes + embalagem |
| `cmv(custo, preco)` | CMV como fração do preço |
| `rateioEntrega(entregaPorPedido, precoItem, ticketMedio)` | Parcela da entrega por item, proporcional com teto |
| `lucroNoCanal({ preco, custo, taxasPercentuais, entregaPorPedido, ticketMedio, custoFixoPorPedido })` | Lucro em R$, lucro %, CMV e entrega rateada |
| `precoMinimo({ custo, ... })` | Menor preço sem prejuízo no canal |
| `precoParaLucroAlvo({ custo, lucroAlvoPercentual, ... })` | Preço para atingir o lucro-alvo % |
| `precoPorCmvAlvo(custo, cmvAlvo)` | Preço sugerido por meta de CMV |
| `precoNoCanal({ custo, lucroAlvoReais, ... })` | Preço em outro canal preservando o lucro em R$ |
| `arredondarPara90(preco)` | Sobe para o próximo preço terminado em ,90 |
| `descontoMaximoCombo({ precoSeparado, custoCombo, lucroAlvoPercentual, ... })` | Maior desconto do combo sem quebrar o lucro-alvo |

Cada função tem JSDoc com exemplo e valida as entradas (lança `TypeError`/`RangeError` com mensagem em português quando algo não fecha — por exemplo, taxas + lucro-alvo acima de 100% do preço).

## Testes

```bash
npm test
```

Os testes usam `node:test` e cobrem cada função com casos numéricos reproduzíveis, incluindo a conferência inversa (o preço calculado, ao passar por `lucroNoCanal`, devolve exatamente o lucro-alvo).

## Roadmap

- [ ] Presets de canais brasileiros (iFood básico/entrega, 99Food, Keeta, cardápio digital) com as taxas típicas documentadas
- [ ] Exemplos completos: hamburgueria, marmita e pizzaria precificando o cardápio inteiro
- [ ] Ponto de equilíbrio: pedidos por dia para pagar os custos fixos
- [ ] Versão TypeScript com tipos exportados
- [ ] Publicação no npm

## Como contribuir

Contribuições são bem-vindas — especialmente de quem opera delivery de verdade e sabe onde a conta aperta. Veja o [CONTRIBUTING.md](CONTRIBUTING.md) e as issues abertas; as marcadas como `good first issue` são um bom começo.

## Licença

[MIT](LICENSE) © 2026 Willards Gutemberg Leoncio da Silva
