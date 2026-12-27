# virgilio.ia ✦

Assistente pessoal que roda direto no navegador, feito em **HTML, CSS e JavaScript puro**. Com o servidor opcional em **Python (FastAPI)**, ele ganha IA de verdade e atende por um negócio usando os documentos dele.

Quem responde é **Virgílio, o bardo**: um mascote em pixel art que fica parado, fala, pensa e toca alaúde de verdade (com som). Clique nele para ouvir uma canção.

**Abrir o site:** https://lianmiguel666-stack.github.io/Virgilio.IA/

## O que ele faz

| Área | Exemplos para digitar no chat |
| --- | --- |
| 📋 Tarefas | `adicionar tarefa estudar 45 min urgente`, `terminei estudar`, `minhas tarefas`, `apague a tarefa X` |
| 🗓️ Planejamento | `o que devo fazer primeiro?`, `organize meu dia`, `iniciar foco` |
| ⏰ Lembretes | `me lembre em 10 minutos de beber água`, `me lembre amanhã às 9h de pagar a conta`, `me lembre sexta às 3 da tarde de ligar pra mãe`, `timer de 5 minutos` |
| 💻 Scripts e programas | `crie um jogo da velha em HTML`, `jogo de adivinhação em python`, `agenda de contatos em php`, `servidor api em javascript`, depois `agora em php` |
| 🎮 GTA 6 | `o que você sabe do GTA 6`, `quando sai o gta 6`, `personagens do gta 6`, `gta 6 vai sair pra pc?` |
| 🎨 Imagens | `gere uma imagem de pôr do sol na praia`, depois `outra` |
| 🧮 Matemática | `quanto é 2^10`, `5! + raiz de 16`, `resolva 2x + 3 = 11`, `x² - 5x + 6 = 0`, `2 mais 2`, `200 - 10%`, `tabuada do 7`, `20% de 250` |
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

Também tem: painel de tarefas com filtros e exportação, modo foco (Pomodoro), calculadora segura (sem `eval`), conversor de unidades, gerador de código e gerador de imagens, tudo no **Menu**.

## IA e modelos de negócio (v6)

```
site ou widget  →  servidor (FastAPI)  →  busca nos documentos do modelo  →  IA generativa
                                       ↘  sem chave ou sem internet: mostra o trecho encontrado
```

| Modelo | Para quem |
| --- | --- |
| `santa-co` | Santa & Co, gerado a partir do catálogo real do site |
| `estudio-tattoo`, `loja`, `suporte-ti` | exemplos: troque o que está marcado com `TROCAR` |

**Rodar:**

```bash
pip install -r servidor/requirements.txt
cp servidor/.env.example servidor/.env      # a chave é opcional
python -m uvicorn servidor.app.main:app --env-file servidor/.env
```

Ou `docker compose up --build`. Depois abra:

- <http://localhost:8000>: o Virgílio completo. Escolha o modelo em **Menu → Extensões e servidor de IA**.
- <http://localhost:8000/widget/>: teste do botão de atendimento.

**Colocar no site de um cliente:**

```html
<script src="https://SEU-SERVIDOR/widget/virgilio-widget.js" data-modelo="santa-co" data-cor="#4f5b3a" defer></script>
```

Adicione o endereço do site em `VIRGILIO_ORIGENS`.

**Criar um modelo:** copie um arquivo de `servidor/modelos/`. Cada título `##` vira um trecho que o Virgílio consulta.

**Atualizar a Santa & Co:** `node servidor/ferramentas/importar_santa.mjs ../Santa-e-co-` e reinicie o servidor.

**Cuidados já incluídos:** a chave fica só no servidor; há limite de mensagens por minuto e de respostas com IA por dia (depois dele, os documentos continuam respondendo); outros sites não conseguem usar o servidor pelo navegador; a IA é instruída a não inventar preço nem prazo. O limite é contado na memória de um processo. Atrás de um proxy, defina `FORWARDED_ALLOW_IPS` (veja `.env.example`), senão todos os visitantes dividem o mesmo limite.

**Testes:** `pip install -r servidor/requirements-dev.txt` e `python -m pytest servidor` para o servidor; `node --test testes/*.test.mjs` para o chat.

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

## Planejar o dia por períodos (v5.4)

Para quem tem tempo mas não sabe gerir. Diga **"organize meu dia"** (ou toque em **🗓️ Planejar o dia**) e o Virgílio divide suas tarefas entre 🌅 manhã, ☀️ tarde e 🌙 noite, com horário de cada uma, pausas, quanto tempo livre sobra e uma sugestão do que fazer com ele. No fim, ele oferece lembretes para o começo de cada período.

- Período na tarefa: `preciso estudar 1 hora de manhã`, `tenho que lavar a roupa à noite`, ou o campo "Quando fazer?" no formulário.
- Seus horários: `tenho tempo de manhã e à noite`, `à tarde eu trabalho`, `estou livre das 14h às 18h`, `acordo às 7`, `durmo às 23h`, `quanto tempo livre eu tenho?`, `resetar horários`.
- Ajustes: `mova academia para a noite`, `organize meu dia de amanhã`, `passa pra amanhã`.

## Mentor de empreendedores (v5.4)

- **Plano de marketing:** `monte um plano de marketing` → 3 perguntas (negócio, cliente, verba) → posicionamento, persona, funil, canais, calendário da semana, ofertas, divisão do orçamento, métricas e plano de 30 dias. Dá para copiar ou baixar em `.md`.
- **Trilha do Empreendedor:** 10 aulas com exercício (`trilha do empreendedor`, `aula 1`, `próxima aula`).
- **Ferramentas:** `calcular preço custo 15 margem 40% taxa 5%`, `ponto de equilíbrio custos fixos 2000 preço 50 custo 20`, `análise FOFA para minha barbearia`, `pitch para minha loja`, `nomes para minha empresa de doces`, `bio para instagram da minha loja`, `ideias de post para minha hamburgueria`, `slogan para ...`, `como conseguir os primeiros clientes`, `o que é funil / persona / MEI / ticket médio`.

## Gerador de código

Linguagens: **HTML, CSS, JavaScript, Python e PHP**, com cores no código, explicação de como funciona e o comando para rodar.

| Tipo | Modelos |
| --- | --- |
| Páginas (HTML/CSS/JS, e PHP de verdade) | estrutura base, contador, relógio, formulário, lista de tarefas, calculadora, cronômetro, jogo da velha, quiz, landing page, modo escuro, consumo de API |
| Programas (Node, Python, PHP) | jogo de adivinhação, gerador de senhas, conversor de temperatura, média de notas, agenda de contatos (salva em JSON), API REST de tarefas (servidor) |

Os programas foram testados rodando de verdade em Node 22, Python 3 e PHP 8.

## Extensões

Em **Menu → Extensões** você liga e desliga:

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
js/planner.js         planejamento do dia por períodos e horários livres
js/business.js        mentor de empreendedores: marketing, aulas e calculadoras
js/app.js             interface: tarefas, lembretes, voz, chat
js/ai.js              ligação com o servidor de IA
servidor/             API em FastAPI, modelos de negócio e testes
widget/               botão de atendimento para outros sites
testes/               testes do chat (Node, sem navegador)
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

## Créditos

Criado por **Lian Evangelista**, com a ajuda do [Claude](https://claude.com), a IA da Anthropic, na verificação de bugs e nos testes.
