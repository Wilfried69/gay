// Conversation : messages en direct (vérification toutes les 4 s), proposition de verre, signaler / bloquer.
import { $, esc, api, oops, applySettings, registerSW, toast, openSheet, photoBox, loading } from './common.js';
import { ICON, ARROW } from './icons.js';
import { badge, profileLink } from './ui.js';

registerSW();
const app = $('#app');
const id = Number(new URLSearchParams(location.search).get('id'));
let m, cfg, messages = [], drinks = {}, drinkAccepted = false, canWrite = true, lastId = 0, timer;

const FORBIDDEN = /(https?:\/\/|www\.|\.(com|fr|net|io)\b|@\w|(?:\d[\s.-]?){8,})/i;
const CUP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M6 3h12l-1 6a5 5 0 0 1-10 0z"/><path d="M12 14v7M8 21h8"/></svg>';
const time = (at) => new Date(at.replace(' ', 'T')).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const drinkOpen = () => Object.values(drinks).some((d) => d.status === 'pending' || d.status === 'accepted');

function bubble(x) {
  if (x.type === 'drink') {
    const d = drinks[x.id] || x;
    const status = d.status === 'accepted' ? (d.from === 'me' ? `${esc(m.firstName)} a accepté` : 'Vous avez accepté')
      : d.status === 'declined' ? 'Pas cette fois'
      : d.from === 'me' ? 'En attente de réponse' : '';
    return `<div class="coffee-card ${d.from}">
      <p class="eyebrow">Proposition : un verre</p>
      <p class="coffee-msg">${esc(d.text)}</p>
      <dl><div><dt>Où</dt><dd>${esc(d.place)}</dd></div><div><dt>Quand</dt><dd>${esc(d.slot)}</dd></div></dl>
      ${d.from === 'them' && d.status === 'pending'
        ? `<div class="drink-answer"><button class="btn btn-ghost" type="button" data-drink="${d.id}" data-accept="0">Pas cette fois</button><button class="btn btn-primary" type="button" data-drink="${d.id}" data-accept="1"><span>Accepter</span></button></div>`
        : `<p class="coffee-status ${d.status}">${status}</p>`}
    </div>`;
  }
  return `<div class="bubble ${x.from}">${esc(x.text)}<time>${time(x.at)}</time></div>`;
}

function renderMessages() {
  const body = $('#body');
  if (!body) return;
  body.querySelector('.thread').innerHTML = messages.map(bubble).join('');
  body.scrollTop = body.scrollHeight;
  const cta = $('#drink-cta');
  if (cta) cta.hidden = drinkOpen() || !canWrite;
  const top = $('[data-act=drink]');
  if (top) top.disabled = drinkOpen() || !canWrite;
}

function render() {
  app.innerHTML = `
    <div class="chat">
      <header class="chat-head">
        <a class="icon-btn" href="messages.html" aria-label="Retour aux messages">${ICON.back}</a>
        <a class="who" href="${profileLink(m.id)}">
          ${photoBox(m.photo, 'avatar')}
          <span><strong>${esc(m.firstName)} ${badge(m.verified)}</strong><small>${esc(m.place)}</small></span>
        </a>
        <button class="icon-btn" type="button" data-act="drink" aria-label="Proposer un verre">${CUP}</button>
        <button class="icon-btn" type="button" data-act="more" aria-label="Signaler ou bloquer">${ICON.more}</button>
      </header>

      <div class="chat-body" id="body">
        <div class="chat-intro">
          <p class="eyebrow">C’est réciproque</p>
          <p class="muted small">Faites connaissance. Quand le courant passe, proposez un verre.</p>
        </div>
        <div class="thread"></div>
      </div>

      ${canWrite ? `
        <button class="coffee-cta" type="button" id="drink-cta" data-act="drink">${CUP}<span>Proposer un verre à ${esc(m.firstName)}</span>${ARROW}</button>
        <form class="composer" id="composer">
          <label class="sr-only" for="text">Message</label>
          <textarea id="text" rows="1" maxlength="1000" placeholder="Écrire à ${esc(m.firstName)}…" enterkeyhint="send"></textarea>
          <button class="send" type="submit" aria-label="Envoyer" disabled>${ICON.send}</button>
        </form>`
      : '<p class="notice" style="margin:0 var(--gutter) calc(var(--safe-b) + 12px)">Vous pourrez écrire dès que votre profil sera vérifié.</p>'}
    </div>`;

  const ta = $('#text'), send = $('#composer .send');
  ta?.addEventListener('input', () => {
    send.disabled = !ta.value.trim();
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 140) + 'px';
  });
  $('#composer')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = ta.value.trim();
    if (!text) return;
    if (!drinkAccepted && FORBIDDEN.test(text)) return toast('Pas de liens ni de numéros pour l’instant');
    send.disabled = true;
    try {
      await api('chat/send', { body: { id, text } });
      ta.value = ''; ta.style.height = 'auto';
      await poll();
    } catch (err) { oops(err); send.disabled = false; }
  });
  renderMessages();
}

// Nouveaux messages et changements de statut des propositions
async function poll() {
  const d = await api('chat', { query: { id, after: lastId } });
  for (const x of d.drinks) drinks[x.id] = x;
  if (d.messages.length) {
    messages.push(...d.messages);
    lastId = d.messages[d.messages.length - 1].id;
  }
  drinkAccepted = d.drinkAccepted;
  canWrite = d.canWrite;
  renderMessages();
  return d;
}

/* ---------- Proposer un verre : un mot + lieu + moment ---------- */
function openDrink() {
  if (drinkOpen()) return toast('Un verre est déjà proposé');
  const { sheet, close } = openSheet(`
    <h2 class="h2">Un verre avec ${esc(m.firstName)}</h2>
    <div class="field" style="margin-top:18px">
      <label class="label" for="c-msg">Votre message</label>
      <textarea class="textarea" id="c-msg" maxlength="200" placeholder="Une phrase pour lui donner envie…"></textarea>
    </div>
    <div class="field" style="margin-top:18px">
      <label class="label" for="place">Où</label>
      <input class="input" id="place" maxlength="60" placeholder="Un bar que vous aimez, ${esc(m.place)}" autocomplete="off">
    </div>
    <div class="field" style="margin-top:20px">
      <span class="label" id="when-l">Quand</span>
      <div class="chips" role="group" aria-labelledby="when-l">
        ${cfg.slots.map((s) => `<button type="button" class="chip toggle" data-slot="${esc(s)}" aria-pressed="false">${esc(s)}</button>`).join('')}
      </div>
    </div>
    <p class="fineprint">Pour un premier rendez-vous, choisissez un lieu public.</p>
    <div class="actions">
      <button class="btn btn-primary btn-block" type="button" id="c-send" disabled><span>Proposer le verre</span>${ARROW}</button>
      <button class="btn btn-link btn-block" type="button" data-close>Annuler</button>
    </div>`);
  let slot = '';
  const msg = $('#c-msg', sheet), place = $('#place', sheet), send = $('#c-send', sheet);
  const update = () => { send.disabled = !(slot && place.value.trim().length >= 2 && msg.value.trim().length >= 5); };
  msg.addEventListener('input', update);
  place.addEventListener('input', update);
  sheet.addEventListener('click', (e) => {
    const b = e.target.closest('[data-slot]');
    if (!b) return;
    sheet.querySelectorAll('[data-slot]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    slot = b.dataset.slot;
    update();
  });
  send.addEventListener('click', async () => {
    send.disabled = true;
    try {
      await api('chat/drink', { body: { id, text: msg.value.trim(), place: place.value.trim(), slot } });
      close();
      toast('Proposition envoyée');
      await poll();
    } catch (e) { oops(e); update(); }
  });
  msg.focus();
}

/* ---------- Signaler / bloquer ---------- */
function openSafety() {
  const { sheet, close } = openSheet(`
    <h2 class="h2">${esc(m.firstName)}</h2>
    <p class="muted small">Il ne sera pas prévenu.</p>
    <div class="actions">
      <button class="btn btn-ghost btn-block" type="button" id="s-report">Signaler</button>
      <button class="btn btn-ghost btn-block" type="button" id="s-block">Bloquer</button>
      <button class="btn btn-link btn-block" type="button" data-close>Annuler</button>
    </div>`);
  const done = () => { toast(`${m.firstName} est bloqué`); setTimeout(() => (location.href = 'messages.html'), 1100); };
  $('#s-block', sheet).addEventListener('click', async () => {
    try { await api('block', { body: { id } }); close(); done(); } catch (e) { oops(e); }
  });
  $('#s-report', sheet).addEventListener('click', () => {
    close();
    const r = openSheet(`
      <h2 class="h2">Signaler ${esc(m.firstName)}</h2>
      <fieldset class="choices" style="border:0;padding:0;margin:16px 0 0">
        <legend class="sr-only">Motif</legend>
        ${cfg.reasons.map((x) => `<label class="choice"><input type="radio" name="reason" value="${esc(x)}"><span class="dot"></span><span>${esc(x)}</span></label>`).join('')}
      </fieldset>
      <div class="actions">
        <button class="btn btn-primary btn-block" type="button" id="send" disabled><span>Signaler et bloquer</span>${ARROW}</button>
        <button class="btn btn-link btn-block" type="button" data-close>Annuler</button>
      </div>`);
    r.sheet.addEventListener('change', () => { $('#send', r.sheet).disabled = false; });
    $('#send', r.sheet).addEventListener('click', async () => {
      try {
        await api('report', { body: { id, reason: r.sheet.querySelector('input[name=reason]:checked').value, block: true } });
        r.close(); toast('Merci. Notre équipe vérifie sous 24 h'); setTimeout(() => (location.href = 'messages.html'), 1100);
      } catch (e) { oops(e); }
    });
  });
}

app.addEventListener('click', async (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'drink') return openDrink();
  if (act === 'more') return openSafety();
  const d = e.target.closest('[data-drink]');
  if (d) {
    try {
      await api('chat/drink/answer', { body: { msg: Number(d.dataset.drink), accept: d.dataset.accept === '1' } });
      toast(d.dataset.accept === '1' ? 'Vous avez accepté' : 'Réponse envoyée');
      await poll();
    } catch (err) { oops(err); }
  }
});

(async () => {
  loading(app);
  try {
    const [me, first, c] = await Promise.all([api('me'), api('chat', { query: { id } }), api('config')]);
    applySettings(me.settings);
    cfg = c;
    m = first.member;
    messages = first.messages;
    lastId = messages.length ? messages[messages.length - 1].id : 0;
    for (const x of first.drinks) drinks[x.id] = x;
    drinkAccepted = first.drinkAccepted;
    canWrite = first.canWrite;
    render();
    // Vérifie les nouveaux messages toutes les 4 secondes quand la page est visible
    timer = setInterval(() => { if (!document.hidden) poll().catch(() => {}); }, 4000);
  } catch (e) {
    app.innerHTML = `<div class="view"><div class="topbar"><a class="icon-btn" href="messages.html" aria-label="Retour">${ICON.back}</a></div><p class="muted">${esc(e.message)}</p></div>`;
  }
})();
window.addEventListener('pagehide', () => clearInterval(timer));
