# Gabarita

Um planejador de estudos para concursos em forma de cartão-resposta. Você escolhe o concurso e as matérias, e pinta uma bolinha a cada videoaula, PDF ou resumo que terminar.

**[Abrir o Gabarita](https://llarasouzan.github.io/gabarita/)**

![Cartão-resposta de um concurso de exemplo, com seis matérias e bolinhas pintadas de caneta azul](docs/gabarita.png)

## Como funciona

1. **Concurso:** escreva o nome. O cargo e o dia da prova são opcionais; com a data, o cartão conta os dias que faltam.
2. **Matérias:** pinte as que vão cair e escreva as que não estiverem na lista. A lista traz só matérias comuns, então confira no edital.
3. **Etapas:** o cartão começa com videoaula, PDF, resumo, questões e revisão. Dá para mudar os nomes, tirar ou acrescentar, até 8.
4. **Cartão:** toque na bolinha para pintar e toque de novo para apagar. A palavra GABARITA vai sendo pintada junto com o seu progresso.

Para mudar alguma coisa depois, use **Editar cartão**. Se você tirar uma matéria e colocar de volta, as bolinhas dela voltam pintadas.

O progresso fica salvo no navegador e não é enviado a ninguém. Por isso, ele não passa do celular para o computador e some se você limpar os dados do site.

## Como rodar

Você precisa do [Node.js](https://nodejs.org) 20 ou mais novo e de internet, porque Bootstrap, ícones e fontes vêm de CDNs. Não há nada para instalar.

```sh
npm start
```

Abra <http://localhost:4177>. Para rodar os testes, use `npm test`.

## Tecnologias

- **Bootstrap 5.3**: formulário, botões, janela de confirmação e avisos, com tema próprio.
- **JavaScript puro** em módulos ES, sem etapa de build.
- **SVG e CSS**: os rabiscos de caneta.
- **localStorage**: o progresso salvo.

## Estrutura

```
index.html         página e componentes Bootstrap
css/gabarita.css   tema e layout
js/app.js          montagem do cartão e bolinhas
js/plano.js        regras: matérias, etapas, progresso, contagem e leitura do que foi salvo
js/materias.js     lista de matérias comuns
assets/            ícone
test/              testes automáticos
```

Veja os detalhes em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Licença

[MIT](LICENSE)
