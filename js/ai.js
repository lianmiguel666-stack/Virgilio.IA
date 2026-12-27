/* =========================================================
   virgilio.ia — ligação com o servidor de IA (pasta servidor/)
   Sem servidor o site continua igual, só com as regras.
   ========================================================= */
(() => {
  'use strict';
  const { $, escapeHtml, settings, saveSettings, toast, fetchJson } = V;
  settings.server = settings.server || '';
  settings.model = settings.model || '';
  let ready = false;
  let hasAi = false;
  let turns = [];

  // texto do servidor -> HTML seguro (só negrito, listas e parágrafos)
  function toHtml(text) {
    return escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split(/\n{2,}/)
      .map((b) => `<p>${b.replace(/^- /gm, '• ').replace(/\n/g, '<br>')}</p>`).join('');
  }

  // o servidor aceita 4000 caracteres; não deixa um emoji cortado ao meio
  const cut = (s) => s.slice(0, 4000).replace(/[\uD800-\uDBFF]$/, '');

  function status(msg) { const el = $('#serverStatus'); if (el) el.textContent = msg; }

  async function connect(url) {
    ready = false; hasAi = false; turns = [];
    url = String(url || '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//.test(url)) { status('Desligado. O Virgílio usa só as respostas prontas.'); return false; }
    try {
      const s = await fetchJson(url + '/api/saude', 5000);
      if (s.app !== 'virgilio') throw new Error();
      const models = await fetchJson(url + '/api/modelos', 5000);
      settings.server = url;
      hasAi = !!s.ia;
      const sel = $('#serverModel');
      sel.replaceChildren(new Option('Pessoal (converso sobre tudo)', ''), ...models.map((m) => new Option(m.nome + (m.exemplo ? ' (exemplo)' : ''), m.id)));
      if (!models.some((m) => m.id === settings.model)) settings.model = '';
      sel.value = settings.model;
      saveSettings();
      ready = true;
      status(hasAi ? 'Ligado, com IA.' : 'Ligado sem chave de IA: responde só com os documentos do modelo escolhido.');
      return true;
    } catch { status('Não encontrei o servidor nesse endereço.'); return false; }
  }

  // Devolve HTML, ou '' quando não há resposta (aí o cérebro segue com as regras)
  async function ask(text) {
    if (!ready || (!hasAi && !settings.model)) return '';
    const mine = { role: 'user', content: cut(text) };
    const model = settings.model, before = turns;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 90000);
    try {
      const r = await fetch(settings.server + '/api/conversa', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
        body: JSON.stringify({ modelo: settings.model, mensagens: [...turns, mine] })
      });
      const d = await r.json();
      if (r.status === 429) return `<p>${escapeHtml(d.detail)}</p>`;
      if (!r.ok || !d.resposta) return '';
      // trocou de modelo ou limpou a conversa enquanto esperava: não mistura as duas
      if (settings.model === model && turns === before) turns = [...turns, mine, { role: 'assistant', content: cut(d.resposta) }].slice(-10);
      return toHtml(d.resposta);
    } catch { return ''; } finally { clearTimeout(t); }
  }

  function init() {
    $('#serverUrl').value = settings.server;
    $('#serverConnect').addEventListener('click', async () => {
      const url = $('#serverUrl').value;
      if (!url.trim()) { settings.server = ''; saveSettings(); }
      if (await connect(url)) toast('Servidor ligado');
    });
    $('#serverUrl').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#serverConnect').click(); } });
    $('#serverModel').addEventListener('change', (e) => { settings.model = e.target.value; turns = []; saveSettings(); });
    if (settings.server) connect(settings.server);
    // aberto pelo próprio servidor: liga sozinho
    else if (/^https?:$/.test(location.protocol) && !location.hostname.endsWith('.github.io')) {
      connect(location.origin).then((ok) => { if (ok) $('#serverUrl').value = location.origin; else status('Desligado. O Virgílio usa só as respostas prontas.'); });
    }
  }

  V.ai = { ask, connect, init, forget: () => { turns = []; }, business: () => ready && !!settings.model, personal: () => ready && hasAi && !settings.model };
})();
