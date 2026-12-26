# Como contribuir

Obrigado pelo interesse em ajudar o precifica-delivery! Este projeto nasceu da operação real de um pequeno delivery brasileiro, e contribuições de quem vive isso no dia a dia valem ouro.

## Antes de começar

- Dê uma olhada nas [issues abertas](../../issues). As marcadas como `good first issue` são pequenas e bem descritas — ótimas para a primeira contribuição.
- Se a sua ideia não estiver numa issue, abra uma antes de codar, para alinharmos o escopo.

## Rodando o projeto

Sem dependências: só Node 18+.

```bash
git clone https://github.com/willardsgutemberg/precifica-delivery.git
cd precifica-delivery
npm test
```

## Regras da casa

1. **Funções puras, zero dependências.** Nada de biblioteca externa no código da lib.
2. **Toda função nova vem com teste** em `test/`, com caso numérico reproduzível. Se a função calcula preço, inclua a conferência inversa quando fizer sentido.
3. **JSDoc em português**, com exemplo de uso e as unidades (R$, fração decimal).
4. **Valide as entradas** e lance erros com mensagens claras em português, seguindo o padrão das funções existentes.
5. Um PR = um problema. Diff pequeno revisa rápido.

## Abrindo o PR

- Branch descritiva: `feat/preset-ifood`, `fix/rateio-entrega`, `docs/exemplo-marmita`.
- Título claro, descrição contando o problema, a solução e como testou.
- `npm test` verde antes de abrir.

Dúvidas? Comente na issue que a gente desenrola. 🍔
