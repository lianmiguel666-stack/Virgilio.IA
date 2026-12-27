/* =========================================================
   virgilio.ia — Mentor de empreendedores
   - Plano de marketing completo (entrevista rápida de 3 perguntas)
   - Trilha de aulas de empreendedorismo com exercícios
   - Ferramentas: preço de venda, ponto de equilíbrio, análise FOFA,
     pitch, nomes, bio do Instagram, ideias de post, slogan
   Tudo gerado no navegador, sem internet.
   Carregar depois de planner.js.
   ========================================================= */
(() => {
  'use strict';
  const { normalize, escapeHtml, p, list, pick, capitalize, settings, store, fmt } = V;
  const KEY = 'virgilio.business';
  let biz = Object.assign({ name: '', what: '', audience: '', budget: null, goal: '', lesson: 0 }, store.get(KEY, {}));
  const save = () => store.set(KEY, biz);
  const clean = (n) => n.replace(/[!?.,;:]+/g, ' ').replace(/\s+/g, ' ').trim();
  const first = () => settings.nameKnown && settings.name ? escapeHtml(settings.name.split(' ')[0]) : '';
  const ctx = () => V.dialog?.ctx || {};
  const money = (v) => 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const chips = (arr) => `<div class="bubble-actions">${arr.map((t) => `<button type="button" data-chat-send="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('')}</div>`;
  const doc = (md, file) => `<pre hidden>${escapeHtml(md)}</pre><div class="bubble-actions"><button type="button" data-chat-action="copy">Copiar plano</button><button type="button" data-chat-action="download" data-filename="${file}">Baixar ${file}</button></div>`;

  /* ---------- Nichos ---------- */
  const NICHES = [
    { id: 'comida', re: /comida|doce|bolo|brigadeiro|lanche|hamburg|restaurante|marmita|acai|pizza|salgado|confeit|padaria|cafe|food|delivery|cozinha|bebida|drink/,
      label: 'alimentação', channels: ['Instagram (fotos e reels da comida)', 'WhatsApp Business com catálogo e lista de transmissão', 'iFood ou app de delivery da região', 'Google Meu Negócio (aparece no Maps)'],
      content: ['bastidores do preparo', 'antes e depois do prato montado', 'cliente provando (com autorização)', 'promo do dia', 'enquete: qual sabor novo?', 'como é feito em 15 segundos'],
      offers: ['combo do dia', 'frete grátis acima de um valor', 'cartão fidelidade: 10 compras = 1 grátis', 'degustação na vizinhança'] },
    { id: 'moda', re: /roupa|moda|loja|brecho|calcad|tenis|acessorio|bijou|joia|bolsa|camis|vestido|estampa/,
      label: 'moda', channels: ['Instagram (looks, reels e stories com enquete)', 'TikTok (provador e tendências)', 'WhatsApp Business com catálogo', 'Shopee ou Mercado Livre para alcançar o Brasil todo'],
      content: ['3 jeitos de usar a mesma peça', 'provador ao vivo', 'chegou novidade', 'look do dia de cliente', 'combinação por ocasião (trabalho, festa, rolê)', 'bastidores da embalagem'],
      offers: ['leve 3 pague 2', 'primeira compra com 10% off', 'live de lançamento com brinde', 'cupom para quem indicar amiga'] },
    { id: 'beleza', re: /salao|barbear|unha|manicure|estetica|maquiag|cabel|sobrancelha|cilios|beleza|depila|tranca|spa/,
      label: 'beleza', channels: ['Instagram (antes e depois e reels)', 'WhatsApp com agendamento', 'Google Meu Negócio com avaliações', 'Parcerias com lojas do bairro'],
      content: ['antes e depois', 'transformação em reels acelerado', 'dica de cuidado em casa', 'depoimento de cliente', 'tendência da estação', 'agenda da semana com horários livres'],
      offers: ['pacote mensal com desconto', 'traga uma amiga e ganhe 15%', 'horário promocional nos dias fracos', 'cartão fidelidade'] },
    { id: 'servico', re: /consult|freela|design|programa|desenvolv|site|social media|fotograf|video|edicao|marketing|aula|professor|curso|mentoria|contab|advoc|tradu|redacao|agencia/,
      label: 'serviços', channels: ['LinkedIn (autoridade e networking)', 'Instagram com portfólio e conteúdo educativo', 'Indicação de clientes (programa de indicação)', 'Plataformas como Workana e 99Freelas no começo'],
      content: ['caso de sucesso (problema → solução → resultado)', 'dica rápida que resolve uma dor', 'erro comum do seu cliente', 'bastidores de um projeto', 'depoimento em vídeo', 'perguntas frequentes'],
      offers: ['diagnóstico gratuito de 20 min', 'pacote fechado com preço claro', 'desconto para pagamento à vista', 'bônus para quem fecha na primeira reunião'] },
    { id: 'fitness', re: /personal|academia|treino|nutri|fitness|pilates|yoga|crossfit|luta|danca|saude|fisio/,
      label: 'saúde e fitness', channels: ['Instagram (treinos e resultados)', 'TikTok (dicas curtas)', 'WhatsApp com grupo de alunos', 'Parcerias com lojas de suplemento e nutricionistas'],
      content: ['treino de 5 minutos', 'mito ou verdade', 'evolução de aluno (com autorização)', 'receita fit', 'desafio de 7 dias', 'rotina da semana'],
      offers: ['aula experimental grátis', 'desafio de 21 dias com preço especial', 'plano trimestral com desconto', 'indique um amigo e ganhe uma semana'] },
    { id: 'artesanato', re: /artesan|croche|bordado|vela|sabonete|personaliz|presente|caneca|papelaria|arte|quadro|ceramica|resina|lembrancinha/,
      label: 'artesanato e personalizados', channels: ['Instagram e Pinterest (fotos bonitas)', 'Elo7 e Shopee', 'Feiras locais', 'WhatsApp com catálogo'],
      content: ['processo de criação em timelapse', 'peça personalizada para cliente', 'ideias de presente por data', 'embalagem caprichada', 'materiais que eu uso', 'encomendas da semana'],
      offers: ['kit presente', 'personalização grátis no primeiro pedido', 'pré-venda de datas comemorativas', 'frete grátis acima de um valor'] },
    { id: 'pet', re: /pet|cachorr|gato|banho e tosa|racao|veterin|adestr/,
      label: 'pet', channels: ['Instagram (fotos dos pets atendidos)', 'WhatsApp com agendamento', 'Google Meu Negócio', 'Parceria com veterinários'],
      content: ['pet do dia', 'antes e depois do banho', 'dica de cuidado', 'mito ou verdade sobre pets', 'aniversário de cliente pet', 'bastidores'],
      offers: ['pacote de 4 banhos', 'leva e traz grátis', 'brinde no aniversário do pet', 'indicação premiada'] },
    { id: 'tech', re: /app|aplicativo|software|saas|startup|jogo|game|plataforma|ia\b|inteligencia artificial|bot/,
      label: 'tecnologia', channels: ['Landing page com lista de espera', 'LinkedIn e comunidades (Reddit, Discord, grupos)', 'Conteúdo no YouTube/TikTok mostrando o produto', 'Product Hunt e grupos de nicho'],
      content: ['demo de 30 segundos', 'como resolvemos o problema X', 'bastidores do desenvolvimento', 'feedback de usuário', 'comparação antes/depois de usar', 'novidades da versão'],
      offers: ['teste grátis de 7 dias', 'plano vitalício para os primeiros 100', 'desconto anual', 'indicação com mês grátis'] }
  ];
  const GENERIC = { id: 'geral', label: 'negócio local', channels: ['Instagram', 'WhatsApp Business', 'Google Meu Negócio', 'Indicação de clientes'],
    content: ['bastidores', 'depoimento de cliente', 'dica útil', 'produto/serviço em destaque', 'perguntas frequentes', 'oferta da semana'],
    offers: ['desconto na primeira compra', 'programa de indicação', 'kit/combinação com preço especial', 'brinde surpresa'] };
  const nicheOf = (txt) => NICHES.find((x) => x.re.test(normalize(txt))) || GENERIC;

  /* ---------- Plano de marketing ---------- */
  function marketingPlan() {
    const N = nicheOf(biz.what);
    const what = biz.what || 'seu negócio';
    const aud = (biz.audience || '').trim() || 'pessoas da sua região que precisam do que você vende';
    const budget = biz.budget;
    const W = escapeHtml(what), A = escapeHtml(aud);
    const paid = budget == null ? null : budget < 100 ? 0 : budget < 500 ? 0.5 : 0.6;
    const split = budget == null ? null : budget < 100
      ? [['Conteúdo orgânico e parcerias (sem gastar)', 1]]
      : [['Anúncios (Instagram/Facebook ou Google)', paid], ['Conteúdo (fotos, vídeos, design)', 0.2], ['Brindes, amostras e indicação', 0.15], ['Reserva para testar coisas novas', 1 - paid - 0.35]];
    const days = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
    const cal = days.map((d, i) => `${d}: ${i === 6 ? 'descanso ou stories leves' : N.content[i % N.content.length]}`);

    const sections = [
      ['🎯 Posicionamento', [`Para <b>${A}</b>, ${W} é a escolha certa porque [seu diferencial: qualidade, preço, rapidez, atendimento].`, 'Escreva esse diferencial em uma frase e use em tudo: bio, posts, atendimento.']],
      ['👤 Seu cliente ideal (persona)', [`Quem é: ${A}.`, 'Descubra: idade, onde passa tempo online, o que mais incomoda, o que faz comprar.', 'Exercício: converse com 5 clientes e pergunte "por que você comprou de mim?".']],
      ['🧲 Funil de vendas', ['<b>Atrair:</b> conteúdo e anúncios que fazem a pessoa te conhecer.', '<b>Engajar:</b> stories, enquetes e respostas rápidas no direct.', `<b>Converter:</b> oferta clara, por exemplo: ${N.offers[0]}.`, `<b>Fidelizar:</b> ${N.offers[2] || N.offers[1]}, e pedir avaliação.`]],
      ['📣 Canais principais', N.channels],
      ['🗓️ Calendário de conteúdo da semana', cal],
      ['🎁 Ofertas para testar', N.offers],
      ...(split ? [[`💰 Orçamento de ${money(budget)} por mês`, split.map(([k, v]) => `${k}: <b>${budget < 100 ? 'R$ 0' : money(budget * v)}</b>${budget < 100 ? '' : ` (${Math.round(v * 100)}%)`}`).concat(budget < 100 ? ['Com pouco dinheiro, foque em conteúdo diário, parcerias e indicação. Quando faturar mais, invista 5 a 10% em anúncios.'] : [])]] : []),
      ['📊 Métricas para acompanhar', ['Alcance e novos seguidores por semana', 'Mensagens recebidas no direct/WhatsApp', 'Taxa de conversão: vendas ÷ conversas', 'Ticket médio: faturamento ÷ número de vendas', 'Clientes que voltaram a comprar']],
      ['🚀 Plano de 30 dias', ['<b>Semana 1:</b> arrume a vitrine: bio, foto de perfil, destaques, catálogo no WhatsApp, Google Meu Negócio.', '<b>Semana 2:</b> poste todo dia seguindo o calendário e responda tudo em até 1 hora.', `<b>Semana 3:</b> lance a oferta "${N.offers[0]}" e peça indicação para cada cliente.`, '<b>Semana 4:</b> veja as métricas, repita o que funcionou e corte o que não deu resultado.']]
    ];
    const html = p(`📈 <b>Plano de marketing: ${W}</b>${first() ? ` (feito para ${first()})` : ''}`) + p(`<small>Nicho identificado: ${N.label}.</small>`) +
      sections.map(([t, items]) => p(`<b>${t}</b>`) + list(items)).join('');
    const md = `# Plano de marketing: ${what}\n\nPúblico: ${aud}\n${budget != null ? `Orçamento: ${money(budget)}/mês\n` : ''}\n` +
      sections.map(([t, items]) => `## ${t}\n` + items.map((i) => '- ' + i.replace(/<[^>]+>/g, '')).join('\n')).join('\n\n') + '\n\nGerado pelo virgilio.ia';
    return html + doc(md, 'plano-de-marketing.md') + p('Quer mais? Peça "ideias de post", "bio para instagram", "pitch", "análise FOFA" ou "calcular preço".');
  }

  // Durante a entrevista: "cancelar" encerra e um pedido novo é atendido (null = segue para o cérebro)
  const QUIT = /^(cancela\w*|cancele|sair|pare|para|parar|chega|desisto|esquece|deixa( pra la)?|nao quero( mais)?)$/;
  const REQUEST = /^(cri[ea]r?|ger[ea]r?|faca|adicion\w*|(me )?(lembr|avis)\w*|quantos?|quais|qual|o que|que (horas|dia)|quem (e|foi)|como|onde|quando|por que|resolva|toque|conte|abra|mostre|traduz\w*|ajuda|modo|ative|desativ\w*|ligar|desligar|timer|clima|iniciar|organize|minhas (tarefas|notas)|apague|preciso|tenho que|jogue|sorteie|nota)\b/;
  function interview(answer) {
    return (n, t) => {
      const c = normalize(clean(t));
      if (QUIT.test(c)) return p('Beleza, parei por aqui. Quando quiser continuar, diga "monte um plano de marketing".');
      if (REQUEST.test(c) || /\?\s*$/.test(t) || /^[\d\s.,]+[-+*/x][\d\s.,+*/x-]+$/.test(c)) return null;
      return answer(n, t);
    };
  }
  const HUNDREDS = { cem: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900 };
  // "R$ 1.500,00", "2 mil", "quinhentos" -> número; null se não achar
  function parseMoney(n) {
    const m = n.match(/\d[\d.,]*/);
    const word = n.split(/[^a-z]+/).find((w) => w in HUNDREDS);
    const base = m ? num(m[0]) : word ? HUNDREDS[word] : null;
    if (/\bmil\b/.test(n)) return (base ?? (V.parseNum((n.match(/([a-z]+)\s+mil\b/) || [])[1]) || 1)) * 1000;
    if (base != null) return base;
    return /\b(zero|nada|nenhum|sem (verba|dinheiro))\b/.test(n) ? 0 : null;
  }

  // entrevista rápida: negócio → público → orçamento
  function askNext() {
    const c = ctx();
    if (!biz.what) {
      c.expect = interview((n, t) => { const v = clean(t); if (v.length < 2 || /^(nao sei|sei la|pular)$/.test(normalize(v))) return null; biz.what = v.replace(/^(eu )?(tenho|vendo|faco|trabalho com|sou)\s+(uma?\s+)?/i, ''); save(); return askNext(); });
      return p('Bora montar seu plano de marketing! 📈 São 3 perguntas rápidas.') + p('<b>1. O que você vende ou qual é o seu negócio?</b> (ex.: "brigadeiros gourmet", "loja de roupas femininas", "serviço de design")');
    }
    if (!biz.audience) { // ' ' = pulou
      c.expect = interview((n, t) => { biz.audience = /^(nao sei|sei la|pular|tanto faz)/.test(normalize(t)) ? '' : clean(t); biz.audience = biz.audience || ' '; save(); return askNext(); });
      return p(`Anotado: <b>${escapeHtml(biz.what)}</b>.`) + p('<b>2. Quem é o seu cliente?</b> (ex.: "mulheres de 20 a 35 anos do meu bairro", "pequenas empresas"). Se não souber, diga "pular".') + chips(['pular']);
    }
    if (biz.budget == null) {
      c.expect = interview((n) => {
        if (/(nao sei|sei la|pular|tanto faz)/.test(n)) return marketingPlan(); // plano sem a divisão do orçamento
        const value = parseMoney(n);
        if (value == null) { const again = askNext(); return p('Não entendi o valor. Pode escrever só o número?') + again; }
        biz.budget = value; save(); return marketingPlan();
      });
      return p('<b>3. Quanto você pode investir em marketing por mês?</b> (ex.: "200", ou "0" se não tiver verba agora)') + chips(['0', '100', '300', '1000']);
    }
    return marketingPlan();
  }

  /* ---------- Trilha de aulas ---------- */
  const LESSONS = [
    ['Ideia e problema', 'Todo negócio resolve um problema. Quanto maior a dor do cliente, mais fácil vender.', ['Liste 3 problemas que seu cliente tem.', 'Escolha o que ele mais pagaria para resolver.', 'Pergunte a 5 pessoas se elas pagariam pela sua solução.'], 'Escreva: "Eu ajudo [quem] a [resultado] sem [dor]."'],
    ['Cliente ideal (persona)', 'Quem tenta vender para todo mundo não vende para ninguém. Defina para quem você fala.', ['Idade, cidade, renda e rotina.', 'Onde passa tempo: Instagram, TikTok, LinkedIn, WhatsApp?', 'O que impede a compra: preço, confiança, tempo?'], 'Descreva seu cliente como se fosse um amigo: nome, idade e o que ele quer.'],
    ['Proposta de valor', 'É a frase que explica por que comprar de você e não do concorrente.', ['O que você entrega de resultado.', 'O que te diferencia (rapidez, qualidade, atendimento, preço).', 'Prova: depoimentos, números, antes e depois.'], 'Diga "proposta de valor para [seu negócio]" que eu te dou modelos.'],
    ['Preço certo', 'Preço não é chute: é custo + despesas + lucro, e precisa caber no bolso do cliente.', ['Some o custo de cada unidade (material, embalagem, taxa).', 'Divida as despesas fixas do mês pelas vendas esperadas.', 'Adicione a margem de lucro (geralmente 20% a 50%).'], 'Use: "calcular preço custo 15 margem 40%".'],
    ['Marketing de conteúdo', 'Conteúdo bom faz o cliente confiar antes mesmo de comprar.', ['Regra 80/20: 80% conteúdo útil ou divertido, 20% venda.', 'Poste com frequência (constância vence perfeição).', 'Use reels curtos e stories todo dia.'], 'Peça "ideias de post para [seu negócio]".'],
    ['Funil de vendas', 'O caminho do cliente: conhecer → se interessar → comprar → voltar.', ['Topo: conteúdo que atrai.', 'Meio: prova social, dúvidas respondidas.', 'Fundo: oferta clara com prazo.', 'Pós-venda: agradecer e pedir indicação.'], 'Desenhe as 4 etapas do seu negócio e o que você faz em cada uma.'],
    ['Vendas e atendimento', 'Quem responde rápido vende mais. Atendimento é marketing.', ['Responda em até 1 hora.', 'Faça perguntas antes de oferecer.', 'Dê 2 opções em vez de 1 (ex.: kit P ou kit M).', 'Sempre termine com uma próxima ação.'], 'Crie uma mensagem padrão de boas-vindas para o WhatsApp.'],
    ['Finanças básicas', 'Faturamento não é lucro. Separe o dinheiro da empresa do seu.', ['Anote toda entrada e saída (fluxo de caixa).', 'Tenha uma conta só da empresa.', 'Defina um pró-labore (seu "salário").', 'Calcule o ponto de equilíbrio.'], 'Use: "ponto de equilíbrio custos fixos 2000 preço 50 custo 20".'],
    ['Formalização', 'Ser formal abre portas: nota fiscal, CNPJ, conta PJ e vendas para empresas.', ['No Brasil, muita gente começa como MEI (faturamento anual até o limite vigente, confira no gov.br).', 'O MEI paga uma taxa mensal fixa (DAS).', 'Abertura gratuita pelo portal gov.br.'], 'Pesquise se sua atividade pode ser MEI no Portal do Empreendedor.'],
    ['Crescer e escalar', 'Crescer é repetir o que dá certo, com processos e números.', ['Documente como você faz cada tarefa.', 'Invista em anúncios só no que já vende bem.', 'Fidelize: é mais barato vender de novo para quem já comprou.', 'Revise métricas todo mês.'], 'Escolha uma meta de 90 dias (ex.: 30 clientes novos) e peça "organize meu dia" para encaixar as tarefas.']
  ];
  function lessonHtml(i) {
    const [t, intro, steps, ex] = LESSONS[i];
    biz.lesson = i; save();
    return p(`🎓 <b>Aula ${i + 1} de ${LESSONS.length}: ${t}</b>`) + p(intro) + list(steps) + p(`✍️ <b>Exercício:</b> ${ex}`) +
      chips([i + 1 < LESSONS.length ? 'próxima aula' : 'trilha do empreendedor', 'montar plano de marketing']);
  }

  /* ---------- Ferramentas ---------- */
  const num = V.parseNum;
  const subject = (n, re) => { const m = n.match(re); return m ? m[m.length - 1].trim() : (biz.what || ''); };

  const SKILLS = [
    {
      name: 'negocio-plano-marketing',
      test: (n) => /(plano|esquema|estrategia|planejamento|estrategias?)\s+de\s+(marketing|divulgacao|vendas)|como (divulgar|vender mais|anunciar|fazer marketing)|marketing (pro|para o|para a|pra) (meu|minha)/.test(n),
      run: (n, text) => {
        const m = clean(text).match(/(?:para|pra|pro)\s+(?:a |o )?(?:minha|meu|uma|um)?\s*(.{3,60})$/i);
        const fresh = /(novo|outro|refazer|do zero)/.test(n);
        if (m && !/marketing|divulga|vendas?$/i.test(m[1])) {
          const w = m[1].replace(/^(empresa|neg[oó]cio)\s+de\s+/i, '');
          if (normalize(w) !== normalize(biz.what)) { biz.what = w; biz.audience = ''; biz.budget = null; }
        } else if (fresh) { biz.what = ''; biz.audience = ''; biz.budget = null; }
        save();
        return askNext();
      }
    },
    {
      name: 'negocio-trilha',
      test: (n) => /(trilha|curso|aulas?|me ensin\w*|ensina\w*|aprender)\b.*(empreend|negocio|marketing|vender|vendas)|(empreendedorismo|trilha do empreendedor)/.test(n) && !/proxima/.test(n),
      run: () => p(`🎓 <b>Trilha do Empreendedor</b>${first() ? `, ${first()}` : ''}: 10 aulas curtas, cada uma com um exercício prático.`) +
        list(LESSONS.map(([t], i) => `${i + 1}. ${t}${i < biz.lesson ? ' ✓' : ''}`), false) +
        p('Diga "aula 1" (ou o número que quiser) para começar, e "próxima aula" para seguir.') + chips(['aula ' + (biz.lesson + 1), 'montar plano de marketing'])
    },
    {
      name: 'negocio-aula',
      test: (n) => /^(aula|licao)\s*(\d{1,2})$|^proxima (aula|licao)$/.test(clean(n)),
      run: (n) => {
        const m = clean(n).match(/(\d{1,2})/);
        let i = m ? +m[1] - 1 : biz.lesson + 1;
        if (i >= LESSONS.length) return p('🏆 Você terminou a trilha inteira! Agora é colocar em prática. Quer montar seu plano de marketing?') + chips(['montar plano de marketing']);
        return lessonHtml(Math.max(0, i));
      }
    },
    {
      name: 'negocio-conceito',
      test: (n) => /^(o que (e|sao|significa)|explique|me explica|como (funciona|fazer|faco|montar|criar))\s+(um |uma |o |a )?(funil|persona|proposta de valor|ticket medio|fluxo de caixa|ponto de equilibrio|pro-?labore|mei|analise swot|swot|fofa|pitch|cac|roi|kpi|marketing digital|trafego pago|branding|marca|precificacao|preco de venda|markup|margem de lucro|nicho|copy|copywriting|engajamento|lead)\b/.test(clean(n)),
      run: (n) => {
        const c = clean(n);
        const D = {
          'funil': 'O <b>funil de vendas</b> é o caminho do cliente: conhecer → se interessar → comprar → voltar. Em cada etapa você usa uma ação diferente (conteúdo, prova social, oferta, pós-venda).',
          'persona': 'A <b>persona</b> é o retrato do seu cliente ideal: idade, rotina, desejos e medos. Ela guia o que você posta e como você fala.',
          'proposta de valor': 'A <b>proposta de valor</b> é a promessa que explica por que comprar de você. Modelo: "Eu ajudo [quem] a [resultado] sem [dor]."',
          'ticket medio': 'O <b>ticket médio</b> é quanto cada cliente gasta em média: faturamento ÷ número de vendas. Aumente com combos e "leve mais um".',
          'fluxo de caixa': 'O <b>fluxo de caixa</b> é o registro de tudo que entra e sai. Faça uma planilha com data, descrição, entrada, saída e saldo.',
          'ponto de equilibrio': 'O <b>ponto de equilíbrio</b> é quanto você precisa vender para não ter prejuízo: custos fixos ÷ (preço − custo variável). Use: "ponto de equilíbrio custos fixos 2000 preço 50 custo 20".',
          'pro-labore': 'O <b>pró-labore</b> é o "salário" do dono. Defina um valor fixo e não misture com o dinheiro da empresa.',
          'prolabore': 'O <b>pró-labore</b> é o "salário" do dono. Defina um valor fixo e não misture com o dinheiro da empresa.',
          'mei': 'O <b>MEI</b> (Microempreendedor Individual) é o jeito mais simples de formalizar no Brasil: CNPJ, nota fiscal e uma taxa mensal fixa (DAS). Confira limites e atividades permitidas no portal gov.br.',
          'swot': 'A <b>análise SWOT/FOFA</b> lista Forças, Oportunidades, Fraquezas e Ameaças do negócio. Diga "análise FOFA para [seu negócio]" que eu monto uma base.',
          'fofa': 'A <b>análise FOFA</b> lista Forças, Oportunidades, Fraquezas e Ameaças do negócio. Diga "análise FOFA para [seu negócio]" que eu monto uma base.',
          'pitch': 'O <b>pitch</b> é uma apresentação curta (30 a 60 s) do seu negócio: problema, solução, para quem, diferencial e chamada para ação. Peça "pitch para [seu negócio]".',
          'cac': 'O <b>CAC</b> (custo de aquisição de cliente) é quanto você gasta em marketing para ganhar 1 cliente: investimento ÷ clientes novos.',
          'roi': 'O <b>ROI</b> mede o retorno: (lucro gerado − investimento) ÷ investimento × 100%.',
          'kpi': '<b>KPI</b> é um indicador-chave: o número que mostra se você está indo bem (vendas, conversão, clientes que voltam).',
          'marketing digital': '<b>Marketing digital</b> é divulgar e vender pela internet: redes sociais, WhatsApp, Google, anúncios e e-mail.',
          'trafego pago': '<b>Tráfego pago</b> são os anúncios (Instagram, Facebook, Google, TikTok). Comece com pouco, teste 2 ou 3 anúncios e mantenha o que dá mais mensagens ou vendas.',
          'branding': '<b>Branding</b> é a gestão da marca: nome, visual, tom de voz e a sensação que você deixa no cliente.',
          'marca': 'A <b>marca</b> é como as pessoas lembram de você: nome, logo, cores, jeito de falar e a experiência de compra.',
          'precificacao': 'A <b>precificação</b> soma custo, despesas e lucro. Use "calcular preço custo 15 margem 40%".',
          'preco de venda': 'O <b>preço de venda</b> cobre custos, despesas e lucro. Use "calcular preço custo 15 margem 40%".',
          'markup': 'O <b>markup</b> é o número que multiplica o custo para chegar ao preço. Markup = 1 ÷ (1 − margem).',
          'margem de lucro': 'A <b>margem de lucro</b> é quanto sobra de cada venda: (preço − custo) ÷ preço.',
          'nicho': '<b>Nicho</b> é um grupo específico de clientes. Ser específico (ex.: "bolos para festa infantil") vende mais do que ser genérico.',
          'copy': '<b>Copy</b> é o texto que vende: chama atenção, mostra o benefício, prova e chama para a ação.',
          'copywriting': '<b>Copywriting</b> é escrever para vender: atenção, interesse, desejo e ação (AIDA).',
          'engajamento': '<b>Engajamento</b> são curtidas, comentários, salvamentos e compartilhamentos. Faça perguntas e enquetes para aumentar.',
          'lead': '<b>Lead</b> é um possível cliente que deixou contato (ex.: mandou mensagem ou entrou na lista).',
          'analise swot': 'A <b>análise SWOT/FOFA</b> lista Forças, Oportunidades, Fraquezas e Ameaças. Diga "análise FOFA para [seu negócio]".'
        };
        const key = Object.keys(D).sort((a, b) => b.length - a.length).find((k) => c.includes(k));
        return key ? p(D[key]) + p('<small>Quer aprender tudo em ordem? Diga "trilha do empreendedor".</small>') : null;
      }
    },
    {
      name: 'negocio-preco',
      test: (n) => /(calcul\w*|qual|defin\w*|precific\w*)\s+(o\s+)?(meu\s+)?preco|preco de venda|markup/.test(n) && /custo/.test(n),
      run: (n) => {
        const c = n.replace(/r\$\s*/g, '');
        const cost = num((c.match(/custo\w*\s*(?:de|e|=)?\s*([\d.,]+)/) || [])[1]);
        const margin = num((c.match(/(?:margem|lucro)\w*\s*(?:de|e|=)?\s*([\d.,]+)/) || [])[1] || 40);
        const fees = num((c.match(/(?:taxa|imposto|impostos)\w*\s*(?:de|e|=)?\s*([\d.,]+)/) || [])[1] || 0);
        if (!cost) return p('Me diga o custo: "calcular preço custo 15 margem 40%". Pode incluir "taxa 6%" (maquininha, impostos).');
        const den = 1 - (margin + fees) / 100;
        if (den <= 0) return p('Margem + taxas passaram de 100%. Use uma margem menor.');
        const price = cost / den;
        return p(`💲 <b>Preço sugerido: ${money(price)}</b>`) + list([`Custo: ${money(cost)}`, `Margem de lucro: ${fmt(margin)}% (${money(price * margin / 100)} por venda)`, ...(fees ? [`Taxas/impostos: ${fmt(fees)}% (${money(price * fees / 100)})`] : []), `Markup: ${fmt(1 / den, 2)}× o custo`]) +
          p(`<small>Dica: compare com a concorrência. Se ficar caro, reduza custo ou crie um kit; se ficar barato, ${pick(['valorize a embalagem e o atendimento', 'você pode subir a margem'])}. Um preço "quebrado" como ${money(Math.ceil(price) - 0.1)} costuma vender melhor.</small>`);
      }
    },
    {
      name: 'negocio-equilibrio',
      test: (n) => /ponto de equilibrio/.test(n) && /\d/.test(n),
      run: (n) => {
        const c = n.replace(/r\$\s*/g, '');
        const fixed = num((c.match(/(?:custos? fixos?|despesas?)\s*(?:de|e|=)?\s*([\d.,]+)/) || [])[1]);
        const price = num((c.match(/preco\s*(?:de|e|=)?\s*([\d.,]+)/) || [])[1]);
        const varc = num((c.match(/custo(?:\s+variavel)?\s*(?:de|e|=)?\s*([\d.,]+)/) || [])[1] || 0);
        if (!fixed || !price) return p('Use assim: "ponto de equilíbrio custos fixos 2000 preço 50 custo 20".');
        const mc = price - varc;
        if (mc <= 0) return p('O preço está menor ou igual ao custo. Assim você nunca empata. Aumente o preço!');
        const qty = Math.ceil(fixed / mc);
        return p(`⚖️ Você precisa vender <b>${qty} unidades por mês</b> (≈ ${Math.ceil(qty / 26)} por dia útil) para empatar.`) + list([`Faturamento no ponto de equilíbrio: ${money(qty * price)}`, `Cada venda contribui com ${money(mc)} para pagar os custos fixos`, 'A partir da venda seguinte, é lucro. 💰']);
      }
    },
    {
      name: 'negocio-fofa',
      test: (n) => /(analise\s+)?(swot|fofa)\b/.test(n) && /(para|pra|do|da|de|faca|faz|monte|crie)/.test(n),
      run: (n) => {
        const s = subject(n, /(?:para|pra|do|da|de)\s+(?:minha|meu|uma|um|a|o)?\s*(.+)$/);
        const N = nicheOf(s);
        return p(`🧭 <b>Análise FOFA: ${escapeHtml(s || 'seu negócio')}</b> (base para você ajustar)`) +
          p('<b>💪 Forças</b>') + list(['Atendimento próximo e personalizado', 'Custo baixo para começar', 'Você conhece bem o produto/serviço']) +
          p('<b>🌱 Oportunidades</b>') + list([`Crescimento de vendas pelo ${N.channels[0].split(' (')[0]}`, 'Clientes procurando opções locais e confiáveis', 'Parcerias com negócios vizinhos']) +
          p('<b>⚠️ Fraquezas</b>') + list(['Pouca verba para anúncios', 'Marca ainda pouco conhecida', 'Dono faz tudo sozinho (tempo curto)']) +
          p('<b>🌪️ Ameaças</b>') + list(['Concorrentes maiores com preço menor', 'Mudanças nos algoritmos das redes', 'Variação de custo dos insumos']) +
          p('<small>Use as forças para aproveitar oportunidades e crie um plano para cada fraqueza. Diga "organize meu dia" para encaixar as ações.</small>');
      }
    },
    {
      name: 'negocio-pitch',
      test: (n) => /\bpitch\b|apresentacao (do|da|de) (meu|minha)? ?(negocio|empresa|produto)/.test(n),
      run: (n) => {
        const s = subject(n, /(?:para|pra|do|da|de)\s+(?:minha|meu|uma|um|a|o)?\s*(.+)$/) || 'meu negócio';
        const S = escapeHtml(s);
        const aud = normalize(s) === normalize(biz.what) && biz.audience.trim() ? biz.audience.trim() : 'quem quer qualidade sem complicação';
        const txt = `Você já perdeu tempo procurando ${s} de confiança? Com a gente isso acabou. Nosso negócio de ${s} atende ${aud}, com [seu diferencial: rapidez, qualidade, preço justo]. Nossos clientes [resultado ou depoimento real]. Quer experimentar? Me chama no direct que eu te explico tudo.`;
        return p(`🎤 <b>Pitch de 30 segundos: ${S}</b>`) + p(escapeHtml(txt)) + p('<small>Estrutura: problema → solução → para quem → diferencial → prova → chamada para ação. Troque os colchetes pelos seus dados e treine em voz alta.</small>') + doc(txt, 'pitch.txt');
      }
    },
    {
      name: 'negocio-nomes',
      test: (n) => /(nomes?|nome bom)\s+(para|pra|pro)\s+(minha|meu|uma|um)?\s*(empresa|negocio|loja|marca|perfil|projeto|startup)/.test(n),
      run: (n) => {
        const s = subject(n, /(?:empresa|negocio|loja|marca|perfil|projeto|startup)\s+(?:de|do|da)\s+(.+)$/) || 'negócio';
        const root = capitalize(normalize(s).split(' ').filter((w) => w.length > 2).pop() || 'Marca');
        const names = [`${root} & Cia`, `Casa ${root}`, `${root} Lab`, `Bendito ${root}`, `${root} da Vila`, `Mundo ${root}`, `${root}ê`, `Nossa ${root}`, `${root} Prime`, `Ateliê ${root}`];
        return p(`💡 <b>Ideias de nome</b> para ${escapeHtml(s)}:`) + list(names.map(escapeHtml)) + p('<small>Antes de escolher: veja se o @ está livre no Instagram, se o domínio .com.br está livre e pesquise a marca no site do INPI.</small>');
      }
    },
    {
      name: 'negocio-bio',
      test: (n) => /\bbio\b/.test(n) && /(instagram|insta|perfil|tiktok)/.test(n),
      run: (n) => {
        const s = subject(n, /(?:para|pra|da|do|de)\s+(?:minha|meu|uma|um|a|o)\s+(.+)$/) || biz.what || 'seu negócio';
        const N = nicheOf(s);
        const bios = [`✨ ${capitalize(s)} com carinho em cada detalhe\n📍 [sua cidade]\n🚚 Entregamos na região\n👇 Peça pelo WhatsApp`, `${capitalize(s)} que resolve sua vida 💙\n⭐ +[X] clientes felizes\n🎁 ${capitalize(N.offers[0])}\n👇 Agende/peça aqui`, `Você merece ${s} de qualidade.\n✅ [diferencial 1] ✅ [diferencial 2]\n📲 Chama no direct!`];
        return p('📱 <b>3 opções de bio</b> (até 150 caracteres):') + bios.map((b) => `<pre>${escapeHtml(b)}</pre>`).join('') + p('<small>Use emojis como marcadores, diga o que você faz, onde e como comprar. Coloque o link do WhatsApp na bio.</small>');
      }
    },
    {
      name: 'negocio-posts',
      test: (n) => /(ideias?|sugest\w*|o que postar|conteudos?|posts?)\b.*(post|postar|conteudo|instagram|tiktok|reels|stories|rede)/.test(n) || /^o que (eu )?posto/.test(n),
      run: (n) => {
        const s = subject(n, /(?:para|pra|da|do|de)\s+(?:minha|meu|uma|um|a|o)\s+(.+)$/) || biz.what;
        const N = nicheOf(s || '');
        const hooks = ['Ninguém te conta isso...', 'Pare de cometer esse erro!', '3 coisas que você precisa saber', 'O segredo por trás disso', 'Você sabia que...?', 'Antes de comprar, veja isso'];
        const ideas = N.content.map((c, i) => `<b>${capitalize(c)}</b>: abra com "${hooks[i % hooks.length]}"`);
        return p(`📸 <b>Ideias de post${s ? ' para ' + escapeHtml(s) : ''}</b>`) + list(ideas) + p('<small>Formato que mais alcança hoje: reels de 7 a 20 segundos com texto na tela. Poste e responda os comentários na primeira hora.</small>');
      }
    },
    {
      name: 'negocio-slogan',
      test: (n) => /\bslogan\b|frase (de efeito|para (minha|meu))/.test(n),
      run: (n) => {
        const s = subject(n, /(?:para|pra|da|do|de)\s+(?:minha|meu|uma|um|a|o)?\s*(.+)$/) || 'seu negócio';
        const S = capitalize(s);
        return p(`🏷️ <b>Slogans</b> para ${escapeHtml(s)}:`) + list([`${S} do jeito que você merece.`, `${S} nota 10 na cidade.`, `${S} que dá orgulho de indicar.`, `Simples, rápido e do seu jeito.`, `Qualidade que você sente.`, `Mais que ${s}, uma experiência.`].map(escapeHtml));
      }
    },
    {
      name: 'negocio-primeiros-clientes',
      test: (n) => /(primeiros? clientes?|conseguir clientes?|achar clientes?|como (vender|conseguir vendas)|nao (to|estou) vendendo|vendas (fracas|paradas|baixas))/.test(n),
      run: () => p('🔥 <b>Como conseguir os primeiros clientes</b>') + list([
        'Avise sua rede: mande mensagem individual (não em massa) para 20 conhecidos contando o que você faz.',
        'Ofereça uma condição de lançamento para os 10 primeiros em troca de depoimento.',
        'Poste todo dia por 30 dias mostrando bastidores e resultados.',
        'Cadastre-se no Google Meu Negócio e peça avaliações.',
        'Faça parceria com 2 negócios que atendem o mesmo público (sem ser concorrentes).',
        'Peça indicação para cada cliente satisfeito, com um benefício para quem indica.'
      ]) + chips(['montar plano de marketing', 'trilha do empreendedor'])
    }
  ];

  const at = V.SKILLS.findIndex((s) => s.name === 'lembrete');
  V.SKILLS.splice(at < 0 ? 0 : at, 0, ...SKILLS);
  V.business = { state: () => biz, marketingPlan };
})();
