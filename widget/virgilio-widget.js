/* Virgílio para colocar em qualquer site:
   <script src="https://SEU-SERVIDOR/widget/virgilio-widget.js" data-modelo="santa-co" data-cor="#4f5b3a" defer></script> */
(() => {
  'use strict';
  const tag = document.currentScript;
  const servidor = (tag.dataset.servidor || new URL(tag.src).origin).replace(/\/$/, '');
  const modelo = tag.dataset.modelo || '';
  const cor = /^#[0-9a-f]{3,8}$/i.test(tag.dataset.cor || '') ? tag.dataset.cor : '#2456d6';
  const conversa = [];
  let ocupado = false;

  const base = document.createElement('div');
  const raiz = base.attachShadow({ mode: 'open' });
  raiz.innerHTML = `<style>
    :host{all:initial}
    *{box-sizing:border-box;font-family:system-ui,sans-serif}
    .abrir{position:fixed;right:16px;bottom:16px;z-index:99999;border:0;border-radius:28px;padding:14px 20px;background:${cor};color:#fff;font-size:16px;font-weight:600;cursor:pointer;box-shadow:0 6px 20px #0004}
    .caixa{position:fixed;right:16px;bottom:16px;z-index:99999;width:min(370px,calc(100vw - 32px));height:min(540px,calc(100dvh - 32px));display:flex;flex-direction:column;background:#fff;color:#1b1e25;border-radius:16px;overflow:hidden;box-shadow:0 12px 40px #0005}
    [hidden]{display:none!important}
    header{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:${cor};color:#fff;font-weight:600}
    header small{display:block;font-weight:400}
    header button{border:0;background:none;color:#fff;font-size:24px;width:44px;height:44px;cursor:pointer}
    .falas{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px}
    .fala{max-width:86%;padding:10px 13px;border-radius:14px;font-size:15px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;background:#eef0f4;align-self:flex-start}
    .fala.eu{background:${cor};color:#fff;align-self:flex-end}
    .fala a{color:inherit;font-weight:600}
    form{display:flex;gap:8px;padding:12px;border-top:1px solid #dfe2e8}
    input{flex:1;min-width:0;font-size:16px;padding:11px 12px;border:1px solid #b9bec9;border-radius:10px;background:#fff;color:#1b1e25}
    form button{border:0;border-radius:10px;padding:0 16px;background:${cor};color:#fff;font-size:15px;font-weight:600;cursor:pointer}
    :focus-visible{outline:3px solid #ffb020;outline-offset:2px}
  </style>
  <button class="abrir" type="button">Tirar dúvida</button>
  <section class="caixa" role="dialog" aria-label="Conversa com o Virgílio" hidden>
    <header><span>Virgílio<small>assistente virtual</small></span><button type="button" aria-label="Fechar">×</button></header>
    <div class="falas" aria-live="polite"></div>
    <form><input maxlength="1000" autocomplete="off" aria-label="Sua mensagem" placeholder="Escreva sua dúvida"><button>Enviar</button></form>
  </section>`;
  const $ = (s) => raiz.querySelector(s);
  const caixa = $('.caixa'), falas = $('.falas'), campo = $('input');

  // Só texto: nada do que chega do servidor vira HTML.
  function falar(texto, meu) {
    const el = document.createElement('div');
    el.className = 'fala' + (meu ? ' eu' : '');
    texto.split(/\*\*(.+?)\*\*/g).forEach((parte, i) => {
      if (i % 2) el.append(Object.assign(document.createElement('strong'), { textContent: parte }));
      else el.append(parte);
    });
    falas.append(el);
    falas.scrollTop = falas.scrollHeight;
    return el;
  }

  let aberto = false;
  $('.abrir').addEventListener('click', async () => {
    caixa.hidden = false; $('.abrir').hidden = true; campo.focus();
    if (aberto) return;
    aberto = true;
    const el = falar('...');
    try {
      const lista = await (await fetch(servidor + '/api/modelos')).json();
      el.textContent = lista.find((m) => m.id === modelo)?.saudacao || 'Oi! Sou o Virgílio. Como posso ajudar?';
    } catch { el.textContent = 'Oi! Sou o Virgílio. Como posso ajudar?'; }
  });
  const fechar = () => { caixa.hidden = true; $('.abrir').hidden = false; $('.abrir').focus(); };
  $('header button').addEventListener('click', fechar);
  caixa.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });

  $('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const texto = campo.value.trim();
    if (!texto || ocupado) return;
    ocupado = true; campo.value = '';
    falar(texto, true);
    conversa.push({ role: 'user', content: texto });
    const el = falar('...');
    try {
      const r = await fetch(servidor + '/api/conversa', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelo, mensagens: conversa.slice(-11) })
      });
      const d = await r.json();
      if (!r.ok) throw new Error(typeof d.detail === 'string' ? d.detail : '');
      el.remove();
      const nova = falar(d.resposta || 'Ainda não sei responder isso.');
      conversa.push({ role: 'assistant', content: (d.resposta || '-').slice(0, 4000).replace(/[\uD800-\uDBFF]$/, '') });
      if (d.whatsapp) {
        const a = Object.assign(document.createElement('a'), { href: 'https://wa.me/' + d.whatsapp, target: '_blank', rel: 'noopener', textContent: 'Falar no WhatsApp' });
        nova.append('\n\n', a);
      }
      // resposta longa: mostra o começo, não o fim
      falas.scrollTop += nova.getBoundingClientRect().top - falas.getBoundingClientRect().top - 12;
    } catch (erro) {
      conversa.pop();
      el.textContent = (erro.name === 'Error' && erro.message) || 'Não consegui responder agora. Tente de novo.';
    }
    ocupado = false;
  });
  document.body.append(base);
})();
