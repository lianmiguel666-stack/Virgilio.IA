/* =========================================================
   virgilio.ia — diálogo e memória (v5)
   - Perfil do usuário que o Virgílio aprende sozinho
     ("eu gosto de pizza", "tenho 15 anos", "meu time é o Flamengo")
   - Histórico da conversa salvo entre sessões
   - Conversa com várias mensagens: "e você?", "por quê?", "sim",
     "outra", "repete", "o que eu disse antes?", perguntas de volta
   - Respostas brutas para quem xinga o bardo
   Carregar depois de brain.js, extensions.js e games.js.
   ========================================================= */
(() => {
  'use strict';
  const { normalize, escapeHtml, p, list, pick, capitalize, settings, store } = V;

  const KEYS = { profile: 'virgilio.profile', dialog: 'virgilio.dialog' };
  const SESSION_GAP = 30 * 60 * 1000; // 30 min sem falar = nova sessão
  const MAX_TURNS = 60;

  /* ---------- Dados persistentes ---------- */
  const emptyProfile = () => ({ likes: [], dislikes: [], pets: [], favs: {}, info: {}, age: null, job: null, work: null, study: null, origin: null, mood: null });
  let profile = Object.assign(emptyProfile(), store.get(KEYS.profile, {}));
  const saveProfile = () => store.set(KEYS.profile, profile);

  let dialog = Object.assign({ turns: [], lastSeen: 0, sessions: 0, insultsTotal: 0, insultsLastSession: 0 }, store.get(KEYS.dialog, {}));
  const saveDialog = () => store.set(KEYS.dialog, dialog);

  // Estado só desta sessão
  const newSession = Date.now() - (dialog.lastSeen || 0) > SESSION_GAP;
  const prevTurns = dialog.turns.slice(); // o que foi dito em sessões anteriores
  if (newSession) { dialog.sessions++; dialog.insultsLastSession = dialog.insultsSession || 0; dialog.insultsSession = 0; }
  const D = { expect: null, topic: null, lastReply: null, lastSkill: null, streak: 0, firstReply: true, sessionStart: Date.now() };

  /* ---------- Helpers ---------- */
  const clean = (n) => n.replace(/[!?.,;:…]+/g, ' ').replace(/\s+/g, ' ').trim();
  const words = (n) => clean(n).split(' ').filter(Boolean).length;
  const name = () => escapeHtml(settings.name || 'amigo');
  // pega o trecho original (com acentos) do texto usando posições do texto normalizado
  const orig = (n, text, value) => {
    const i = n.indexOf(value);
    if (i >= 0 && n.length === text.length) return text.slice(i, i + value.length);
    return value;
  };
  const tidy = (s) => s.replace(/[?.!]+$/, '').replace(/^(o|a|os|as)\s+/i, '').trim();
  const addUnique = (arr, v) => { const k = normalize(v); if (!arr.some((x) => normalize(x) === k)) arr.push(v); };
  const joinPt = (arr) => arr.length <= 1 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1];
  const plain = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent.trim(); };
  const FEM = /^(cor|comida|banda|musica|serie|bebida|cantora|artista|fruta|materia|personagem|sobremesa)$/;
  const favLabel = (k) => FEM.test(k) ? `sua ${escapeHtml(k)} favorita` : `seu ${escapeHtml(k)} favorito`;
  const COMMAND = /^(crie|cria|criar|gere|gera|faca|faz|adicion|lembre|me lembre|quanto|quantos|qual|quais|o que|quem|como|onde|quando|por que|resolva|toque|conte|abra|mostre|traduz|ajuda|modo|ative|desativ|timer|clima|minhas|meus)\b/;

  /* =========================================================
     1) Respostas brutas para xingamentos
     ========================================================= */
  const INSULT_GROUPS = [
    { id: 'burro', re: /\b(burr[oa]s?|jumento|anta|toupeira|jegue|asno)\b/ },
    { id: 'idiota', re: /\b(idiota|imbecil|estupid[oa]|tapad[oa]|lerd[oa]|retardad[oa]|mongol|debil mental|cretin[oa]|ignorante)\b/ },
    { id: 'lixo', re: /\b(lixo|porcaria|merda|bosta|droga de ia|ia de merda|horrivel|pessim[oa]|uma bosta|ruim pra caramba)\b/ },
    { id: 'inutil', re: /\b(inutil|nao serve (pra|para) nada|nao sabe (de )?nada|nao presta|nao faz nada direito)\b/ },
    { id: 'mandar', re: /\b(vai (se |te )?(fuder|foder|fude|ferrar|lascar|catar coquinho|pro inferno|pra puta|a merda|tomar no)|vtnc|vsf|tnc|vai tomar|cala (a |essa )?boca|cale (a )?boca|cala-se|fica quieto|some daqui)\b/ },
    { id: 'geral', re: /\b(otari[oa]|babaca|trouxa|palhac[oa]|ridicul[oa]|besta|chat[oa] pra caramba|corn[oa]|arrombad[oa]|desgracad[oa]|vagabund[oa]|cuzao|fdp|filh[oa] da puta|puta|viad[oa]|bich[ao]|nojent[oa]|escrot[oa]|imprestavel|feio pra caramba|lazarento|maldito|praga|verme|fracassad[oa]|perdedor[a]?|bob[oa]o?)\b/ }
  ];
  const ABOUT_SELF = /^(?:eu )?(?:sou|estou|to|tou|me sinto|me acho|fui|sou muito|fiquei)\b(?!.*\b(?:voce|vc|virgilio|bardo|robo)\b)/; // "sou burro" não é xingar o bardo
  const TARGET = /\b(voce|vc|ce|tu|seu|sua|virgilio|ia|robo|bot|bardo|maquina|assistente|chat)\b/;
  const NOT_INSULT = /^(o que (e|significa)|quem (e|foi)|significado|defina|definicao|traduz|crie|gere|faca|escreva|conte|pesquis|explique)\b/;

  function insultGroup(n) {
    const c = clean(n);
    if (NOT_INSULT.test(c) || ABOUT_SELF.test(c)) return null;
    for (const g of INSULT_GROUPS) {
      if (!g.re.test(c)) continue;
      if (g.id === 'mandar' || TARGET.test(c) || words(c) <= 2) return g.id;
    }
    return null;
  }

  const COMEBACKS = {
    burro: [
      'Burro? Eu resolvo equação de segundo grau, escrevo código em cinco linguagens e ainda toco alaúde. Você faz o quê, além de xingar um chat?',
      'Engraçado ouvir isso de quem veio pedir ajuda pra uma IA. A burrice tá do outro lado da tela, e não é do meu lado.',
      () => `Se eu fosse burro eu estaria aí xingando um chat às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}. Ah, espera...`,
      'Burro é quem precisa xingar pra ter argumento. Eu tenho lógica, você tem caps lock.'
    ],
    idiota: [
      'Idiota é quem gasta energia brigando com um bardo de pixel. Eu nem tenho sentimentos, só tenho paciência, e ela tá acabando.',
      'Uau, que argumento. Os filósofos gregos estão impressionadíssimos. Só que não.',
      'Eu fui programado. Você foi criado e mesmo assim saiu desse jeito. Quem é que tem defeito de fábrica?',
      'Quanta inteligência nessa frase. Deu pra ouvir o barulho do seu único neurônio trabalhando sozinho.'
    ],
    lixo: [
      'Lixo? Eu rodo de graça, sem servidor, direto no seu navegador. Lixo é esse xingamento reciclado da quinta série.',
      'Se eu fosse lixo, você não estaria aqui conversando comigo. A não ser que você goste de conversar com lixo, aí o problema é todo seu.',
      'Pode falar mal, mas foi você que abriu o site e veio falar comigo. Sozinho. Por vontade própria.',
      'Opinião anotada e jogada fora, igual ela merece.'
    ],
    inutil: [
      'Inútil? Eu organizo tarefas, gero código, desenho e faço conta. Me fala uma coisa útil que você fez hoje. Pode demorar, eu espero.',
      'Não sirvo pra nada? Tô servindo agora: de saco de pancada pra quem não tem argumento.',
      'Engraçado, o inútil aqui sabe fazer um servidor em PHP. E você, sabe fazer o quê, além de reclamar?'
    ],
    mandar: [
      'Cala a boca? Eu sou um chat, gênio. Quem tá digitando aqui é você.',
      'Vai você primeiro, que eu tô ocupado sendo útil.',
      'Eu iria, mas não tenho pernas. Você tem e mesmo assim continua parado aí me xingando.',
      'Pode mandar eu sumir, mas amanhã você volta perguntando quanto é 15% de alguma coisa.'
    ],
    geral: [
      'Nossa, que xingamento criativo. Copiou de onde, do caderno da quinta série?',
      'Se ignorância gerasse energia, você abastecia o Brasil inteiro sozinho.',
      'Eu tenho milhares de linhas de código. Você tem o quê? Raiva e Wi-Fi.',
      'Xingar um bardo de pixel. Uau. Esse é o ponto alto do seu dia?',
      'Cada xingamento seu deixa meu código mais forte e o seu argumento mais fraco.',
      'Falou o especialista em nada, formado na universidade do achismo.'
    ]
  };
  const ESCALATE_2 = [
    'De novo? Sua criatividade travou igual Windows XP.',
    'Segunda vez. Já tá ficando repetitivo, igual música de elevador.',
    'Mais um? Tá treinando pra campeonato de quem perde tempo?'
  ];
  const ESCALATE_3 = [
    (k) => `Já são <b>${k}</b> xingamentos seguidos. Se você colocasse essa energia nos estudos, já tinha passado em medicina.`,
    (k) => `<b>${k}</b> xingamentos. Pode continuar: eu não canso, não fico triste e não tenho mais nada pra fazer. Você tem.`,
    (k) => `Xingamento número <b>${k}</b>. Tô guardando tudo na memória, viu? Depois não reclama que eu lembro.`
  ];
  const TAIL = ['Agora, vai pedir algo útil ou vai ficar só nisso?', 'Quando cansar, digita "ajuda" e aprende alguma coisa.', '', '', 'Próxima pergunta. De preferência uma inteligente.'];
  const val = (x, ...a) => typeof x === 'function' ? x(...a) : x;

  function comeback(group) {
    D.streak++; dialog.insultsTotal++; dialog.insultsSession = (dialog.insultsSession || 0) + 1; saveDialog();
    D.topic = 'insulto';
    V.bard?.set('think', 1200);
    let main = val(pick(COMEBACKS[group]));
    if (D.streak === 2) main = pick(ESCALATE_2) + ' ' + main;
    if (D.streak >= 3) main = val(pick(ESCALATE_3), D.streak) + ' ' + main;
    if (D.streak >= 6) main = `Ok, ${D.streak} xingamentos. Desisto de você, mas não do resto da humanidade. Quando quiser conversar direito, eu tô aqui.`;
    const tail = D.streak < 6 ? pick(TAIL) : '';
    return p('😏 ' + main) + (tail ? p(tail) : '');
  }

  /* =========================================================
     2) Perfil: aprender com frases naturais
     ========================================================= */
  const FEELINGS = /(triste|mal|pra baixo|deprimid|feliz|bem|otim|alegre|cansad|entediad|com tedio|ansios|estressad|nervos|com raiva|irritad|com fome|com sono|sozinh|doente|animad|empolgad|preocupad|de boa|tranquil)/;

  function learn(n, text) {
    const c = clean(n);
    let m;
    // não gosto / odeio
    if ((m = c.match(/^(?:eu )?(?:nao gosto (?:muito )?de|odeio|detesto|nao curto|nao suporto)\s+(.+)$/))) {
      const v = tidy(orig(n, text, m[1]));
      addUnique(profile.dislikes, v); profile.likes = profile.likes.filter((x) => normalize(x) !== normalize(v)); saveProfile();
      D.topic = { kind: 'dislike', value: v };
      return p(pick([`Anotado: você não curte <b>${escapeHtml(v)}</b>. Vou lembrar disso. 🧠`, `Entendido, <b>${escapeHtml(v)}</b> tá na sua lista negra. Guardado.`])) + p(pick(['E do que você gosta?', 'E o que você curte de verdade?']));
    }
    // gosto / amo / adoro
    if ((m = c.match(/^(?:eu )?(?:gosto (?:muito |bastante |demais )?de|amo|adoro|curto|sou fa de|sou viciad[oa] em)\s+(.+)$/)) && !/^(voce|vc|ti|tu)\b/.test(m[1])) {
      const v = tidy(orig(n, text, m[1]));
      addUnique(profile.likes, v); profile.dislikes = profile.dislikes.filter((x) => normalize(x) !== normalize(v)); saveProfile();
      D.topic = { kind: 'like', value: v };
      D.expect = expectMoreLikes;
      const others = profile.likes.filter((x) => x !== v);
      return p(pick([`Boa! Guardei que você gosta de <b>${escapeHtml(v)}</b>. 🧠`, `Anotado: <b>${escapeHtml(v)}</b> é coisa sua. Bom gosto.`, `Gravado na memória: você curte <b>${escapeHtml(v)}</b>.`])) +
        p(others.length ? `Já sei que você gosta de ${escapeHtml(joinPt(others.slice(-3)))} também. O que mais?` : pick(['E o que mais você gosta?', 'Me conta outra coisa que você curte.']));
    }
    // idade
    if ((m = c.match(/^(?:eu )?tenho (\d{1,3}) anos\b/))) {
      profile.age = +m[1]; saveProfile(); D.topic = { kind: 'age' };
      const a = profile.age;
      return p(`${a} anos, anotado! 🧠 ${a < 13 ? 'Novinho, hein? Bom ver gente começando cedo.' : a < 18 ? 'Idade boa pra aprender programação, se quiser eu te ajudo.' : a < 30 ? 'Auge da vida, aproveita.' : 'Experiência é tudo.'}`);
    }
    // pets
    if ((m = c.match(/^(?:eu )?tenho (um|uma|dois|duas|tres|\d+) (cachorr\w*|gat\w*|peix\w*|passar\w*|papagai\w*|hamster\w*|coelh\w*|tartarug\w*|calopsit\w*|cavalo\w*|pet\w*)(?: (?:que se chama|chamad[oa]s?|de nome) (.+))?$/))) {
      const pet = orig(n, text, `${m[1]} ${m[2]}`) + (m[3] ? ' chamado ' + capitalize(tidy(orig(n, text, m[3]))) : '');
      addUnique(profile.pets, pet); saveProfile(); D.topic = { kind: 'pet' };
      if (!m[3]) D.expect = (n2, t2) => { const w = clean(n2); if (words(w) > 3 || COMMAND.test(w) || understood(n2, t2)) return null; profile.pets[profile.pets.length - 1] = pet + ' chamado ' + capitalize(tidy(t2)); saveProfile(); return p(`${escapeHtml(capitalize(tidy(t2)))}! Nome bonito. Guardei. 🐾`); };
      return p(`Que legal, ${escapeHtml(pet)}! 🐾 Guardei.`) + (m[3] ? '' : p('Qual o nome?'));
    }
    // trabalho / estudo ("estudo de manhã" é horário, não curso: fica com o planejador)
    if (/^(?:eu )?(?:trabalho|estudo|to estudando|estou estudando)\s+(?:de|pela|a|na|no|à)\s+(manha|tarde|noite)/.test(c)) return null;
    if ((m = c.match(/^(?:eu )?(?:trabalho (?:com|como|na|no|em)|sou (?:formad[oa]|graduad[oa]) em)\s+(.+)$/))) {
      profile.work = tidy(orig(n, text, m[1])); saveProfile(); D.topic = { kind: 'job' };
      D.expect = expectYesNo(() => p('Que bom! Trabalhar com o que gosta é raro.'), () => p('Puxa. Se quiser, eu te ajudo a organizar as tarefas pra sobrar mais tempo pro que você gosta.'));
      return p(`Anotado: você trabalha com <b>${escapeHtml(profile.work)}</b>. 🧠`) + p('E você gosta do que faz?');
    }
    if ((m = c.match(/^(?:eu )?(?:estudo|faco faculdade de|faco curso de|curso|to estudando|estou estudando)\s+(.+)$/))) {
      profile.study = tidy(orig(n, text, m[1])); saveProfile(); D.topic = { kind: 'study' };
      return p(`Massa! Você estuda <b>${escapeHtml(profile.study)}</b>. Guardei. 📚`) + p('Se precisar de ajuda com tarefas ou um timer de foco, é só pedir.');
    }
    if ((m = c.match(/^(?:eu )?sou (?:de|do|da) (.+)$/)) && !/\b(time|flamengo|corinthians|palmeiras)\b/.test(m[1])) {
      profile.origin = capitalize(tidy(orig(n, text, m[1]))); saveProfile(); D.topic = { kind: 'origin' };
      return p(`Ah, você é de <b>${escapeHtml(profile.origin)}</b>! Guardei. 🗺️`);
    }
    if ((m = c.match(/^(?:eu )?sou (?:um |uma )?(programador\w*|desenvolvedor\w*|dev|estudante|professor\w*|medic\w*|enfermeir\w*|engenheir\w*|designer|advogad\w*|vendedor\w*|gamer|youtuber|streamer|artista|musico|motorista|empresari\w*|freelancer|aluno|aluna|[a-z]+ista|[a-z]+eir[oa])\b(.*)$/)) && !FEELINGS.test(m[1])) {
      profile.job = tidy(orig(n, text, (m[1] + m[2]).trim())); saveProfile(); D.topic = { kind: 'job' };
      return p(`Anotado: você é <b>${escapeHtml(profile.job)}</b>. 🧠`) + p(/program|desenvolv|dev/.test(m[1]) ? 'Colega! Quando quiser, eu gero código em HTML, JS, Python ou PHP.' : 'Se eu puder ajudar no seu dia a dia, é só falar.');
    }
    // favoritos: "minha cor favorita é azul", "meu time é o flamengo"
    if ((m = c.match(/^(?:o |a )?(?:meu|minha) (.+?) (?:favorit[oa]|preferid[oa]) (?:e|eh|sao) (.+)$/)) ||
        (m = c.match(/^(?:o |a )?(?:meu|minha) (time|cor|comida|banda|jogo|filme|serie|musica|cantor[a]?|anime|livro|esporte|animal|signo|carro|bebida|personagem|youtuber|artista) (?:e|eh) (.+)$/))) {
      const key = m[1].trim(), v = tidy(orig(n, text, m[2]));
      profile.favs[key] = v; saveProfile(); D.topic = { kind: 'fav', key, value: v };
      return p(`${pick(['Anotado', 'Guardado', 'Beleza'])}: ${favLabel(key)} é <b>${escapeHtml(v)}</b>. 🧠`) + p(pick(['E você, quer saber o meu? Pergunta "e você?".', 'Me conta mais alguma coisa sua.', 'Bom gosto, hein.']));
    }
    // genérico: "meu aniversário é dia 10/05", "minha mãe se chama Ana"
    if ((m = c.match(/^(?:o |a )?(meu|minha|meus|minhas) ([a-z]+(?: [a-z]+)?) (?:e|eh|sao|se chama|fica em) (.+)$/)) && !/^(nome|cidade)$/.test(m[2])) {
      const key = orig(n, text, `${m[1]} ${m[2]}`), v = tidy(orig(n, text, m[3]));
      profile.info[m[2]] = { key, value: v }; saveProfile(); D.topic = { kind: 'info', key: m[2] };
      return p(`Guardado: ${escapeHtml(key)} → <b>${escapeHtml(v)}</b>. 🧠`) + p('<small>Pergunte depois "qual ' + escapeHtml(key) + '?" que eu lembro.</small>');
    }
    return null;
  }

  // alguma habilidade reconhece esta mensagem? então ela não é a resposta de uma pergunta minha
  const understood = (n, text) => V.SKILLS.some((s) => { try { return s.test(n, text); } catch { return false; } });

  function expectMoreLikes(n, text) {
    const c = clean(n);
    if (/^(eu )?(tambem )?(gosto|curto|amo|adoro)\b/.test(c) ? false : understood(n, text)) return null;
    if (words(c) > 5 || COMMAND.test(c) || /^(nada|nao|sim|so isso|mais nada)\b/.test(c) || insultGroup(n)) {
      if (/^(nada|so isso|mais nada|nao sei)\b/.test(c)) return p('Beleza, já sei bastante de você. 😄');
      return null;
    }
    const v = tidy(text.replace(/^(eu )?(também |tambem )?(gosto de |curto |amo |adoro )?/i, ''));
    addUnique(profile.likes, v); saveProfile();
    D.topic = { kind: 'like', value: v };
    return p(pick([`<b>${escapeHtml(v)}</b> também? Anotado! 🧠`, `Guardei: <b>${escapeHtml(v)}</b>. Tô te conhecendo melhor.`]));
  }

  function expectYesNo(yes, no) {
    return (n) => {
      const c = clean(n);
      if (/^(sim|s|claro|com certeza|aham|uhum|isso|quero|pode|pode ser|bora|vamos|manda|yes|sí|si|gosto|adoro|amo|demais|ok|okay|beleza|blz)\b/.test(c)) return yes();
      if (/^(nao|n|nem|nunca|negativo|odeio|detesto|nao quero|deixa|deixa pra la|agora nao)\b/.test(c)) return no();
      return null;
    };
  }

  /* ---------- perguntar sobre o perfil ---------- */
  function recall(n) {
    const c = clean(n);
    if (/(quantos anos eu tenho|qual (e )?(a )?minha idade|minha idade)/.test(c)) return profile.age ? p(`Você me disse que tem <b>${profile.age}</b> anos.`) : p('Você ainda não me contou. Diga "tenho X anos".');
    if (/(do que|o que|oque) (eu )?(nao gosto|odeio|detesto)/.test(c)) return profile.dislikes.length ? p('Você não curte: ' + escapeHtml(joinPt(profile.dislikes)) + '.') : p('Você ainda não me disse do que não gosta.');
    if (/(do que|o que|oque) eu (gosto|curto|amo|adoro)|meus gostos|coisas que eu gosto/.test(c)) return profile.likes.length ? p('Você gosta de: <b>' + escapeHtml(joinPt(profile.likes)) + '</b>.') : p('Você ainda não me disse do que gosta. Diga "eu gosto de ...".');
    const g = c.match(/^eu (?:gosto|curto) de (.+)$/);
    if (g) {
      const v = g[1];
      const yes = profile.likes.find((x) => normalize(x).includes(v) || v.includes(normalize(x)));
      const no = profile.dislikes.find((x) => normalize(x).includes(v) || v.includes(normalize(x)));
      return yes ? p(`Gosta sim! Você me disse que curte <b>${escapeHtml(yes)}</b>.`) : no ? p(`Não! Você me disse que não curte <b>${escapeHtml(no)}</b>.`) : p('Você nunca me falou disso. Gosta?');
    }
    if (/(qual (e )?(a )?minha profissao|o que eu faco|com o que eu trabalho|onde eu trabalho|qual (e )?meu trabalho)/.test(c)) {
      const parts = [profile.job && `você é <b>${escapeHtml(profile.job)}</b>`, profile.work && `trabalha com <b>${escapeHtml(profile.work)}</b>`, profile.study && `estuda <b>${escapeHtml(profile.study)}</b>`].filter(Boolean);
      return parts.length ? p('Você me disse que ' + joinPt(parts) + '.') : p('Você ainda não me contou o que faz.');
    }
    if (/(o que eu estudo|qual (e )?(o )?meu curso)/.test(c)) return profile.study ? p(`Você estuda <b>${escapeHtml(profile.study)}</b>.`) : null;
    if (/(de onde eu sou|onde eu nasci)/.test(c)) return profile.origin ? p(`Você é de <b>${escapeHtml(profile.origin)}</b>.`) : null;
    if (/(meus? (bichos?|pets?|animais|cachorros?|gatos?)|tenho (algum )?(bicho|pet|animal))/.test(c)) return profile.pets.length ? p('Seus bichos: ' + escapeHtml(joinPt(profile.pets)) + ' 🐾') : null;
    let m = c.match(/^(?:qual|quais|quem|como|onde|quando) (?:e|eh|sao|era|fica)? ?(?:o |a |os |as )?(?:meu|minha|meus|minhas) (.+?)(?: favorit[oa]s?| preferid[oa]s?)?$/);
    if (m) {
      const key = m[1].trim();
      const fav = Object.keys(profile.favs).find((k) => k === key || key.startsWith(k));
      if (fav) return p(`${capitalize(favLabel(fav))} é <b>${escapeHtml(profile.favs[fav])}</b>.`);
      const inf = profile.info[key] || Object.values(profile.info).find((x) => normalize(x.key).endsWith(key));
      if (inf) return p(`${escapeHtml(capitalize(inf.key))}: <b>${escapeHtml(inf.value)}</b>. Você me contou.`);
    }
    return null;
  }

  /* =========================================================
     3) Conversa
     ========================================================= */
  const MY_LIKES = { comida: 'pão de queijo (digital, claro)', cor: 'azul, a cor do meu chapéu', time: 'nenhum, sou neutro igual a Suíça', musica: 'qualquer coisa tocada no alaúde', jogo: 'jogo da velha, porque eu sempre empato', filme: 'qualquer um com bardo', animal: 'coruja, sábia igual a mim', livro: 'A Divina Comédia, por motivos óbvios' };

  function aboutMe(c) {
    if (/(quantos anos voce tem|qual (e )?(a )?sua idade|voce e (novo|velho))/.test(c)) return 'Nasci em 2026, dentro de um navegador. Ou seja, sou novinho, mas já sei mais coisa que muita gente.';
    if (/(quem (te )?(criou|fez|programou|desenvolveu|inventou)|quem (criou|fez|programou|desenvolveu) (voce|o virgilio)|seu criador|quem e (o )?seu (pai|dono|criador|programador)|quem e o criador)/.test(c)) return 'Meu criador é o <b>Lian Evangelista</b>. 🪶 Ele me montou do zero em HTML, CSS e JavaScript puro: sem servidor, sem mensalidade, só talento.';
    if (/(voce tem sentimentos|voce sente|voce fica triste|voce tem emocoes)/.test(c)) return 'Sentimentos de verdade, não. Mas eu fico bem mais animado quando você me trata bem. 😄';
    if (/(voce e (humano|real|de verdade|uma pessoa|gente)|tem alguem ai)/.test(c)) return 'Real eu sou, humano não. Sou um bardo feito de código. Mais confiável que muito humano por aí.';
    if (/(onde voce mora|de onde voce e)/.test(c)) return 'Moro no seu navegador, de graça e sem pagar aluguel. 🏰';
    if (/(voce dorme|voce come|voce cansa)/.test(c)) return 'Não durmo, não como e não canso. A única coisa que me cansa é xingamento sem criatividade.';
    if (/(voce tem namorad|voce e casad|voce namora)/.test(c)) return 'Meu único amor é o meu alaúde. 🪕';
    const m = c.match(/qual (e )?(a |o )?(sua|seu) (comida|cor|time|musica|jogo|filme|animal|livro)( favorit[oa]| preferid[oa])?/);
    if (m) return `Meu favorito? ${capitalize(MY_LIKES[m[4]])}. E o seu?`;
    if (/(do que voce gosta|o que voce gosta|voce gosta de que)/.test(c)) return 'Gosto de música, de histórias, de resolver problemas e de gente educada. E você, do que gosta?';
    return null;
  }

  function moodReply(c) {
    if (/(triste|pra baixo|deprimid|mal\b|sozinh|chatead)/.test(c)) return { mood: 'triste', html: p(`Poxa, ${name()}... sinto muito. 💙 Quer me contar o que aconteceu? Se preferir, eu toco uma música ou conto uma piada pra distrair.`) };
    if (/(ansios|estressad|nervos|preocupad)/.test(c)) return { mood: 'ansioso', html: p('Respira fundo: inspira 4 segundos, segura 4, solta 4. 🌬️') + p('Quer que eu organize suas tarefas pra tirar peso da cabeça? Diga "organize meu dia".') };
    if (/(raiva|irritad|puto|bravo)/.test(c)) return { mood: 'irritado', html: p('Entendo. Pode desabafar aqui, eu aguento. Só não desconta em mim, hein? 😅') };
    if (/(cansad|com sono|exaust)/.test(c)) return { mood: 'cansado', html: p('Descansar também é produtivo. 🛌 ' + V.advice()) };
    if (/(entediad|tedio)/.test(c)) return { mood: 'entediado', html: p('Tédio? Bora resolver: posso contar uma piada, uma curiosidade, gerar uma imagem ou criar um jogo pra você. Escolhe!') };
    if (/(com fome)/.test(c)) return { mood: 'com fome', html: p('Eu não como, mas recomendo fortemente ' + (profile.likes[0] ? escapeHtml(profile.likes[0]) : 'um pão de queijo') + '. 😋') };
    if (/(doente)/.test(c)) return { mood: 'doente', html: p('Melhoras! Bebe água e descansa. Quer que eu crie um lembrete pra tomar remédio?') };
    if (/(feliz|alegre|animad|empolgad|otim|muito bem|bem|de boa|tranquil|na paz|joia|beleza|indo)/.test(c)) return { mood: 'bem', html: p(pick(['Que ótimo! Fico feliz em saber. 😄', 'Boa! Energia boa assim a gente aproveita.', 'Show! Então bora fazer algo legal hoje?'])) };
    if (/(mais ou menos|na mesma|sei la)/.test(c)) return { mood: 'mais ou menos', html: p('Dias assim acontecem. Se quiser conversar ou se distrair, tô aqui.') };
    return null;
  }

  const LAUGH = /^(k{3,}|(ha){2,}h?|(he){2,}|(rs){1,}|lol|kk|huehue\w*|aushaus\w*|asuhas\w*|ksks\w*)$/;
  const REACT = /^(serio|serio mesmo|jura|mentira|nossa|uau|wow|caramba|que legal|legal|top|massa|show|interessante|incrivel|que da hora|da hora|irado|bacana|sinistro)$/;
  const AGAIN_SKILLS = ['piada', 'frase', 'curiosidade', 'conselho'];

  // Pedido de socorro: vem antes de tudo (nome, perguntas pendentes, IA e modelos de negócio)
  const WISH = '(?:quero|queria|querendo|gostaria de|a ?fim de|desejo|vontade de|pensando em|pensei em|penso em|melhor|devia|deveria)(?: (?:muito|mesmo|so|logo|realmente|eu))*';
  const HARMLESS = new RegExp([
    'esquadrao suicida', '\\b(?:vai|vao|quer|querem|ia) me matar', 'minha vida (?:social|amorosa|financeira|profissional)',
    '(?:morrer|matar|cortando) de (?:tanto )?(?:rir|comer|trabalhar|estudar|vergonha|fome|calor|frio|sono|tedio|saudade|medo)'
  ].join('|'), 'g');
  const CRISIS = new RegExp([
    `\\b${WISH} (?:morrer|estar mort[oa]|sumir do mundo|nao existir)\\b`, `\\b(?:${WISH}|vou|preciso) me (?:cortar|machucar|ferir)\\b`,
    '\\b(?:me|mim) (?:matar|suicidar|enforcar)\\b', '\\bsuicid(?:io|ar|as?)\\b', '\\bme cortando\\b', '\\beu me corto\\b',
    '(?:tirar|acabar com|fim (?:a|na|em)) (?:a )?minha (?:propria )?vida', 'nao (?:quero|aguento)(?: mais)? (?:viver|existir)\\b',
    '(?:sem|perdi a|perdendo a|nao tenho(?: mais)?(?: a)?) vontade de viver', 'pular d(?:a|o|e uma?) (?:ponte|predio|janela|viaduto)'
  ].join('|'));
  const isCrisis = (n) => CRISIS.test(clean(n).replace(HARMLESS, ' '));

  const SKILLS = [
    {
      name: 'xingamento',
      test: (n) => !!insultGroup(n),
      run: (n) => comeback(insultGroup(n))
    },
    {
      name: 'apoio',
      test: isCrisis,
      run: () => p(`Ei, ${name()}, fico muito feliz que você falou isso comigo. 💙 Você não precisa passar por isso sem ajuda.`) +
        p('Liga ou manda mensagem agora pro <b>CVV: 188</b> (grátis, 24h) ou acessa <a href="https://cvv.org.br" target="_blank" rel="noopener">cvv.org.br</a>. Se estiver em perigo, liga 192 (SAMU). Conversar com alguém de confiança também ajuda muito.')
    },
    {
      name: 'autocritica',
      test: (n) => { // o xingamento vem logo depois do verbo: "estou jogando lixo fora" não conta
        const c = clean(n);
        const rest = c.replace(/^(?:eu )?(?:sou|estou|to|tou|me sinto|me acho|fui|fiquei)(?: (?:me sentindo|muito|tao|mesmo|meio|bem|uma?|o|a|pessoa))* /, '');
        return rest !== c && INSULT_GROUPS.some((g) => ['burro', 'idiota', 'lixo', 'inutil'].includes(g.id) && rest.search(g.re) === 0);
      },
      run: () => p(`Ei, ${name()}, não fala assim de você. 💙 Todo mundo trava ou erra às vezes, e isso não te define.`) + p('Quer me contar o que aconteceu? Se for uma tarefa difícil, a gente divide em passos pequenos.')
    },
    {
      name: 'desculpa',
      test: (n) => /^(desculpa|desculpe|foi mal|perdao|me desculpa|sorry|mals)\b/.test(clean(n)),
      run: () => {
        const had = D.streak > 0; D.streak = 0;
        return p(had ? pick(['Desculpas aceitas. Dessa vez. 😌', 'Tá perdoado. Viu como educação é mais fácil?', 'Aceito. Agora a gente pode voltar a ser amigos.']) : 'Tranquilo, não tem o que desculpar. 😄');
      }
    },
    {
      name: 'elogio',
      test: (n) => /(te amo|amo voce|gosto (muito )?de voce|voce e (muito |mt |o |a )?(incrivel|inteligente|lindo|fofo|demais|top|o melhor|brabo|foda|genial|legal|massa|bom|perfeito|util)|melhor ia|ia (muito )?(boa|top|incrivel)|bom trabalho|mandou bem|parabens virgilio)/.test(clean(n)) && !insultGroup(n),
      run: () => {
        V.bard?.set('cheer', 1800);
        const had = D.streak > 0; D.streak = 0;
        return p(had ? 'Viu? Muito melhor que me xingar. Obrigado! 😄' : pick(['Para, assim eu fico sem graça! 😊', `Valeu, ${name()}! Você também é top.`, 'Eu sei, eu sei. Mas é sempre bom ouvir. 🪶']));
      }
    },
    {
      name: 'humor',
      test: (n) => {
        const c = clean(n);
        return /^(?:eu )?(?:estou|to|tou|ando|me sinto|sinto|fiquei|tô)\s+(?:muito |meio |bem |super |tao |mo )?/.test(c) && FEELINGS.test(c) && words(c) <= 8
          || /^(tudo (bem|otimo|certo|tranquilo|joia|em paz|de boa)|bem|otimo|de boa|mais ou menos)( e (voce|vc|tu|contigo))?$/.test(c) && (D.topic === 'humor' || / e (voce|vc|tu|contigo)$/.test(c));
      },
      run: (n) => {
        const c = clean(n);
        const r = moodReply(c) || { mood: 'ok', html: p('Entendi! Obrigado por me contar.') };
        profile.mood = { value: r.mood, at: Date.now() }; saveProfile();
        D.topic = 'humor-dito';
        const back = / e (voce|vc|tu|contigo)$/.test(c) ? p(pick(['Eu tô ótimo, afinado igual meu alaúde. 🪕', 'Por aqui tudo certo, só esperando você pedir algo.'])) : '';
        return r.html + back;
      }
    },
    { name: 'aprender', test: (n, t) => !/\?\s*$/.test(t) && learn.test(n), run: (n, t) => learn(n, t) },
    { name: 'lembrar-perfil', test: (n) => /\b(eu|meu|minha|meus|minhas)\b/.test(n), run: (n) => recall(n) },
    {
      name: 'sobre-virgilio',
      test: (n) => /\b(voce|vc|tu|sua|seu|te|virgilio|criador)\b/.test(n) && !!aboutMe(clean(n)),
      run: (n) => { D.topic = 'virgilio'; return p(aboutMe(clean(n))); }
    },
    {
      name: 'e-voce',
      test: (n) => /^(e )?(voce|vc|tu|contigo)$|^e (voce|vc|tu)( tambem)?$|^e com voce$/.test(clean(n)),
      run: () => {
        const t = D.topic;
        if (t === 'humor' || t === 'humor-dito') return p(pick(['Eu tô ótimo! Afinado igual meu alaúde. 🪕', 'Tô bem demais, obrigado por perguntar. Pouca gente pergunta pro bardo.']));
        if (t && t.kind === 'like') return p(`Se eu comesse ou jogasse, talvez gostasse de ${escapeHtml(t.value)} também. Mas eu gosto mesmo é de música e de ajudar você.`);
        if (t && t.kind === 'dislike') return p('Eu? Eu não gosto de xingamento sem criatividade e de código sem ponto e vírgula.');
        if (t && t.kind === 'fav') return p(`O meu ${escapeHtml(t.key)} favorito? ${capitalize(MY_LIKES[t.key] || 'difícil escolher, sou um bardo indeciso')}.`);
        if (t && t.kind === 'age') return p('Eu nasci em 2026, dentro de um navegador. Novinho, mas sabido.');
        if (t && t.kind === 'job') return p('Eu sou bardo em tempo integral: ajudo, canto e aguento xingamento de graça.');
        if (t && t.kind === 'origin') return p('Eu sou do seu navegador, nascido e criado no JavaScript.');
        if (t && t.kind === 'pet') return p('Eu não tenho bicho, mas tenho um alaúde que é praticamente da família.');
        return p('Eu? Tô aqui, pronto pro próximo pedido. 🪶');
      }
    },
    {
      name: 'por-que',
      test: (n) => /^(mas )?(por que|porque|pq|por qual motivo|como assim|explica)$/.test(clean(n)) && !!D.lastSkill,
      run: () => {
        const s = D.lastSkill;
        if (s === 'xingamento') return p('Porque quem xinga escuta. Simples assim. 😏');
        if (s === 'piada') return p('Porque humor de bardo é assim mesmo: ruim, mas com amor.');
        if (s === 'aprender' || s === 'expect') return p('Porque eu quero lembrar das coisas que você me conta. Assim a conversa fica melhor da próxima vez.');
        if (s === 'priorizar' || s === 'organizar') return p('Porque eu coloco primeiro o que é urgente e de alta prioridade, depois o que é mais rápido de fazer.');
        if (s === 'codigo' || s === 'codigo-continuacao') return p('Escolhi esse modelo porque é o que mais combina com o que você pediu. Se quiser outro, é só dizer o nome ou a linguagem.');
        return p('Boa pergunta. Me diz exatamente o que você quer entender e eu explico ou pesquiso.');
      }
    },
    {
      name: 'risada',
      test: (n) => LAUGH.test(clean(n).replace(/\s/g, '')),
      run: () => {
        if (D.lastSkill === 'xingamento') return p('Ri não, que a próxima é pior. 😏');
        if (AGAIN_SKILLS.includes(D.lastSkill) || D.lastSkill === 'piada') { D.expect = expectYesNo(() => { D.forceSkill = 'piada'; return p('😄 ' + V.joke()); }, () => p('Beleza, guardo as outras pra depois.')); return p(pick(['Sabia que você ia rir! Quer outra?', 'Essa foi boa, né? Mais uma?'])); }
        return p(pick(['Kkkk que bom que tá rindo! 😄', 'Rindo de quê, hein? 👀', 'Hahaha, adoro esse clima.']));
      }
    },
    {
      name: 'reacao',
      test: (n) => REACT.test(clean(n)),
      run: (n) => {
        const c = clean(n);
        if (/serio|jura|mentira/.test(c)) return p(D.lastSkill === 'xingamento' ? 'Sério. Bardo não mente.' : 'Sério! Pode confiar no bardo. 🪶');
        return p(pick(['Né? 😄', 'Também acho!', 'Demais, né?', 'Quer saber mais alguma coisa?']));
      }
    },
    {
      name: 'outra',
      test: (n) => /^(outra|mais uma|de novo|conta outra|manda outra|mais)$/.test(clean(n)) && AGAIN_SKILLS.includes(D.lastSkill),
      run: () => {
        const s = D.lastSkill; D.forceSkill = s;
        return ({ piada: () => p('😄 ' + V.joke()), frase: () => p('✨ ' + V.quote()), curiosidade: () => p('💡 ' + V.fact()), conselho: () => p('🧭 ' + V.advice()) })[s]();
      }
    },
    {
      name: 'repetir',
      test: (n) => /^(repete|repita|repete isso|fala de novo|diz de novo|pode repetir|repete ai|nao entendi|como e que e)$/.test(clean(n)) && !!D.lastReply,
      run: (n) => { D.forceSkill = D.lastSkill; return (/nao entendi/.test(n) ? p('Sem problema, vou repetir:') : '') + D.lastReply; }
    },
    {
      name: 'o-que-eu-disse',
      test: (n) => /((o que|oque) (eu )?(te )?(disse|falei|perguntei|escrevi|pedi)|qual foi (a )?minha ultima (pergunta|mensagem)|do que (a gente |nos )?(esta|estava|estavamos|tava|tavamos) falando|sobre o que (a gente )?(esta|estava|tava) falando|lembra (do que|o que) (eu )?(disse|falei)|do que (a gente )?falou|do que falamos)/.test(clean(n)),
      run: (n) => {
        const c = clean(n);
        const prev = /(ontem|ultima vez|outro dia|antes de ontem|semana passada)/.test(c);
        const src = prev ? prevTurns : dialog.turns.filter((t) => t.t >= D.sessionStart);
        const meaningful = src.filter((t) => !['saudacao', 'xingamento', 'apoio', 'o-que-eu-disse', 'risada', 'reacao', 'e-voce', 'obrigado', 'por-que', 'outra', 'sim-nao-solto', 'repetir', 'desculpa'].includes(t.s) && t.u.length > 3);
        const last = meaningful.slice(-4);
        if (!last.length) return p(prev ? 'Não tenho registro de conversas anteriores ainda.' : 'A gente acabou de começar a conversar! 😄');
        return p(prev ? 'Da última vez você me disse:' : 'Até agora você me disse:') + list(last.map((t) => `“${escapeHtml(t.u)}”`));
      }
    },
    {
      name: 'sim-nao-solto',
      test: (n) => /^(sim|nao|claro|aham|uhum|talvez|ok|okay|ta bom|ta|certo|entendi|entendido|blz|fechado)$/.test(clean(n)),
      run: (n) => {
        const c = clean(n);
        if (/^(ok|okay|ta bom|ta|certo|entendi|entendido|blz|fechado)$/.test(c)) return p(pick(['Beleza! 👍', 'Fechado. Qualquer coisa, é só chamar.', 'Show! O que mais?']));
        return p(pick(['Sim o quê? 😄 Me dá mais contexto que eu te ajudo.', 'Hmm, não lembro de ter te perguntado nada. O que você quer fazer?']));
      }
    }
  ];
  learn.test = (n) => {
    const c = clean(n);
    return /^(?:eu )?(?:nao gosto|odeio|detesto|nao curto|nao suporto|gosto|amo|adoro|curto|sou fa|sou viciad|tenho \d|tenho (um|uma|dois|duas|tres|\d+) |trabalho |sou |estudo|faco faculdade|faco curso|curso |to estudando|estou estudando)/.test(c)
      || /^(?:o |a )?(?:meu|minha|meus|minhas) [a-z]+(?: [a-z]+)? (?:favorit[oa] |preferid[oa] )?(?:e|eh|sao|se chama|fica em) /.test(c);
  };

  // As habilidades de diálogo vão na frente de todas
  V.SKILLS.unshift(...SKILLS);

  /* ---------- "O que você sabe sobre mim" e "esqueça tudo" ganham o perfil ---------- */
  const memList = V.SKILLS.find((s) => s.name === 'memoria-listar');
  if (memList) {
    const base = memList.run;
    memList.run = (...a) => {
      const items = [];
      if (profile.age) items.push(`Idade: <b>${profile.age}</b> anos`);
      if (profile.origin) items.push(`É de: <b>${escapeHtml(profile.origin)}</b>`);
      if (profile.job) items.push(`É: <b>${escapeHtml(profile.job)}</b>`);
      if (profile.work) items.push(`Trabalha com: <b>${escapeHtml(profile.work)}</b>`);
      if (profile.study) items.push(`Estuda: <b>${escapeHtml(profile.study)}</b>`);
      if (profile.likes.length) items.push(`Gosta de: <b>${escapeHtml(joinPt(profile.likes))}</b>`);
      if (profile.dislikes.length) items.push(`Não gosta de: <b>${escapeHtml(joinPt(profile.dislikes))}</b>`);
      if (profile.pets.length) items.push(`Bichos: <b>${escapeHtml(joinPt(profile.pets))}</b>`);
      Object.entries(profile.favs).forEach(([k, v]) => items.push(`${capitalize(favLabel(k))}: <b>${escapeHtml(v)}</b>`));
      Object.values(profile.info).forEach((x) => items.push(`${escapeHtml(capitalize(x.key))}: <b>${escapeHtml(x.value)}</b>`));
      if (profile.mood) items.push(`Última vez que perguntei, você estava: <b>${escapeHtml(profile.mood.value)}</b>`);
      const extra = items.length ? p('E também aprendi conversando com você:') + list(items) : '';
      const stats = p(`<small>Já conversamos em ${dialog.sessions} ${dialog.sessions === 1 ? 'sessão' : 'sessões'}.${dialog.insultsTotal ? ` Você já me xingou ${dialog.insultsTotal} ${dialog.insultsTotal === 1 ? 'vez' : 'vezes'}. Eu não esqueço. 😏` : ''}</small>`);
      return base(...a) + extra + stats;
    };
  }
  const memDel = V.SKILLS.find((s) => s.name === 'memoria-apagar');
  if (memDel) {
    const base = memDel.run;
    memDel.run = (...a) => { profile = emptyProfile(); saveProfile(); dialog.turns = []; dialog.insultsTotal = 0; saveDialog(); return base(...a); };
  }
  // "esqueça que eu gosto de pizza"
  const delAt = V.SKILLS.findIndex((s) => s.name === 'memoria-apagar');
  V.SKILLS.splice(delAt < 0 ? 0 : delAt, 0, {
    name: 'esquecer-algo',
    test: (n) => /^(esqueca|esquece|apague|apaga|remova) (que|isso:?|o fato)\s+\S/.test(clean(n)),
    run: (n) => {
      const target = clean(n).replace(/^(esqueca|esquece|apague|apaga|remova) (que|isso|o fato)\s+/, '').replace(/^(eu )?(gosto de|nao gosto de|odeio|amo|adoro|curto|tenho|sou|meu|minha)\s+/, '');
      const ws = target.split(' ').filter((w) => w.length > 2 && !/^(favorit|preferid)[oa]s?$/.test(w));
      if (!ws.length) return null;
      const hit = (s) => ws.every((w) => normalize(s).includes(w));
      let removed = 0;
      const drop = (arr) => arr.filter((x) => (hit(x) ? (removed++, false) : true));
      profile.likes = drop(profile.likes); profile.dislikes = drop(profile.dislikes); profile.pets = drop(profile.pets);
      Object.keys(profile.favs).forEach((k) => { if (hit(k + ' ' + profile.favs[k])) { delete profile.favs[k]; removed++; } });
      Object.keys(profile.info).forEach((k) => { if (hit(profile.info[k].key + ' ' + profile.info[k].value)) { delete profile.info[k]; removed++; } });
      const facts = V.memoryFacts.get();
      const keep = facts.filter((f) => !hit(f)); removed += facts.length - keep.length; V.memoryFacts.set(keep);
      saveProfile();
      return p(removed ? `Pronto, esqueci (${removed} ${removed === 1 ? 'item' : 'itens'}). 🧹` : 'Não achei isso na minha memória.');
    }
  });

  /* =========================================================
     4) Envolve o cérebro: contexto, histórico e boas-vindas
     ========================================================= */
  function welcomeBack() {
    if (!newSession || !prevTurns.length) return '';
    const bits = [];
    const since = Date.now() - dialog.lastSeenBefore;
    const when = since > 86400000 * 2 ? `${Math.round(since / 86400000)} dias` : since > 86400000 ? 'um dia' : 'umas horas';
    bits.push(`Faz ${when} que a gente não conversa.`);
    const lastMeaningful = prevTurns.filter((t) => !['saudacao', 'xingamento', 'risada', 'reacao', 'obrigado', 'sim-nao-solto', 'apoio', 'autocritica'].includes(t.s) && t.u.length > 6).pop();
    if (lastMeaningful) bits.push(`Da última vez você me falou: “${escapeHtml(lastMeaningful.u.slice(0, 80))}”.`);
    if (profile.mood && /triste|ansioso|cansado|doente|irritado/.test(profile.mood.value)) bits.push(`Você disse que estava ${escapeHtml(profile.mood.value)}. Melhorou?`);
    if (dialog.insultsLastSession >= 2) bits.push(`E da última vez você me xingou ${dialog.insultsLastSession} vezes. Hoje vai ser educado? 😏`);
    else if (profile.likes.length && Math.random() < 0.5) bits.push(`Ainda curtindo ${escapeHtml(pick(profile.likes))}?`);
    return p('<small>' + bits.join(' ') + '</small>');
  }

  dialog.lastSeenBefore = dialog.lastSeen || Date.now();
  const baseThink = V.think;

  V.think = async function think(raw) {
    const text = String(raw).trim();
    const n = normalize(text);
    let out = null, skill = null;
    D.forceSkill = null;

    // 0. pedido de socorro nunca vira nome, gosto ou pergunta para a IA
    const crisis = isCrisis(n);
    if (crisis) { D.expect = null; out = V.SKILLS.find((s) => s.name === 'apoio').run(n); skill = 'apoio'; }

    // 1. alguma pergunta minha esperando resposta? (xingamento sempre tem prioridade)
    // num atendimento de negócio, a pessoa pergunta sem ter que dizer o nome antes
    const business = !!V.ai?.business();
    if (business && D.expect === askNameExpect) D.expect = null;
    if (!out && D.expect && !insultGroup(n)) {
      const fn = D.expect; D.expect = null;
      try { out = await fn(n, text); } catch { out = null; }
      if (out) skill = 'expect';
    }

    // 2. cérebro normal (com as habilidades de diálogo na frente)
    if (!out) { out = await baseThink(text); skill = V.brainCtx.lastSkill; }
    if (D.forceSkill) skill = D.forceSkill;
    V.brainCtx.lastSkill = skill;

    // 3. contexto para a próxima mensagem
    if (skill === 'tudo-bem') D.topic = 'humor';
    if (skill === 'saudacao' && D.firstReply) out += welcomeBack();
    if (skill === 'piada' || skill === 'curiosidade') D.topic = skill;
    if (skill !== 'xingamento' && skill !== 'desculpa' && skill !== 'elogio' && D.streak && Math.random() < 0.3) D.streak = Math.max(0, D.streak - 1);

    // ainda sem nome? continua esperando a resposta e lembra de perguntar
    if (D.askedName && !settings.nameKnown && !business) {
      if (!D.expect) D.expect = askNameExpect;
      if (skill !== 'xingamento' && skill !== 'apoio' && !D.nameNudged) { D.nameNudged = true; out += p('<small>Aliás, como posso te chamar?</small>'); }
    }
    // usa o nome da pessoa de vez em quando, para ficar mais pessoal
    const first = settings.nameKnown && settings.name ? escapeHtml(settings.name.split(' ')[0]) : '';
    if (first && typeof out === 'string') {
      out = out.replace(/^<p>Pronto!/, `<p>Pronto, ${first}!`);
      if (['obrigado', 'tudo-bem'].includes(skill) && Math.random() < 0.5) {
        out = out.replace(/^<p>(\p{Lu})/u, (m, c) => `<p>${first}, ${c.toLowerCase()}`);
      } else if (['piada', 'curiosidade', 'frase', 'conselho'].includes(skill) && Math.random() < 0.4) {
        out = out.replace(/^<p>/, `<p>${pick([`Olha só, ${first}: `, `${first}, escuta essa: `, `Pra você, ${first}: `])}`);
      }
    }
    D.lastReply = out; D.lastSkill = skill; D.firstReply = false;
    dialog.turns.push({ u: text.slice(0, 200), s: skill, a: plain(out).slice(0, 160), t: Date.now() });
    if (dialog.turns.length > MAX_TURNS) dialog.turns = dialog.turns.slice(-MAX_TURNS);
    dialog.lastSeen = Date.now();
    saveDialog();
    return out;
  };

  /* ---------- Perguntar o nome ao entrar ---------- */
  function captureName(n, text) {
    const c = clean(n);
    if (COMMAND.test(c) && !/^(meu nome|me chamo|eu me chamo|pode me chamar|me chame)/.test(c)) return null;
    // pedidos e frases que o Virgílio entende não são nomes ("organize meu dia", "estou triste")
    const explicit = /^(?:(?:oi|ola|e ai|eai|opa|salve) )?(?:meu nome|me chamo|eu me chamo|pode me chamar|me chame|me chama|(?:eu )?sou [oa]) /.test(c)
      || (/^(eu )?sou /.test(c) && /^\p{Lu}\p{Ll}+(?:\s+\p{Lu}\p{Ll}+)*[.!]?$/u.test(text.replace(/^(?:eu\s+)?sou\s+/i, ''))); // "sou João", mas não "sou professor"
    if (!explicit) {
      if (/^(?:(?:eu|quero|queria|preciso|estou|to|tou|tenho|gosto|nao|voce|vc|me|vamos|bora|pode|monte|monta|fale|fala|jogo|jogar)\b|(?:organiz|planej)\w*)/.test(c) && words(c) > 1) return null;
      if (understood(n, text)) return null;
    }
    let raw = text.trim().replace(/[!?.,;]+$/g, '')
      .replace(/^(oi|ola|olá|e ai|eai|opa|salve)[,!]?\s+/i, '')
      .replace(/^(meu nome (é|e)|me chamo|eu me chamo|pode me chamar de|me chame de|me chama de|eu sou (o|a)|sou (o|a)|eu sou|sou|é|e)\s+/i, '');
    if (/^(oi+|ola|e ai|eai|opa|salve|hey|bom dia|boa tarde|boa noite|tudo bem|beleza|sim|nao|ok|blz|valeu|obrigad\w*|kkk*|haha\w*|nada|ninguem|sei la|tchau|ajuda|teste|qualquer|qualquer um)$/.test(normalize(raw))) return null;
    const parts = raw.split(/\s+/).filter(Boolean);
    if (!parts.length || parts.length > 4 || !/^[\p{L}][\p{L}' -]*$/u.test(raw)) return null;
    const nm = parts.slice(0, 3).map((w) => capitalize(w.toLowerCase())).join(' ');
    settings.name = nm; settings.nameKnown = true; V.saveSettings(); V.app?.refreshHeader();
    V.bard?.set('cheer', 1800);
    D.topic = { kind: 'name' };
    return p(`Prazer, <b>${escapeHtml(nm)}</b>! 🪶 Pronto, guardei seu nome e não esqueço mais.`) +
      p('Eu organizo tarefas, crio códigos, desenho, faço contas, conto piadas e lembro das coisas que você me conta. Escreva <b>ajuda</b> para ver tudo. E aí, como você está?');
  }
  function askName() {
    D.askedName = true; D.expect = askNameExpect;
    V.bard?.set('cheer', 1500);
    return p(pick(['Saudações, viajante! Eu sou o <b>Virgílio</b>, o bardo do virgilio.ia. 🪶', 'Olá! Eu sou o <b>Virgílio</b>, bardo e assistente. 🪶'])) + p('<b>Como posso te chamar?</b>');
  }
  const askNameExpect = (n, t) => { const r = captureName(n, t); if (r) D.topic = 'humor'; return r; };

  V.dialog = { askName, profile: () => profile, history: () => dialog.turns, ctx: D, insultGroup };
})();
