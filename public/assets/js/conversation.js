import { $, esc, load, save, applySettings, registerSW, toast, openSheet } from './common.js';
import { ICON, ARROW, SILHOUETTE } from './icons.js';
import { MEMBERS, COFFEE_SLOTS, DEMO_REPLIES } from './data.js';

const state = load();
applySettings(state.settings);
registerSW();

const app = $('#app');
const id = new URLSearchParams(location.search).get('id') || 'maxime';
const m = MEMBERS[id];
state.chats = state.chats || {};
const thread = (state.chats[id] = state.chats[id] || []);

// Pas de liens ni de numéros tant qu'un café n'a pas été accepté (anti-arnaque)
const FORBIDDEN = /(https?:\/\/|www\.|\.(com|fr|net|io)\b|@\w|(?:\d[\s.-]?){8,})/i;
const coffeeAccepted = () => thread.some((x) => x.type === 'coffee' && x.status === 'accepted');
const coffeePending = () => thread.some((x) => x.type === 'coffee' && x.status === 'pending');
const time = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

function bubble(x) {
  if (x.type === 'coffee') {
    const status = x.status === 'accepted' ? `${esc(m.firstName)} a accepté` : 'En attente de réponse';
    return `<div class="coffee-card ${x.from}">
      <p class="eyebrow">Proposition de café</p>
      <p class="coffee-msg">${esc(x.text)}</p>
      <dl><div><dt>Où</dt><dd>${esc(x.place)}</dd></div><div><dt>Quand</dt><dd>${esc(x.slot)}</dd></div></dl>
      <p class="coffee-status ${x.status}">${status}</p>
    </div>`;
  }
  return `<div class="bubble ${x.from}">${esc(x.text)}<time>${time(x.at)}</time></div>`;
}

function render() {
  if (!m) { app.innerHTML = `<div class="view"><p class="muted">Conversation introuvable.</p></div>`; return; }
  const [a, b] = m.photos[0];
  app.innerHTML = `
    <div class="chat">
      <header class="chat-head">
        <a class="icon-btn" href="membre.html?id=${encodeURIComponent(m.id)}" aria-label="Retour">${ICON.back}</a>
        <a class="who" href="membre.html?id=${encodeURIComponent(m.id)}">
          <span class="portrait avatar" style="--a:${a};--b:${b}">${SILHOUETTE}</span>
          <span><strong>${esc(m.firstName)} ${m.verified ? `<span class="verified">${ICON.verified}</span>` : ''}</strong><small>${esc(m.city)} ${esc(m.district || '')}</small></span>
        </a>
        <button class="icon-btn" type="button" data-act="coffee" aria-label="Proposer un café" ${coffeePending() || coffeeAccepted() ? 'disabled' : ''}>${CUP}</button>
      </header>

      <div class="chat-body" id="body">
        <div class="chat-intro">
          <p class="eyebrow">C’est réciproque</p>
          <p class="muted small">Faites connaissance. Quand le courant passe, propose un café.</p>
        </div>
        ${thread.map(bubble).join('')}
        <div class="typing" id="typing" hidden>${esc(m.firstName)} écrit…</div>
      </div>

      ${coffeePending() || coffeeAccepted() ? '' : `
        <button class="coffee-cta" type="button" data-act="coffee">${CUP}<span>Proposer un café à ${esc(m.firstName)}</span>${ARROW}</button>`}

      <form class="composer" id="composer">
        <label class="sr-only" for="text">Message</label>
        <textarea id="text" rows="1" maxlength="500" placeholder="Écrire à ${esc(m.firstName)}…" enterkeyhint="send"></textarea>
        <button class="send" type="submit" aria-label="Envoyer" disabled>${ICON.send}</button>
      </form>
    </div>`;

  const ta = $('#text'), send = $('#composer .send');
  ta.addEventListener('input', () => {
    send.disabled = !ta.value.trim();
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 140) + 'px';
  });
  $('#composer').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = ta.value.trim();
    if (!text) return;
    if (!coffeeAccepted() && FORBIDDEN.test(text)) return toast('Pas de liens ni de numéros pour l’instant');
    push({ from: 'me', type: 'text', text });
    reply();
  });
  scrollDown();
}

const CUP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" aria-hidden="true"><path d="M4 9h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M16 11h2a2 2 0 0 1 0 4h-2"/><path d="M8 3v3M12 3v3"/></svg>';

function push(x) {
  thread.push({ at: new Date().toISOString(), ...x });
  save(state);
  render();
}
function scrollDown() { const b = $('#body'); if (b) b.scrollTop = b.scrollHeight; }

/* ---------- Démo : réponses automatiques ---------- */
function reply() {
  const replies = DEMO_REPLIES[id] || ['Avec plaisir.'];
  const n = thread.filter((x) => x.from === 'them' && x.type === 'text').length;
  const text = replies[Math.min(n, replies.length - 1)];
  setTimeout(() => { const t = $('#typing'); if (t) { t.hidden = false; scrollDown(); } }, 500);
  setTimeout(() => push({ from: 'them', type: 'text', text }), 1700);
}

/* ---------- Proposer un café : une phrase + lieu + créneau ---------- */
function openCoffee() {
  const { sheet, close } = openSheet(`
    <h2 class="h2">Un café avec ${esc(m.firstName)}</h2>
    <div class="field" style="margin-top:18px">
      <label class="label" for="c-msg">Ton message</label>
      <textarea class="textarea" id="c-msg" maxlength="200" placeholder="Une phrase pour lui donner envie…"></textarea>
    </div>
    <div class="field" style="margin-top:18px">
      <label class="label" for="place">Où</label>
      <input class="input" id="place" maxlength="60" placeholder="Un café que tu aimes, ${esc(m.city)} ${esc(m.district || '')}" autocomplete="off">
    </div>
    <div class="field" style="margin-top:20px">
      <span class="label" id="when-l">Quand</span>
      <div class="chips" role="group" aria-labelledby="when-l">
        ${COFFEE_SLOTS.map((s) => `<button type="button" class="chip toggle" data-slot="${esc(s)}" aria-pressed="false">${esc(s)}</button>`).join('')}
      </div>
    </div>
    <p class="fineprint">Pour un premier rendez-vous, choisis un lieu public.</p>
    <div class="actions">
      <button class="btn btn-primary btn-block" type="button" id="c-send" disabled><span>Proposer le café</span>${ARROW}</button>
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
  send.addEventListener('click', () => {
    if (FORBIDDEN.test(msg.value)) return toast('Pas de liens ni de numéros pour l’instant');
    close();
    // Plus tard : envoi à l'API ; l'autre peut accepter ou proposer un autre créneau.
    push({ from: 'me', type: 'coffee', text: msg.value.trim(), place: place.value.trim(), slot, status: 'pending' });
    // Démo : Maxime accepte
    setTimeout(() => {
      const c = [...thread].reverse().find((x) => x.type === 'coffee');
      if (c) c.status = 'accepted';
      thread.push({ at: new Date().toISOString(), from: 'them', type: 'text', text: `Avec plaisir. ${slot}, ça me va très bien.` });
      save(state);
      render();
      toast(`${m.firstName} a accepté`);
    }, 2200);
  });
  msg.focus();
}

app.addEventListener('click', (e) => {
  if (e.target.closest('[data-act=coffee]')) openCoffee();
});

render();
