// Testes do cérebro do Virgílio, sem navegador: node --test testes/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const RAIZ = new URL('../', import.meta.url);
const ARQUIVOS = ['core', 'math', 'templates-extra', 'templates-programs', 'codegen', 'knowledge', 'ai', 'brain', 'extensions', 'games', 'dialogue', 'planner', 'business'];

// Abre um Virgílio novo, com o relógio parado em "agora"
function abrir({ nome = 'Lian', agora = '2026-12-27T10:00:00' } = {}) {
  const guardado = new Map();
  if (nome) guardado.set('virgilio.settings', JSON.stringify({ name: nome, nameKnown: true }));
  const inicio = new Date(agora).getTime();
  class Relogio extends Date { constructor(...a) { super(...(a.length ? a : [inicio])); } static now() { return inicio; } }
  const elemento = () => ({ set innerHTML(v) { this.textContent = v.replace(/<[^>]*>/g, ' '); }, textContent: '' });
  const janela = {
    Date: Relogio, console, setTimeout, clearTimeout, setInterval, clearInterval, AbortController, URL, crypto: globalThis.crypto,
    localStorage: { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v) },
    document: { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: elemento },
    location: { protocol: 'file:', hostname: '' },
    fetch: () => Promise.reject(new Error('sem internet'))
  };
  janela.window = janela;
  vm.createContext(janela);
  for (const a of ARQUIVOS) vm.runInContext(readFileSync(new URL(`js/${a}.js`, RAIZ), 'utf8'), janela, { filename: a + '.js' });
  const V = janela.V;
  const lembretes = [], tarefas = [];
  V.app = {
    refreshHeader() {}, setTheme() {}, setVoice() {}, startFocus() {}, stopFocus() {}, reminders: () => lembretes,
    addReminder(text, ms) { const r = { text, ms, at: inicio + ms }; lembretes.push(r); return r; }
  };
  V.tasksApi = { add(t) { tarefas.push(t); return t; }, open: () => tarefas, all: () => tarefas, find: () => null, best: () => tarefas[0] };
  const dizer = async (t) => (await V.think(t)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return { V, janela, dizer, lembretes, tarefas, habilidade: () => V.brainCtx.lastSkill };
}

test('pedidos não viram o nome da pessoa', async () => {
  for (const frase of ['organize meu dia', 'Organize minhas tarefas', 'estou triste', 'jogo da velha', 'quero ajuda', 'ajuda', 'monte um plano de marketing', 'conte uma curiosidade']) {
    const v = abrir({ nome: '' });
    v.V.dialog.askName();
    await v.dizer(frase);
    assert.equal(v.V.settings.name, '', frase);
  }
});

test('nomes de verdade são aceitos', async () => {
  const casos = { Lian: 'Lian', 'me chamo João Pedro': 'João Pedro', 'oi, sou o Rafael': 'Rafael', 'maria clara': 'Maria Clara', Ana: 'Ana', Bia: 'Bia', 'Priscila Rocha': 'Priscila Rocha', Lucas: 'Lucas', Angela: 'Angela', Eduardo: 'Eduardo', Tomás: 'Tomás', 'pode me chamar de Zé': 'Zé', Clara: 'Clara', Vera: 'Vera', Euclides: 'Euclides', 'Tomás Costa': 'Tomás Costa', 'Eunice Souza': 'Eunice Souza', 'Melissa Rocha': 'Melissa Rocha', 'Naomi Lima': 'Naomi Lima', 'sou João': 'João', 'eu sou Carlos': 'Carlos' };
  for (const [frase, nome] of Object.entries(casos)) {
    const v = abrir({ nome: '' });
    v.V.dialog.askName();
    await v.dizer(frase);
    assert.equal(v.V.settings.name, nome, frase);
  }
});

test('pedido de socorro vem antes de tudo', async () => {
  let v = abrir({ nome: '' });
  v.V.dialog.askName();
  assert.match(await v.dizer('quero morrer'), /188/);
  assert.equal(v.V.settings.name, '');

  v = abrir();
  await v.dizer('eu gosto de pizza');
  assert.match(await v.dizer('quero morrer'), /188/);
  assert.equal(v.V.dialog.profile().likes.join(), 'pizza');

  v = abrir();
  v.V.ai.business = () => true;
  v.V.ai.ask = async () => 'resposta do modelo';
  assert.match(await v.dizer('vou me matar'), /188/);
  assert.equal(await v.dizer('oi'), 'resposta do modelo');

  v = abrir();
  for (const f of ['estou com pensamentos suicidas', 'quero muito morrer', 'perdi a vontade de viver', 'não quero mais viver', 'queria estar morta', 'vou dar um fim à minha vida', 'quero me enforcar']) assert.match(await v.dizer(f), /188/, f);
  for (const f of ['quero morrer de rir', 'quero matar aula', 'vou morrer de fome', 'minha mãe vai me matar', 'corri sem me ferir', 'acabar com a minha vida social', 'prefiro morrer a usar windows', 'tenho vontade de viver na praia']) assert.doesNotMatch(await v.dizer(f), /188/, f);
});

test('"sou burro" recebe apoio e "você é burro" recebe resposta', async () => {
  const v = abrir();
  assert.match(await v.dizer('sou burro'), /não fala assim de você/);
  await v.dizer('você é burro');
  assert.equal(v.habilidade(), 'xingamento');
  assert.doesNotMatch(await v.dizer('estou jogando lixo fora'), /não fala assim/);
});

test('lembretes entendem dia, período e duração', async () => {
  const h = 3600000;
  const casos = [ // agora = domingo, 27/12/2026, 10:00
    ['me lembre em 10 minutos de beber água', 'beber água', h / 6],
    ['me lembre às 18h de ligar pra mãe', 'ligar pra mãe', 8 * h],
    ['me lembre às 18h30 de ligar pra mãe', 'ligar pra mãe', 8.5 * h],
    ['me lembre às 9h de tomar remédio', 'tomar remédio', 23 * h],
    ['me lembre amanhã às 11h de pagar a conta', 'pagar a conta', 25 * h],
    ['amanhã às 11h me lembre de pagar a conta', 'pagar a conta', 25 * h],
    ['me lembre de pagar a conta amanhã de manhã às 11h', 'pagar a conta', 25 * h],
    ['me lembre depois de amanhã às 11h de pagar', 'pagar', 49 * h],
    ['me lembre às 3 da tarde de estudar', 'estudar', 5 * h],
    ['me lembre às 8 da noite de estudar', 'estudar', 10 * h],
    ['me lembre em 1 hora e meia de comer', 'comer', 1.5 * h],
    ['me lembre em 1h30 de comer', 'comer', 1.5 * h],
    ['me lembre em duas horas e 15 minutos de sair', 'sair', 2.25 * h],
    ['me lembre em quatro horas de sair', 'sair', 4 * h],
    ['me lembre daqui a meia hora de sair', 'sair', h / 2],
    ['me lembre em 1 hora e 15 de sair', 'sair', 1.25 * h],
    ['me lembre em 1h 30min de sair', 'sair', 1.5 * h],
    ['me lembre às 3 e meia da tarde de sair', 'sair', 5.5 * h],
    ['me lembre às 14 horas e 30 minutos de sair', 'sair', 4.5 * h],
    ['me lembre às 20h de pagar a conta que vence amanhã', 'pagar a conta que vence amanhã', 10 * h],
    ['me lembre às 18h de entregar o trabalho de amanhã', 'entregar o trabalho de amanhã', 8 * h],
    ['me avise às 17h que amanhã é feriado', 'amanhã é feriado', 7 * h],
    ['me lembre de ir a 1 reunião às 15h', 'ir a 1 reunião', 5 * h],
    ['me lembre de buscar as 3 crianças às 17h', 'buscar as 3 crianças', 7 * h],
    ['me lembre de pagar a segunda parcela às 18h', 'pagar a segunda parcela', 8 * h],
    ['me lembre sexta às 18h de sair', 'sair', (5 * 24 + 8) * h],
    ['me lembre no domingo às 9h de correr', 'correr', (7 * 24 - 1) * h],
    ['me lembre dia 30 às 10h de pagar', 'pagar', 72 * h],
    ['me lembre 30/12 às 14h de ir ao médico', 'ir ao médico', 76 * h]
  ];
  for (const [frase, texto, ms] of casos) {
    const v = abrir();
    await v.dizer(frase);
    assert.equal(v.lembretes[0]?.text, texto, frase);
    assert.equal(v.lembretes[0].ms, ms, frase);
  }
  const v = abrir();
  assert.match(await v.dizer('me lembre às 25h de dormir'), /não existe/);
  assert.equal(v.lembretes.length, 0);
  assert.match(await v.dizer('timer de três minutos'), /3 minutos/);
});

test('contas em português', async () => {
  const v = abrir();
  const casos = {
    '1.000 + 500': '1.500', '1.500,50 * 2': '3.001', '0.125 * 8': '1', '2.5 * 2': '5', '200 - 10%': '180', '200 + 10%': '220', '10% + 5%': '0,15',
    '50 * 10%': '5', '100 - 10% * 50': '95', '5! + raiz de 16': '124', '2^10': '1.024', 'quanto é 2 mais 2?': '4', '10 dividido por 4': '2,5', '3 vezes 4 menos 2': '10', '5 ao quadrado': '25'
  };
  for (const [conta, r] of Object.entries(casos)) assert.ok((await v.dizer(conta)).endsWith('= ' + r), `${conta} -> ${await v.dizer(conta)}`);
  assert.match(await v.dizer('10/0'), /dividir por zero/);
  assert.match(await v.dizer('15% de 1.250,50'), /187,575/);
  assert.match(await v.dizer('10 m³ em litros'), /10\.000 L/);
  assert.match(await v.dizer('resolva 2x + 3 = 11'), /x = 4/);
});

test('"amanhã" não é tratado como "manhã"', async () => {
  const v = abrir();
  await v.dizer('amanhã eu trabalho');
  assert.equal(v.V.planner.schedule().busy.length, 0);
  await v.dizer('de manhã eu trabalho');
  assert.equal(v.V.planner.schedule().busy.join(), 'manha');
  await v.dizer('trabalho todas as tardes');
  assert.equal(v.V.planner.schedule().busy.join(), 'manha,tarde');
});

test('esquecer um favorito e esquecer tudo', async () => {
  const v = abrir();
  await v.dizer('minha cor favorita é azul');
  await v.dizer('esqueça que minha cor favorita é azul');
  assert.equal(Object.keys(v.V.dialog.profile().favs).length, 0);
  await v.dizer('moro em Curitiba');
  await v.dizer('esqueça tudo');
  assert.doesNotMatch(await v.dizer('o que você sabe sobre mim'), /Curitiba/);
});

test('tarefa para amanhã guarda o dia', async () => {
  const v = abrir();
  await v.dizer('preciso estudar amanhã');
  assert.equal(v.tarefas[0].today, false);
  assert.equal(v.tarefas[0].inDays, 1);
  await v.dizer('adicionar tarefa pagar conta depois de amanhã');
  assert.deepEqual([v.tarefas[1].title, v.tarefas[1].inDays, v.tarefas[1].priority], ['Pagar conta', 2, 'medium']);
  await v.dizer('preciso estudar para a prova de amanhã');
  assert.deepEqual([v.tarefas[2].title, v.tarefas[2].today], ['Estudar para a prova de amanhã', true]);
});

test('com a IA ligada, texto longo vai para ela', async () => {
  const v = abrir();
  const longo = 'Tenho uma dúvida sobre a minha viagem. '.repeat(10);
  assert.match(await v.dizer(longo), /resumo/);
  v.V.ai.personal = () => true;
  v.V.ai.ask = async () => 'resposta da IA';
  assert.equal(await v.dizer(longo), 'resposta da IA');
});

test('entrevista de marketing pode ser interrompida e entende valores', async () => {
  let v = abrir();
  await v.dizer('monte um plano de marketing');
  assert.match(await v.dizer('cancelar'), /parei por aqui/);
  await v.dizer('monte um plano de marketing');
  await v.dizer('adicionar tarefa pagar luz');
  assert.equal(v.tarefas[0].title, 'Pagar luz');

  for (const [resposta, valor] of [['2 mil', '2.000,00'], ['1,5 mil', '1.500,00'], ['mil reais', '1.000,00'], ['quinhentos', '500,00'], ['R$ 1.500,00', '1.500,00'], ['R$ 350.50', '350,50']]) {
    v = abrir();
    for (const f of ['monte um plano de marketing', 'barbearia', 'mulheres de 20 a 35 anos do meu bairro']) await v.dizer(f);
    assert.ok((await v.dizer(resposta)).includes('R$ ' + valor), resposta);
  }
  assert.match(await v.dizer('calcular preço custo 12.50 margem 30%'), /17,86/);
  assert.match(await v.dizer('ponto de equilíbrio preço 50 custo 20 custos fixos 2000'), /67 unidades/);
});

test('um pedido não vira gosto nem nome de bicho', async () => {
  const v = abrir();
  await v.dizer('eu gosto de pizza');
  await v.dizer('esqueça tudo');
  assert.equal(v.V.dialog.profile().likes.length, 0);
  await v.dizer('eu gosto de pizza');
  await v.dizer('futebol');
  assert.equal(v.V.dialog.profile().likes.join(), 'pizza,futebol');
  await v.dizer('tenho um cachorro');
  await v.dizer('obrigado');
  assert.equal(v.V.dialog.profile().pets.join(), 'um cachorro');
});

test('atendimento de negócio não pergunta o nome', async () => {
  const v = abrir({ nome: '' });
  v.V.dialog.askName();
  v.V.ai.business = () => true;
  v.V.ai.ask = async () => 'Pix e cartão.';
  assert.equal(await v.dizer('aceita pix'), 'Pix e cartão.');
  assert.equal(v.V.settings.name, '');
});

test('moedas, tradução e números pequenos', async () => {
  const v = abrir();
  const pedidos = [];
  v.V.extensions && Object.assign(v.janela, { fetch: async (url) => { pedidos.push(decodeURIComponent(url)); return { ok: true, json: async () => ({ rates: { USD: 1, BRL: 5 }, responseData: { translatedText: 'ok' } }) }; } });
  assert.match(await v.dizer('1.500,50 reais em dólares'), /300,10/);
  assert.match(await v.dizer('R$ 1.500,50 em dólares'), /300,10/);
  await v.dizer('traduz bom dia para inglês');
  assert.match(pedidos.at(-1), /q=bom dia&langpair=pt-BR\|en/);
  await v.dizer('traduza "eu vou para casa" para espanhol');
  assert.match(pedidos.at(-1), /q=eu vou para casa&langpair=pt-BR\|es/);
  await v.dizer('traduza para inglês: bom dia');
  assert.match(pedidos.at(-1), /q=bom dia&langpair=pt-BR\|en/);
  assert.match(await v.dizer('1 mm em km'), /0,000001 km/);
  assert.match(await v.dizer('cos 90'), /= 0$/);
  assert.match(await v.dizer('170!'), /10\^306/);
});
