import { $, esc, load, save, applySettings, registerSW, toast, openSheet } from './common.js';
import { ICON, ARROW, SILHOUETTE } from './icons.js';
import { INTENTIONS, MEMBERS, REPORT_REASONS, DEMO_ME } from './data.js';

const state = load();
applySettings(state.settings);
registerSW();

const app = $('#app');
const id = new URLSearchParams(location.search).get('id') || 'maxime';
const m = MEMBERS[id];
// Démo : les champs absents de votre profil sont complétés par un profil d'exemple
const me = { ...DEMO_ME, ...(state.user || {}) };
// Une conversation existe déjà : l'intérêt est réciproque
let matched = !!state.chats?.[id];
let liked = matched;
let commonOpen = false;
let answered = false; // réponse envoyée à sa question // la liste des points communs se dévoile avec « + »

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';

const photo = ([a, b], cls, label) =>
  `<div class="portrait ${cls}" style="--a:${a};--b:${b}" role="img" aria-label="${esc(label)}">${SILHOUETTE}</div>`;

const promptBlock = (p) => p ? `<div class="prompt"><p class="eyebrow">${esc(p.q)}</p><blockquote>${esc(p.a)}</blockquote></div>` : '';

/* ---------- 1. Points communs ---------- */
const same = (k) => me[k] && m[k] && me[k] === m[k];
const inter = (k) => (m[k] || []).filter((x) => (me[k] || []).includes(x));
// Actif ↔ Passif, Versatile ↔ tous
const positionsMatch = () => {
  const a = me.position, b = m.position;
  if (!a || !b) return false;
  return a === 'Versatile' || b === 'Versatile' || (a === 'Actif' && b === 'Passif') || (a === 'Passif' && b === 'Actif');
};
function commons() {
  const intention = INTENTIONS.find((i) => i.id === m.intention)?.label;
  const checks = [
    ['intention', 'Recherche', same('intention') && intention],
    ['couple', 'La relation', same('couple') && m.couple],
    ['position', 'Positions', positionsMatch() && 'Compatibles'],
    ['visibility', 'Visibilité', same('visibility') && m.visibility],
    ['children', 'Enfants', same('children') && m.children],
    ['languages', 'Langues', inter('languages').join(', ')],
    ['interests', 'Intérêts', inter('interests').join(' · ')],
    ['city', 'Ville', same('city') && m.city],
  ];
  const shared = checks.filter(([, , v]) => v).map(([key, label, value]) => ({ key, label, value }));
  return { shared, total: checks.length, keys: new Set(shared.map((x) => x.key)) };
}

function commonCard({ shared, total }) {
  if (!shared.length) return '';
  return `
    <section class="common-card" aria-label="Points en commun">
      <div class="cc-gauge" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < shared.length ? 'on' : ''}"></i>`).join('')}</div>
      <button class="cc-head" type="button" data-act="common" aria-expanded="${commonOpen}" aria-controls="cc-list">
        <span class="cc-title">Vous avez <em>${shared.length}</em> point${shared.length > 1 ? 's' : ''} en commun</span>
        <span class="cc-plus" aria-hidden="true">${commonOpen ? '−' : '+'}</span>
      </button>
      <dl class="cc-list" id="cc-list" ${commonOpen ? '' : 'hidden'}>${shared.map((x) => `<div><dt>${esc(x.label)}</dt><dd>${esc(x.value)}</dd></div>`).join('')}</dl>
    </section>`;
}

/* ---------- 4. Présentation vocale ---------- */
const fmt = (s) => `0:${String(s).padStart(2, '0')}`;
const voiceBlock = () => m.voice ? `
  <div class="voice" id="voice">
    <button class="voice-play" type="button" data-act="voice" aria-label="Écouter la voix de ${esc(m.firstName)}">${PLAY}</button>
    <div class="voice-wave" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--h:${20 + Math.round(70 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .6)))}%"></i>`).join('')}</div>
    <span class="voice-time">${fmt(m.voice.duration)}</span>
  </div>` : '';

function render() {
  if (!m) {
    app.innerHTML = `<div class="view"><p class="muted">Ce profil n’est plus disponible.</p><a class="btn btn-link" href="index.html">Retour</a></div>`;
    return;
  }
  const intention = INTENTIONS.find((i) => i.id === m.intention);
  const [q1, q2] = m.prompts;
  const common = commons();
  const mark = (key) => common.keys.has(key) ? ' class="shared"' : '';

  const actions = matched
    ? `<a class="btn btn-primary m-full" href="conversation.html?id=${encodeURIComponent(m.id)}"><span>Écrire à ${esc(m.firstName)}</span>${ARROW}</a>`
    : `<button class="btn btn-ghost" type="button" data-act="pass">Passer</button>
       <button class="btn btn-primary" type="button" data-act="like" ${liked ? 'disabled' : ''}><span>${liked ? 'Envoyé' : 'Intéressé'}</span>${ARROW}</button>`;

  app.innerHTML = `
    <article class="member">
      <div class="m-top">
        <a class="icon-btn" href="javascript:history.back()" aria-label="Retour">${ICON.back}</a>
        <button class="icon-btn" type="button" data-act="more" aria-label="Plus d’options">${ICON.more}</button>
      </div>

      <section class="m-hero">
        <div class="m-track" id="track">${m.photos.map((ph, i) => photo(ph, 'm-slide', `Photo ${i + 1} de ${m.firstName}`)).join('')}</div>
        ${m.photos.length > 1 ? `<div class="m-dots" aria-hidden="true">${m.photos.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>` : ''}
        <div class="m-id">
          ${m.likedYou && !matched ? '<span class="noticed">Il vous a remarqué</span>' : ''}
          ${matched ? '<span class="noticed">C’est réciproque</span>' : ''}
          <h1>${esc(m.firstName)} <span class="age">${m.age}</span>${m.verified ? `<span class="verified" title="Profil vérifié">${ICON.verified}</span>` : ''}</h1>
          <p>${esc(m.city)}${m.district ? ` ${esc(m.district)}` : ''}</p>
        </div>
      </section>

      <div class="m-body">
        ${commonCard(common)}

        ${voiceBlock()}

        <dl class="facts">${[
          ['intention', 'Recherche', intention?.label],
          ['couple', 'La relation pour moi', m.couple],
          ['position', 'Position', m.position],
          ['visibility', 'Visibilité', m.visibility],
          ['job', 'Métier', m.job],
          ['zodiac', 'Signe astro', m.zodiac],
          ['height', 'Taille', m.height],
          ['weight', 'Poids', m.weight],
          ['languages', 'Langues', (m.languages || []).join(', ')],
          ['children', 'Enfants', m.children],
        ].filter(([, , v]) => v).map(([key, k, v]) => `<div${mark(key)}><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>

        ${promptBlock(q1)}

        ${m.question ? `
          <div class="prompt ask">
            <p class="eyebrow">Sa question</p>
            <p class="ask-q">${esc(m.question)}</p>
            ${answered
              ? '<p class="ask-done">Réponse envoyée</p>'
              : liked
                ? ''
                : `<button class="btn btn-ghost btn-block" type="button" data-act="answer">Répondre</button>
                   <p class="fineprint">Seules les personnes qui montrent leur intérêt peuvent répondre.</p>`}
          </div>` : ''}

        ${promptBlock(q2)}

        ${m.interests.length ? `<div class="prompt"><p class="eyebrow">Intérêts</p><div class="chips">${m.interests.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div></div>` : ''}

        <button class="btn btn-link btn-block m-report" type="button" data-act="report">Signaler ou bloquer ${esc(m.firstName)}</button>
      </div>

      <div class="m-actions${matched ? ' single' : ''}">${actions}</div>
    </article>`;
}

/* ---------- Actions ---------- */
let speaking = false;
function stopVoice() {
  speaking = false;
  window.speechSynthesis?.cancel();
  $('#voice')?.classList.remove('playing');
  const b = $('.voice-play'); if (b) b.innerHTML = PLAY;
}

const ACTIONS = {
  common() {
    commonOpen = !commonOpen;
    const btn = $('.cc-head');
    btn.setAttribute('aria-expanded', String(commonOpen));
    btn.querySelector('.cc-plus').textContent = commonOpen ? '−' : '+';
    $('#cc-list').hidden = !commonOpen;
  },
  voice() {
    if (speaking) return stopVoice();
    if (!('speechSynthesis' in window)) return toast('Lecture indisponible sur cet appareil');
    // Démo : voix de synthèse. En production, ce sera l'enregistrement du membre (15 s max).
    const u = new SpeechSynthesisUtterance(m.voice.script);
    u.lang = 'fr-FR'; u.rate = 1;
    u.onend = stopVoice; u.onerror = stopVoice;
    speaking = true;
    $('#voice').classList.add('playing');
    $('.voice-play').innerHTML = PAUSE;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    setTimeout(() => speaking && stopVoice(), (m.voice.duration + 2) * 1000);
  },
  // « Intéressé » ou « Répondre » : on passe d'abord par sa question
  answer: () => openQuestion(),
  like() {
    if (m.question && !answered) return openQuestion();
    sendInterest();
  },
  _like() {
    liked = true;
    if (m.likedYou) {
      matched = true;
      state.chats = { ...(state.chats || {}), [m.id]: state.chats?.[m.id] || [] };
      save(state);
      render();
      openMatch();
    } else {
      render();
      toast(`${m.firstName} sera prévenu si c’est réciproque`);
    }
  },
  pass() {
    toast('Profil passé');
    setTimeout(() => history.length > 1 ? history.back() : (location.href = 'index.html'), 700);
  },
  more() {
    const { sheet, close } = openSheet(`
      <h2 class="h2">${esc(m.firstName)}</h2>
      <div class="actions">
        <button class="btn btn-ghost btn-block" type="button" id="s-report">Signaler</button>
        <button class="btn btn-ghost btn-block" type="button" id="s-block">Bloquer</button>
        <button class="btn btn-link btn-block" type="button" data-close>Annuler</button>
      </div>`);
    $('#s-report', sheet).addEventListener('click', () => { close(); ACTIONS.report(); });
    $('#s-block', sheet).addEventListener('click', () => { close(); ACTIONS.block(); });
  },
  report() {
    const { sheet, close } = openSheet(`
      <h2 class="h2">Signaler ${esc(m.firstName)}</h2>
      <p class="muted small">Il ne sera pas prévenu.</p>
      <fieldset class="choices" style="border:0;padding:0;margin:18px 0 0">
        <legend class="sr-only">Motif</legend>
        ${REPORT_REASONS.map((r, i) => `
          <label class="choice"><input type="radio" name="reason" value="${i}"><span class="dot"></span><span>${esc(r)}</span></label>`).join('')}
      </fieldset>
      <label class="item" style="padding-left:0;padding-right:0;margin-top:8px">
        <span class="item-main">Bloquer aussi</span>
        <span class="switch"><input type="checkbox" id="also-block" checked><span></span></span>
      </label>
      <div class="actions">
        <button class="btn btn-primary btn-block" type="button" id="send" disabled><span>Envoyer</span>${ARROW}</button>
        <button class="btn btn-link btn-block" type="button" data-close>Annuler</button>
      </div>`);
    sheet.addEventListener('change', (e) => { if (e.target.name === 'reason') $('#send', sheet).disabled = false; });
    $('#send', sheet).addEventListener('click', () => {
      // Plus tard : envoi à l'API de modération (motif + identifiant du profil).
      const block = $('#also-block', sheet).checked;
      close();
      toast('Merci. Notre équipe vérifie sous 24 h');
      if (block) setTimeout(() => (location.href = 'index.html'), 1200);
    });
  },
  block() {
    const { sheet, close } = openSheet(`
      <h2 class="h2">Bloquer ${esc(m.firstName)} ?</h2>
      <p class="muted">Vous ne vous verrez plus. Il ne sera pas prévenu.</p>
      <div class="actions">
        <button class="btn btn-danger btn-block" type="button" id="confirm"><span>Bloquer</span>${ARROW}</button>
        <button class="btn btn-link btn-block" type="button" data-close>Annuler</button>
      </div>`);
    $('#confirm', sheet).addEventListener('click', () => {
      close();
      toast(`${m.firstName} est bloqué`);
      setTimeout(() => (location.href = 'index.html'), 1200);
    });
  },
};

/* ---------- Sa question : réponse réservée aux intéressés ---------- */
const FORBIDDEN = /(https?:\/\/|www\.|\.(com|fr|net|io)\b|@\w|(?:\d[\s.-]?){8,})/i;
function sendInterest() { ACTIONS._like(); }
function openQuestion() {
  const { sheet, close } = openSheet(`
    <p class="eyebrow">${esc(m.firstName)} vous pose une question</p>
    <p class="ask-q" style="margin:4px 0 16px">${esc(m.question)}</p>
    <label class="sr-only" for="q-answer">Votre réponse</label>
    <textarea class="textarea" id="q-answer" maxlength="200" placeholder="Votre réponse…"></textarea>
    <span class="hint" id="q-count">0 / 200</span>
    <p class="fineprint private">${ICON.lock}<span>Seul ${esc(m.firstName)} verra votre réponse.</span></p>
    <div class="actions">
      <button class="btn btn-primary btn-block" type="button" id="q-send" disabled><span>Envoyer avec mon intérêt</span>${ARROW}</button>
      <button class="btn btn-link btn-block" type="button" id="q-skip">Envoyer sans répondre</button>
    </div>`);
  const ta = $('#q-answer', sheet), send = $('#q-send', sheet);
  ta.addEventListener('input', () => { send.disabled = ta.value.trim().length < 2; $('#q-count', sheet).textContent = `${ta.value.length} / 200`; });
  send.addEventListener('click', () => {
    if (FORBIDDEN.test(ta.value)) return toast('Pas de liens ni de numéros dans une réponse');
    // Plus tard : envoi à l'API (intérêt + réponse), visible par lui seul.
    answered = true;
    close();
    sendInterest();
  });
  $('#q-skip', sheet).addEventListener('click', () => { close(); sendInterest(); });
  ta.focus();
}

/* ---------- 7. C'est réciproque ---------- */
function openMatch() {
  openSheet(`
    <p class="eyebrow">Il vous avait remarqué</p>
    <h2 class="match-title">C’est <em>réciproque.</em></h2>
    <p class="muted">${esc(m.firstName)} et vous vous plaisez. Faites connaissance.</p>
    <div class="actions">
      <a class="btn btn-primary btn-block" href="conversation.html?id=${encodeURIComponent(m.id)}"><span>Écrire à ${esc(m.firstName)}</span>${ARROW}</a>
      <button class="btn btn-link btn-block" type="button" data-close>Plus tard</button>
    </div>`);
}

// Carrousel : met à jour l'indicateur de photo
app.addEventListener('scroll', (e) => {
  const t = e.target;
  if (t.id !== 'track') return;
  const i = Math.round(t.scrollLeft / t.clientWidth);
  app.querySelectorAll('.m-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
}, true);

app.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act) ACTIONS[act]?.();
});
window.addEventListener('pagehide', stopVoice);

render();
