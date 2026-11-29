import { $, esc, load, applySettings, registerSW, toast, openSheet } from './common.js';
import { ICON, ARROW, SILHOUETTE } from './icons.js';
import { INTENTIONS, MEMBERS, REPORT_REASONS, DAILY_QUESTION, DEMO_ME, COFFEE_SLOTS } from './data.js';

const state = load();
applySettings(state.settings);
registerSW();

const app = $('#app');
const id = new URLSearchParams(location.search).get('id') || 'maxime';
const m = MEMBERS[id];
const me = state.user || DEMO_ME; // pour les points communs
let liked = false;
let matched = false;
let coffeeSent = false;

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';

const photo = ([a, b], cls, label) =>
  `<div class="portrait ${cls}" style="--a:${a};--b:${b}" role="img" aria-label="${esc(label)}">${SILHOUETTE}</div>`;

const promptBlock = (p) => p ? `<div class="prompt"><p class="eyebrow">${esc(p.q)}</p><blockquote>${esc(p.a)}</blockquote></div>` : '';

/* ---------- 1. Points communs ---------- */
function commons() {
  const list = (m.interests || []).filter((t) => (me.interests || []).includes(t));
  if (me.intention && me.intention === m.intention) {
    const label = INTENTIONS.find((i) => i.id === m.intention)?.label;
    if (label) list.unshift(`${label}, tous les deux`);
  }
  if (me.zodiac && me.zodiac === m.zodiac) list.push(`${m.zodiac} tous les deux`);
  return list;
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
  const [p1, p2, p3] = m.photos;
  const [q1, q2] = m.prompts;
  const common = commons();

  const actions = matched
    ? `<button class="btn btn-primary m-full" type="button" data-act="coffee" ${coffeeSent ? 'disabled' : ''}><span>${coffeeSent ? 'Café proposé' : 'Proposer un café'}</span>${ARROW}</button>`
    : `<button class="btn btn-ghost" type="button" data-act="pass">Passer</button>
       <button class="btn btn-primary" type="button" data-act="like" ${liked ? 'disabled' : ''}><span>${liked ? 'Envoyé' : 'Intéressé'}</span>${ARROW}</button>`;

  app.innerHTML = `
    <article class="member">
      <div class="m-top">
        <a class="icon-btn" href="javascript:history.back()" aria-label="Retour">${ICON.back}</a>
        <button class="icon-btn" type="button" data-act="more" aria-label="Plus d’options">${ICON.more}</button>
      </div>

      <section class="m-hero">
        ${photo(p1, '', `Photo de ${m.firstName}`)}
        <div class="m-id">
          ${m.likedYou && !matched ? '<span class="noticed">Il t’a remarqué</span>' : ''}
          ${matched ? '<span class="noticed">C’est réciproque</span>' : ''}
          <h1>${esc(m.firstName)} <span class="age">${m.age}</span>${m.verified ? `<span class="verified" title="Profil vérifié">${ICON.verified}</span>` : ''}</h1>
          <p>${esc(m.city)}${m.district ? ` ${esc(m.district)}` : ''}</p>
        </div>
      </section>

      <div class="m-body">
        ${common.length ? `
          <div class="common">
            <p class="eyebrow">En commun</p>
            <div class="chips">${common.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>
          </div>` : ''}

        ${voiceBlock()}

        <dl class="facts">${[
          ...(intention ? [['Recherche', intention.label]] : []),
          ...(m.couple ? [['Le couple pour moi', m.couple]] : []),
          ...(m.position ? [['Position', m.position]] : []),
          ...(m.visibility ? [['Visibilité', m.visibility]] : []),
          ...m.facts.slice(0, 2),
          ...(m.zodiac ? [['Signe astro', m.zodiac]] : []),
          ...m.facts.slice(2),
        ].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>

        ${promptBlock(q1)}

        ${m.daily ? `
          <div class="prompt daily">
            <p class="eyebrow">Question du jour</p>
            <p class="daily-q">${esc(DAILY_QUESTION)}</p>
            <blockquote>${esc(m.daily)}</blockquote>
          </div>` : ''}

        ${p2 ? photo(p2, 'm-inline', `Photo 2 de ${m.firstName}`) : ''}

        ${promptBlock(q2)}

        ${m.interests.length ? `<div class="prompt"><p class="eyebrow">Intérêts</p><div class="chips">${m.interests.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div></div>` : ''}

        ${p3 ? photo(p3, 'm-inline', `Photo 3 de ${m.firstName}`) : ''}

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
  like() {
    liked = true;
    if (m.likedYou) {
      matched = true;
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
  coffee: () => openCoffee(),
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

/* ---------- 7. C'est réciproque ---------- */
function openMatch() {
  const { sheet, close } = openSheet(`
    <p class="eyebrow">Il t’avait remarqué</p>
    <h2 class="match-title">C’est <em>réciproque.</em></h2>
    <p class="muted">${esc(m.firstName)} et toi vous plaisez. Pourquoi ne pas vous voir ?</p>
    <div class="actions">
      <button class="btn btn-primary btn-block" type="button" id="go-coffee"><span>Proposer un café</span>${ARROW}</button>
      <button class="btn btn-link btn-block" type="button" data-close>Plus tard</button>
    </div>`);
  $('#go-coffee', sheet).addEventListener('click', () => { close(); openCoffee(); });
}

/* ---------- 3. Proposer un café ---------- */
function openCoffee() {
  const { sheet, close } = openSheet(`
    <h2 class="h2">Un café avec ${esc(m.firstName)}</h2>
    <div class="field" style="margin-top:18px">
      <label class="label" for="place">Où</label>
      <input class="input" id="place" maxlength="60" placeholder="Un café que tu aimes, ${esc(m.city)}${m.district ? ` ${esc(m.district)}` : ''}…" autocomplete="off">
    </div>
    <div class="field" style="margin-top:20px">
      <span class="label" id="when-l">Quand</span>
      <div class="chips" role="group" aria-labelledby="when-l">
        ${COFFEE_SLOTS.map((s) => `<button type="button" class="chip toggle" data-slot="${esc(s)}" aria-pressed="false">${esc(s)}</button>`).join('')}
      </div>
    </div>
    <p class="fineprint">Pour un premier rendez-vous, choisis un lieu public.</p>
    <div class="actions">
      <button class="btn btn-primary btn-block" type="button" id="c-send" disabled><span>Envoyer la proposition</span>${ARROW}</button>
      <button class="btn btn-link btn-block" type="button" data-close>Annuler</button>
    </div>`);
  let slot = '';
  const place = $('#place', sheet), send = $('#c-send', sheet);
  const update = () => { send.disabled = !(slot && place.value.trim().length >= 2); };
  place.addEventListener('input', update);
  sheet.addEventListener('click', (e) => {
    const b = e.target.closest('[data-slot]');
    if (!b) return;
    sheet.querySelectorAll('[data-slot]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    slot = b.dataset.slot;
    update();
  });
  send.addEventListener('click', () => {
    // Plus tard : envoi à l'API, la proposition apparaît dans la conversation (accepter / proposer autre chose).
    close();
    coffeeSent = true;
    render();
    toast(`Proposition envoyée à ${m.firstName}`);
  });
}

app.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act) ACTIONS[act]?.();
});
window.addEventListener('pagehide', stopVoice);

render();
