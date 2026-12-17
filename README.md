# virgilio.ia ✦

Assistente pessoal que roda direto no navegador, feito em **HTML, CSS e JavaScript puro** (sem servidor, sem instalação).

Quem responde é **Virgílio, o bardo**: um mascote em pixel art que fica parado, fala, pensa e toca alaúde de verdade (com som). Clique nele para ouvir uma canção.

**Abrir o site:** https://lianmiguel666-stack.github.io/Virgilio.IA/

## O que ele faz

| Área | Exemplos para digitar no chat |
| --- | --- |
| 📋 Tarefas | `adicionar tarefa estudar 45 min urgente`, `terminei estudar`, `minhas tarefas`, `apague a tarefa X` |
| 🗓️ Planejamento | `o que devo fazer primeiro?`, `organize meu dia`, `iniciar foco` |
| ⏰ Lembretes | `me lembre em 10 minutos de beber água`, `me lembre às 18h de ligar pra mãe`, `timer de 5 minutos` |
| 💻 Scripts e programas | `crie um jogo da velha em HTML`, `jogo de adivinhação em python`, `agenda de contatos em php`, `servidor api em javascript`, depois `agora em php` |
| 🎮 GTA 6 | `o que você sabe do GTA 6`, `quando sai o gta 6`, `personagens do gta 6`, `gta 6 vai sair pra pc?` |
| 🎨 Imagens | `gere uma imagem de pôr do sol na praia`, depois `outra` |
| 🧮 Matemática | `quanto é 2^10`, `5! + raiz de 16`, `resolva 2x + 3 = 11`, `x² - 5x + 6 = 0`, `tabuada do 7`, `20% de 250` |
| 📏 Conversões | `5 km em milhas`, `30 °c em fahrenheit`, `2 gb em mb`, `100 km/h em m/s` |
| 📅 Datas | `quantos dias até o natal`, `que dia da semana foi 15/11/1889`, `idade de quem nasceu em 10/05/2008` |
| 🌎 Pesquisa | `o que é fotossíntese`, `quem foi Santos Dumont` (Wikipedia), `clima em São Paulo` (Open-Meteo) |
| 🧠 Memória | `meu nome é ...`, `moro em ...`, `eu gosto de pizza`, `tenho 15 anos`, `minha cor favorita é azul`, `tenho um cachorro`, `o que você sabe sobre mim`, `esqueça que eu gosto de pizza` |
| 💬 Conversa | `tudo bem?` → `bem e você?`, `estou triste`, `e você?`, `por quê?`, `kkkk`, `outra`, `repete`, `o que eu disse antes?`, `do que falamos da última vez?` |
| 😏 Xingou? | Xingue o Virgílio e leve uma resposta bruta. Quanto mais xinga, pior fica. `desculpa` faz as pazes. |
| ✍️ Textos | `resuma: (texto)`, `conte as palavras: (texto)`, `maiúsculas: (texto)` |
| 🎲 Diversão | `conte uma piada`, `frase motivacional`, `curiosidade`, `jogue 2 dados`, `cara ou coroa`, `sorteie entre A, B e C`, `gere uma senha` |
| 🧩 Extensões | `toque uma música`, `conte uma história sobre dragões`, `faça um poema sobre o mar`, `nota: ...`, `traduza para inglês: bom dia`, `100 dólares em reais` |
| ⚙️ Ajustes | `modo escuro`, `ative a voz`, botão 🎤 para falar com ele |

Também tem: painel de tarefas com filtros e exportação, modo foco (Pomodoro), calculadora segura (sem `eval`), conversor de unidades, gerador de código e gerador de imagens no "Laboratório".

## Memória e conversa (v5)

Quando você entra pela primeira vez, o Virgílio pergunta **"Como posso te chamar?"** e usa esse nome no site todo (saudação, cabeçalho, campo do chat, título da aba e respostas). Nenhum nome vem de fábrica. Pergunte "quem te criou?" e ele responde que foi o **Lian Evangelista**. Ele guarda para sempre (até você dizer "meu nome é ..." de novo).

O visual também ficou mais limpo: o chat fica em destaque no topo, ao lado das tarefas, com menos caixas e rótulos na tela.

O Virgílio aprende sozinho enquanto você conversa, sem precisar de "lembre que":

- **Perfil:** gostos, o que você não gosta, idade, profissão, estudo, de onde você é, bichos, favoritos ("meu time é o Flamengo") e qualquer "meu/minha X é Y". Pergunte depois: `qual meu time?`, `do que eu gosto?`, `quantos anos eu tenho?`.
- **Entre sessões:** a conversa fica salva no navegador. Quando você volta e diz `oi`, ele lembra do que vocês falaram, pergunta se você melhorou (se estava triste) e lembra quantas vezes você xingou ele.
- **Diálogo com várias mensagens:** ele faz perguntas de volta e entende a resposta ("tenho um cachorro" → "Qual o nome?" → "Rex"), responde `e você?` de acordo com o assunto, `por quê?` sobre a última resposta, `outra` depois de piada, `repete` e `o que eu disse antes?`.
- **Humor:** `estou triste`, `to cansado`, `estou ansioso`, `to entediado` recebem respostas diferentes.
- **Xingamentos:** respostas brutas e debochadas que vão escalando (sem palavrões pesados, preconceito ou ameaça). Pedir desculpa ou elogiar zera a contagem.

Tudo fica em `localStorage` (chaves `virgilio.profile` e `virgilio.dialog`). `esqueça tudo` apaga.

## Gerador de código

Linguagens: **HTML, CSS, JavaScript, Python e PHP**, com cores no código, explicação de como funciona e o comando para rodar.

| Tipo | Modelos |
| --- | --- |
| Páginas (HTML/CSS/JS, e PHP de verdade) | estrutura base, contador, relógio, formulário, lista de tarefas, calculadora, cronômetro, jogo da velha, quiz, landing page, modo escuro, consumo de API |
| Programas (Node, Python, PHP) | jogo de adivinhação, gerador de senhas, conversor de temperatura, média de notas, agenda de contatos (salva em JSON), API REST de tarefas (servidor) |

Os programas foram testados rodando de verdade em Node 22, Python 3 e PHP 8.

## Extensões

No botão 🧩 do topo você liga e desliga:

| Extensão | O que faz |
| --- | --- |
| 🎵 Músicas do bardo | 4 melodias tocadas no alaúde (Web Audio) |
| 📜 Histórias e poemas | Histórias e versos rimados inventados na hora |
| 🗒️ Notas rápidas | Bloco de notas ao lado das tarefas |
| 🌐 Tradutor | Traduz para 11 idiomas (MyMemory) |
| 💱 Cotação de moedas | Dólar, euro, libra, bitcoin e outras (open.er-api.com) |
| 💧 Lembrete de água | Aviso a cada hora com a página aberta |
| 🌤️ Clima no topo | Temperatura da sua cidade no cabeçalho |

Para criar uma extensão, copie um item da lista `EXTENSIONS` em `js/extensions.js`.

## Como usar no computador

1. Baixe o projeto (botão verde **Code → Download ZIP**) e descompacte.
2. Abra o arquivo `index.html` no navegador. Pronto.

Tudo (tarefas, conversa, lembretes, memória) fica salvo no navegador, no `localStorage`. Só a Wikipedia, o clima, o tradutor e as moedas usam a internet.

**Imagem de carregamento própria:** coloque um arquivo `carregamento.png` dentro da pasta `assets/`.

## Estrutura

```
index.html            página principal
css/style.css         visual (claro e escuro)
js/core.js            utilidades compartilhadas (objeto global V)
js/mascot.js          o bardo Virgílio em pixel art, animações e melodias
js/math.js            calculadora, equações, conversões e datas
js/templates-extra.js modelos extras de código
js/templates-programs.js programas em JS/Python/PHP e páginas PHP
js/codegen.js         gerador de código (HTML, CSS, JS, Python, PHP)
js/highlight.js       cores no código
js/games.js           conhecimento sobre GTA 6
js/image.js           gerador de imagens em canvas
js/knowledge.js       piadas, curiosidades, Wikipedia, clima, textos, sorteios
js/brain.js           o "cérebro" do chat: lista de habilidades
js/extensions.js      extensões que ligam e desligam
js/dialogue.js        memória do perfil, diálogo, humor e respostas a xingamentos
js/app.js             interface: tarefas, lembretes, voz, chat
assets/icon.svg       ícone
```

## Ensinar algo novo ao virgilio.ia

Abra `js/brain.js` e adicione um item na lista `SKILLS`:

```js
{
  name: 'bom-dia-especial',
  test: (n) => /cafe da manha/.test(n),          // n = mensagem em minúsculas, sem acentos
  run: (n, text) => p('Que tal pão com ovo? 🍳')  // devolve o HTML da resposta
}
```

A primeira habilidade cujo `test` der verdadeiro responde. Coloque as mais específicas antes das mais genéricas.
