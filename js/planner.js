/* =========================================================
   virgilio.ia — planejador do dia por períodos
   - Aprende seus horários livres ("tenho tempo de manhã e à noite",
     "estou livre das 14h às 18h", "à tarde eu trabalho", "acordo às 7h")
   - "organize meu dia" divide as tarefas entre manhã, tarde e noite,
     mostra quanto tempo livre sobra e sugere o que fazer com ele
   - "mova estudar para a noite", "quanto tempo livre eu tenho?"
   Carregar depois de dialogue.js.
   ========================================================= */
(() => {
  'use strict';
  const { normalize, escapeHtml, p, list, pick, settings, store } = V;
  const KEY = 'virgilio.schedule';

  const PERIODS = {
    manha: { label: 'Manhã', icon: '🌅', start: 8 * 60, end: 12 * 60 },
    tarde: { label: 'Tarde', icon: '☀️', start: 13 * 60, end: 18 * 60 },
    noite: { label: 'Noite', icon: '🌙', start: 19 * 60, end: 22 * 60 + 30 }
  };
  const ORDER = ['manha', 'tarde', 'noite'];
  const PREP = { manha: 'de manhã', tarde: 'à tarde', noite: 'à noite' };

  // horários: wake/sleep, períodos ocupados, janelas livres personalizadas
  let sched = Object.assign({ wake: null, sleep: null, busy: [], windows: [] }, store.get(KEY, {}));
  const save = () => store.set(KEY, sched);

  /* ---------- helpers ---------- */
  const clean = (n) => n.replace(/[!?.,;:]+/g, ' ').replace(/\s+/g, ' ').trim();
  const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const dur = (m) => { const h = Math.floor(m / 60), r = m % 60; return h ? `${h}h${r ? String(r).padStart(2, '0') : ''}` : `${r} min`; };
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const periodsIn = (c) => ORDER.filter((k) => new RegExp(k === 'manha' ? '\\b(manhas?|manhazinha|cedo)\\b' : `\\b${k}s?\\b`).test(c));
  const periodOf = (m) => m < 12 * 60 + 30 ? 'manha' : m < 18 * 60 + 30 ? 'tarde' : 'noite';
  const parseHour = (h, mm) => { let v = +h; if (v === 24) v = 0; return v * 60 + (+mm || 0); };
  const first = () => settings.nameKnown && settings.name ? escapeHtml(settings.name.split(' ')[0]) : '';

  // janelas livres do dia (em minutos desde 00:00), por período
  function freeWindows() {
    let wins;
    if (sched.windows.length) {
      wins = sched.windows.map(([s, e]) => ({ s, e }));
    } else {
      wins = ORDER.filter((k) => !sched.busy.includes(k)).map((k) => ({ s: PERIODS[k].start, e: PERIODS[k].end }));
    }
    if (sched.wake != null) wins = wins.map((w) => ({ s: Math.max(w.s, sched.wake + 30), e: w.e }));
    if (sched.sleep != null) wins = wins.map((w) => ({ s: w.s, e: Math.min(w.e, sched.sleep - 30) }));
    // quebra janelas que atravessam períodos (ex.: 10h–15h)
    const out = [];
    wins.forEach((w) => {
      let s = w.s;
      while (s < w.e) {
        const k = periodOf(s);
        const limit = k === 'manha' ? 12 * 60 + 30 : k === 'tarde' ? 18 * 60 + 30 : 24 * 60;
        const e = Math.min(w.e, limit);
        if (e - s >= 10) out.push({ s, e, k });
        s = e;
      }
    });
    return out.sort((a, b) => a.s - b.s);
  }

  function describeSchedule() {
    const wins = freeWindows();
    if (!wins.length) return 'Pelo que você me disse, hoje você não tem tempo livre. 😅';
    const total = wins.reduce((t, w) => t + (w.e - w.s), 0);
    return `Seus horários livres: ${wins.map((w) => `${PERIODS[w.k].icon} ${hhmm(w.s)}–${hhmm(w.e)}`).join(', ')} (${dur(total)} no total).`;
  }

  /* ---------- montar o plano ---------- */
  const CAT_PREF = {
    Estudo: ['manha', 'tarde', 'noite'], Trabalho: ['manha', 'tarde', 'noite'],
    Casa: ['tarde', 'noite', 'manha'], Pessoal: ['noite', 'tarde', 'manha']
  };
  const PR = { high: 0, medium: 1, low: 2 };

  function buildPlan(forTomorrow) {
    const all = V.tasksApi.open();
    let tasks = all.filter((t) => t.today);
    if (!tasks.length) tasks = all;
    tasks = tasks.slice().sort((a, b) => (b.status === 'doing') - (a.status === 'doing') || PR[a.priority] - PR[b.priority] || b.duration - a.duration);

    const now = nowMin() + 5;
    let wins = freeWindows().map((w) => ({ ...w, cur: forTomorrow ? w.s : Math.max(w.s, Math.ceil(now / 5) * 5), items: [] }));
    if (!forTomorrow) wins = wins.filter((w) => w.e - w.cur >= 15);
    const leftover = [];

    tasks.forEach((t) => {
      const pref = t.period ? [t.period] : (t.duration >= 60 && t.category !== 'Pessoal' ? ['manha', 'tarde', 'noite'] : CAT_PREF[t.category] || ORDER);
      const tryIn = (keys) => wins.find((w) => keys.includes(w.k) && w.e - w.cur >= t.duration);
      const w = tryIn(pref) || (!t.period && tryIn(ORDER)) || (t.period && tryIn(ORDER));
      if (!w) { leftover.push(t); return; }
      w.items.push({ t, s: w.cur, e: w.cur + t.duration, moved: t.period && t.period !== w.k });
      w.cur += t.duration + (w.items.length % 3 === 0 ? 15 : 5);
    });
    return { wins, leftover, tasks };
  }

  function renderPlan(forTomorrow) {
    const { wins, leftover, tasks } = buildPlan(forTomorrow);
    if (!tasks.length) return p('Você ainda não tem tarefas. Me diga o que precisa fazer, por exemplo: "preciso estudar matemática 1 hora de manhã" ou "tenho que lavar a roupa à noite".') + p(describeSchedule());
    if (!wins.length) {
      if (!forTomorrow) return p('Os seus horários livres de hoje já passaram. Quer que eu monte o plano de <b>amanhã</b>? É só dizer "organize meu dia de amanhã".');
      return p('Você não me disse nenhum horário livre. Me conte, por exemplo: "tenho tempo de manhã e à noite" ou "estou livre das 14h às 18h".');
    }
    let html = p(`${first() ? first() + ', a' : 'A'}qui está seu ${forTomorrow ? 'plano de amanhã' : 'dia'} dividido por períodos:`);
    let usedTotal = 0, freeTotal = 0;
    ORDER.forEach((k) => {
      const ws = wins.filter((w) => w.k === k);
      if (!ws.length) return;
      const P = PERIODS[k];
      const range = `${hhmm(ws[0].s)}–${hhmm(ws[ws.length - 1].e)}`;
      const items = ws.flatMap((w) => w.items);
      const free = ws.reduce((t, w) => t + Math.max(0, w.e - w.cur), 0);
      usedTotal += items.reduce((t, i) => t + i.t.duration, 0); freeTotal += free;
      html += `<p class="plan-period">${P.icon} ${P.label} <small>${range}</small></p>`;
      html += items.length ? list(items.map((i) => `<b>${hhmm(i.s)}–${hhmm(i.e)}</b> ${escapeHtml(i.t.title)}${i.t.priority === 'high' ? ' 🔥' : ''}${i.moved ? ` <small>(${!forTomorrow && PERIODS[i.t.period].end <= nowMin() ? `a ${PERIODS[i.t.period].label.toLowerCase()} já passou` : 'não coube no período que você pediu'})</small>` : ''}`)) : '';
      html += `<p class="plan-free">${items.length ? (free >= 20 ? `Sobram ${dur(free)} livres.` : 'Período cheio.') : `Livre (${dur(free)}). ${pick(['Bom para descansar ou adiantar algo.', 'Tempo bom para algo que você gosta.'])}`}</p>`;
    });
    if (leftover.length) html += p('⚠️ Não coube ' + (forTomorrow ? 'amanhã' : 'hoje') + ': ' + leftover.map((t) => `<b>${escapeHtml(t.title)}</b> (${dur(t.duration)})`).join(', ') + '. Diga "passa pra amanhã" ou me conte outro horário livre.');
    // dica para usar o tempo que sobra
    const likes = V.dialog?.profile?.().likes || [];
    if (freeTotal >= 45) html += p(`💡 Você tem <b>${dur(freeTotal)}</b> livres além das tarefas. ${likes.length ? `Que tal reservar um tempo para <b>${escapeHtml(pick(likes))}</b>?` : 'Use um pedaço para descansar e outro para algo que te faz crescer (ler, estudar, treinar).'}`);
    html += p(`<small>Foco total: ${dur(usedTotal)}. Pausa de 5 min entre tarefas e 15 min a cada 3. Para mudar: "mova X para a noite", "à tarde eu trabalho", "estou livre das 14h às 17h".</small>`);
    // lembretes no começo de cada período
    const starts = wins.filter((w) => w.items.length).map((w) => w.items[0]);
    if (!forTomorrow && starts.length && V.dialog?.ctx) {
      V.dialog.ctx.expect = (n) => {
        const c = clean(n);
        if (/^(sim|quero|pode|claro|bora|manda|ok|beleza|blz|aham)\b/.test(c)) {
          let k = 0;
          starts.forEach((i) => { const ms = (i.s - nowMin()) * 60000 - 2 * 60000; if (ms > 0) { V.app.addReminder(`Hora de começar: ${i.t.title}`, ms); k++; } });
          return p(k ? `⏰ Pronto! Criei ${k} lembrete${k > 1 ? 's' : ''}, 2 minutos antes de cada período começar. Deixe a página aberta.` : 'Todos os períodos já começaram, então não precisei criar lembretes. Bora começar!');
        }
        if (/^(nao|deixa|agora nao)\b/.test(c)) return p('Beleza, sem lembretes. Qualquer coisa é só chamar.');
        return null;
      };
      html += p('Quer que eu crie um lembrete no começo de cada período?');
    }
    return html;
  }

  /* ---------- habilidades ---------- */
  const SKILLS = [
    {
      name: 'planejar-dia',
      test: (n) => /(organiz|planej|monta|monte|dividi|divida|distribu)\w*\s+(o |meu |minhas |as |a |minha )?(dia|tarefas|rotina|agenda|tempo|semana)|meu dia|cronograma|agenda do dia|plano do dia|gerir (o |meu )?tempo|gerenciar (o |meu )?tempo|nao sei (gerir|organizar|administrar|usar) (o |meu )?tempo/.test(n),
      run: (n) => renderPlan(/amanha/.test(n))
    },
    {
      name: 'tempo-livre-perguntar',
      test: (n) => /(quanto tempo livre|meus horarios|meu tempo livre|quando (eu )?(to|estou) livre|que horas (eu )?(to|estou) livre)/.test(n),
      run: () => p(describeSchedule()) + p('<small>Para mudar: "tenho tempo de manhã e à noite", "estou livre das 14h às 18h", "à tarde eu trabalho", "acordo às 7h", "resetar horários".</small>')
    },
    {
      name: 'horarios-resetar',
      test: (n) => /(resetar|apagar|limpar|zerar|esquecer?) (os |meus )?horarios/.test(n),
      run: () => { sched = { wake: null, sleep: null, busy: [], windows: [] }; save(); return p('Horários zerados. Agora considero manhã (8h–12h), tarde (13h–18h) e noite (19h–22h30) livres.'); }
    },
    {
      name: 'horarios-janela',
      // "estou livre das 14h às 18h", "tenho tempo das 19 as 22 e das 7 as 8"
      test: (n) => /(livre|tempo|disponivel|folga)/.test(n) && /(das?|de)\s+\d{1,2}(?:[:h]\d{2})?\s*h?\s*(?:as|a|ate)\s+\d{1,2}/.test(n),
      run: (n) => {
        const re = /(?:das?|de)\s+(\d{1,2})(?:[:h](\d{2}))?\s*h?(?:oras)?\s*(?:as|a|ate)\s+(\d{1,2})(?:[:h](\d{2}))?/g;
        const add = /tambem|e mais|alem/.test(n);
        const wins = []; let m;
        while ((m = re.exec(n))) { const s = parseHour(m[1], m[2]); let e = parseHour(m[3], m[4]); if (e <= s) e += 12 * 60; if (e > s) wins.push([s, e]); }
        if (!wins.length) return null;
        sched.windows = add ? sched.windows.concat(wins) : wins; save();
        return p(`Anotado! ⏰ ${describeSchedule()}`) + p('Quer que eu organize suas tarefas nesses horários? Diga "organize meu dia".');
      }
    },
    {
      name: 'horarios-periodo',
      // "tenho tempo de manhã e à noite", "só tenho tempo à noite", "à tarde eu trabalho", "de manhã tenho aula"
      test: (n) => {
        const c = clean(n);
        if (!periodsIn(c).length || /^(adicion|preciso|tenho que|tenho de|devo|me lembr|lembre|mova|move|muda|passa)/.test(c)) return false;
        return /(tenho tempo|to livre|estou livre|fico livre|tenho folga|sobra tempo|tenho um tempo|livre (de|pela|a|na))/.test(c)
          || /(trabalho|estudo|tenho aula|faco faculdade|to ocupad|estou ocupad|fico ocupad|nao tenho tempo|nao posso|vou pra escola|vou para a escola|tenho curso|tenho escola)/.test(c);
      },
      run: (n) => {
        const c = clean(n);
        const ps = periodsIn(c);
        const busyPhrase = /(trabalho|estudo|tenho aula|faco faculdade|ocupad|nao tenho tempo|nao posso|escola|curso)/.test(c) && !/(tenho tempo|livre|folga|sobra tempo)/.test(c);
        sched.windows = [];
        if (busyPhrase) {
          sched.busy = Array.from(new Set(sched.busy.concat(ps)));
        } else if (/\b(so|apenas|somente)\b/.test(c) || ps.length < 3) {
          sched.busy = ORDER.filter((k) => !ps.includes(k));
        } else sched.busy = [];
        if (sched.busy.length === 3) sched.busy = [];
        save();
        const free = ORDER.filter((k) => !sched.busy.includes(k));
        return p(`Entendi! Você fica livre ${free.map((k) => PREP[k]).join(' e ')}${sched.busy.length ? ` e ocupado ${sched.busy.map((k) => PREP[k]).join(' e ')}` : ''}. Guardei isso. 🧠`) +
          p('<small>Se quiser horários exatos, diga "estou livre das 19h às 22h".</small>') + p('Quer que eu organize suas tarefas agora? Diga "organize meu dia".');
      }
    },
    {
      name: 'horarios-acordar-dormir',
      test: (n) => /^(eu )?(acordo|levanto|durmo|deito|vou dormir)\s+(as|a|umas|por volta das)\s+\d{1,2}/.test(clean(n)),
      run: (n) => {
        const c = clean(n);
        const m = c.match(/(\d{1,2})(?:[ h:](\d{2}))?/);
        let v = parseHour(m[1], m[2]);
        if (/(durmo|deito|dormir)/.test(c)) { if (v < 12 * 60) v += 24 * 60; sched.sleep = v; } else sched.wake = v;
        save();
        return p(`Anotado: você ${/(durmo|deito|dormir)/.test(c) ? 'dorme' : 'acorda'} por volta das <b>${hhmm(v)}</b>. Vou montar seus planos respeitando isso. 😴`);
      }
    },
    {
      name: 'tarefa-mover-periodo',
      test: (n) => /^(mova|move|mude|muda|passa|passe|coloca|coloque|joga|jogue|deixa|deixe)\s+.+\s+(pra|para|pro|de|a|na|no|à)\s+(a )?(manha|tarde|noite)\b/.test(clean(n)),
      run: (n) => {
        const c = clean(n);
        const m = c.match(/^(?:mova|move|mude|muda|passa|passe|coloca|coloque|joga|jogue|deixa|deixe)\s+(?:a tarefa\s+)?(.+?)\s+(?:pra|para|pro|de|a|na|no|à)\s+(?:a )?(manha|tarde|noite)\b/);
        if (!m) return null;
        const t = V.tasksApi.find(m[1]);
        if (!t) return p(`Não achei a tarefa “${escapeHtml(m[1])}”. Diga "minhas tarefas" para ver a lista.`);
        V.tasksApi.setPeriod(t.id, m[2]);
        return p(`Feito! <b>${escapeHtml(t.title)}</b> agora fica ${PREP[m[2]]}. ${PERIODS[m[2]].icon}`) + p('<small>Diga "organize meu dia" para ver o plano atualizado.</small>');
      }
    },
    {
      name: 'tarefas-amanha',
      test: (n) => /^(passa|passe|joga|jogue|deixa|deixe|empurra)\s+(isso |o resto |as que sobraram |essas )?(pra|para) amanha$/.test(clean(n)),
      run: () => {
        const { leftover } = buildPlan(false);
        if (!leftover.length) return p('Não sobrou nada para amanhã. Está tudo no plano de hoje! 💪');
        leftover.forEach((t) => V.tasksApi.setTomorrow(t.id));
        return p(`Passei para amanhã: ${leftover.map((t) => '<b>' + escapeHtml(t.title) + '</b>').join(', ')}. 📅`);
      }
    }
  ];

  // substitui o "organizar" antigo e entra antes das outras habilidades de tarefas
  const old = V.SKILLS.findIndex((s) => s.name === 'organizar');
  if (old >= 0) V.SKILLS.splice(old, 1);
  const at = V.SKILLS.findIndex((s) => s.name === 'lembrete');
  V.SKILLS.splice(at < 0 ? 0 : at, 0, ...SKILLS);

  V.planner = { buildPlan, renderPlan, freeWindows, schedule: () => sched };
})();
