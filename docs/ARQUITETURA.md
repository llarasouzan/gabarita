# Arquitetura

## O plano

Tudo cabe em um objeto, criado por `newPlan()` em `plano.js`:

| Campo | O que guarda |
| --- | --- |
| `exam`, `role`, `date` | concurso, cargo e dia da prova (`AAAA-MM-DD`) |
| `subjects`, `steps` | listas de `{ id, name }` |
| `done` | marcações no formato `materia/etapa` |
| `ready` | se o cartão já foi montado |

O `id` nasce do nome, sem acentos. Renomear uma etapa muda só o `name`, então as marcações continuam. Tirar uma matéria também não mexe em `done`: se ela voltar com o mesmo nome, recupera as bolinhas. O progresso só conta o que está nas listas.

## Telas

Há duas, na mesma página: a montagem (`#setup`) e o cartão (`#card`). `render()` mostra uma ou outra. A montagem edita o plano direto e salva a cada mudança, então recarregar no meio não perde nada.

Ao pintar uma bolinha, só o `aria-pressed` dela e os totais mudam. A tela não é refeita, o que mantém o foco do teclado e a animação.

## Salvamento

O plano vai como JSON para `localStorage`, na chave `gabarita:plano`. `load()` não confia no que lê: descarta itens inválidos e, se o JSON estiver estragado, começa um plano novo. Se o navegador recusar salvar, aparece um aviso.

Com duas abas abertas, o evento `storage` atualiza a outra aba.

## Progresso

`progress()` soma por matéria, por etapa e no total. A porcentagem arredonda para baixo, então 100% só aparece com tudo pintado. Cada letra de GABARITA vale um oitavo do total.

## Bolinhas

O rabisco é um único `path` SVG com `pathLength="1"`. O CSS anima `stroke-dashoffset` de 1 a 0 para desenhar o traço. Com "reduzir movimento" ligado no sistema, ele aparece de uma vez.

As bolinhas do cartão são botões com `aria-pressed`, e as matérias são caixas de seleção de verdade, então funcionam com teclado e leitor de tela.

## Layout

No computador, o cartão é uma grade com o nome das etapas no topo. Abaixo de 860 px, cada matéria vira um bloco e o nome da etapa aparece sob a bolinha.

## Testes

`npm test` cobre as regras de `plano.js` e a lista de matérias. A interface foi conferida no navegador, em tamanho de computador e de celular.
