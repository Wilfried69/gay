// Profil d'un membre : photos, points en commun, voix, infos, sa question ; Passer / Clin d'œil / Intéressé.
import { $, esc, api, oops, applySettings, registerSW, toast, openSheet, photoBox, loading } from './common.js';
import { ICON, ARROW } from './icons.js';
import { WINK_ICON, WINK_MEANING, sendWink, winkMessage } from './wink.js';

registerSW();
const app = $('#app');
const params = new URLSearchParams(location.search);
const id = Number(params.get('id'));
let m, reasons = [];
let commonOpen = false;
let answered = false;

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
const heightLabel = (cm) => (cm ? `${(cm / 100).toFixed(2).replace('.', ',')} m` : '');

function commonCard() {
  const { shared, sharedTotal: total } = m;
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

const voiceBlock = () => (m.voice ? `
  <div class="voice" id="voice">
    <audio id="audio" src="${esc(m.voice)}" preload="none"></audio>
    <button class="voice-play" type="button" data-act="voice" aria-label="Écouter la voix de ${esc(m.firstName)}">${PLAY}</button>
    <div class="voice-wave" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--h:${20 + Math.round(70 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .6)))}%"></i>`).join('')}</div>
    <span class="voice-time">15 s</span>
  </div>` : '');

function render() {
  const keys = new Set(m.sharedKeys);
  const mark = (key) => (keys.has(key) ? ' class="shared"' : '');
  const photos = m.photos.length ? m.photos : [{ url: null }];
  const actions = m.connected
    ? `<a class="btn btn-primary m-full" href="conversation.html?id=${m.id}"><span>Écrire à ${esc(m.firstName)}</span>${ARROW}</a>`
    : `<button class="btn btn-ghost" type="button" data-act="pass">Passer</button>
       <button class="wink-btn ${m.winked ? 'on' : ''}" type="button" data-act="wink" aria-label="Faire un clin d’œil à ${esc(m.firstName)} : ${WINK_MEANING}" title="Clin d’œil · ${WINK_MEANING}">${WINK_ICON}</button>
       <button class="btn btn-primary" type="button" data-act="like" ${m.liked ? 'disabled' : ''}><span>${m.liked ? 'Envoyé' : 'Intéressé'}</span>${ARROW}</button>`;

  app.innerHTML = `
    <article class="member">
      <div class="m-top">
        <a class="icon-btn" href="javascript:history.back()" aria-label="Retour">${ICON.back}</a>
        <button class="icon-btn" type="button" data-act="more" aria-label="Signaler ou bloquer">${ICON.more}</button>
      </div>

      <section class="m-hero">
        <div class="m-track" id="track">${photos.map((p, i) => photoBox(p.url, 'm-slide', `Photo ${i + 1} de ${m.firstName}`)).join('')}</div>
        ${photos.length > 1 ? `<div class="m-dots" aria-hidden="true">${photos.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>` : ''}
        <div class="m-id">
          ${m.connected ? '<span class="noticed">C’est réciproque</span>'
            : m.likedYou ? '<span class="noticed">Il vous a remarqué</span>'
            : m.winkedYou ? '<span class="noticed">Clin d’œil · Vous m’intriguez</span>' : ''}
          <h1>${esc(m.firstName)} <span class="age">${m.age}</span>${m.verified ? `<span class="verified" title="Profil vérifié">${ICON.verified}</span>` : ''}</h1>
          <p>${esc(m.place)}</p>
        </div>
      </section>

      <div class="m-body">
        ${commonCard()}
        ${voiceBlock()}

        <dl class="facts">${[
          ['intention', 'Recherche', m.intention],
          ['couple', 'La relation pour moi', m.couple],
          ['position', 'Position', m.position],
          ['visibility', 'Visibilité', m.visibility],
          ['job', 'Métier', m.job],
          ['zodiac', 'Signe astro', m.zodiac],
          ['height', 'Taille', heightLabel(m.height)],
          ['weight', 'Poids', m.weight ? `${m.weight} kg` : ''],
          ['languages', 'Langues', (m.languages || []).join(', ')],
        ].filter(([, , v]) => v).map(([key, k, v]) => `<div${mark(key)}><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>

        ${m.answer ? `<div class="prompt"><p class="eyebrow">${esc(m.prompt)}</p><blockquote>${esc(m.answer)}</blockquote></div>` : ''}

        ${m.question ? `
          <div class="prompt ask">
            <p class="eyebrow">Sa question</p>
            <p class="ask-q">${esc(m.question)}</p>
            ${answered ? '<p class="ask-done">Réponse envoyée</p>'
              : m.liked || m.connected ? ''
              : `<button class="btn btn-ghost btn-block" type="button" data-act="answer">Répondre</button>
                 <p class="fineprint">Seules les personnes qui montrent leur intérêt peuvent répondre.</p>`}
          </div>` : ''}

        ${m.interests.length ? `<div class="prompt"><p class="eyebrow">Intérêts</p><div class="chips">${m.interests.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div></div>` : ''}

        <button class="btn btn-link btn-block m-report" type="button" data-act="report">Signaler ou bloquer ${esc(m.firstName)}</button>
      </div>

      <div class="m-actions${m.connected ? ' single' : ''}">${actions}</div>
    </article>`;
}

/* ---------- Intérêt (avec réponse à sa question) ---------- */
async function sendLike(answer = '') {
  try {
    const r = await api('like', { body: { id: m.id, answer } });
    m.liked = true;
    if (answer) answered = true;
    if (r.mutual) { m.connected = true; render(); openMatch(); }
    else { render(); toast(`${m.firstName} sera prévenu si c’est réciproque`); }
  } catch (e) { oops(e); }
}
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
  send.addEventListener('click', () => { close(); sendLike(ta.value.trim()); });
  $('#q-skip', sheet).addEventListener('click', () => { close(); sendLike(); });
  ta.focus();
}
function openMatch() {
  openSheet(`
    <p class="eyebrow">C’est réciproque</p>
    <h2 class="match-title">Vous vous <em>plaisez.</em></h2>
    <p class="muted">${esc(m.firstName)} et vous pouvez maintenant vous écrire.</p>
    <div class="actions">
      <a class="btn btn-primary btn-block" href="conversation.html?id=${m.id}"><span>Écrire à ${esc(m.firstName)}</span>${ARROW}</a>
      <button class="btn btn-link btn-block" type="button" data-close>Plus tard</button>
    </div>`);
}

/* ---------- Signaler / bloquer ---------- */
function openReport() {
  const { sheet, close } = openSheet(`
    <h2 class="h2">Signaler ${esc(m.firstName)}</h2>
    <p class="muted small">Il ne sera pas prévenu.</p>
    <fieldset class="choices" style="border:0;padding:0;margin:18px 0 0">
      <legend class="sr-only">Motif</legend>
      ${reasons.map((r) => `<label class="choice"><input type="radio" name="reason" value="${esc(r)}"><span class="dot"></span><span>${esc(r)}</span></label>`).join('')}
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
  $('#send', sheet).addEventListener('click', async () => {
    const reason = sheet.querySelector('input[name=reason]:checked')?.value;
    const block = $('#also-block', sheet).checked;
    try {
      await api('report', { body: { id: m.id, reason, block } });
      close();
      toast('Merci. Notre équipe vérifie sous 24 h');
      if (block) setTimeout(() => (location.href = 'app.html'), 1200);
    } catch (e) { oops(e); }
  });
}
function openMore() {
  const { sheet, close } = openSheet(`
    <h2 class="h2">${esc(m.firstName)}</h2>
    <p class="muted small">Il ne sera pas prévenu.</p>
    <div class="actions">
      <button class="btn btn-ghost btn-block" type="button" id="s-report">Signaler</button>
      <button class="btn btn-ghost btn-block" type="button" id="s-block">Bloquer</button>
      <button class="btn btn-link btn-block" type="button" data-close>Annuler</button>
    </div>`);
  $('#s-report', sheet).addEventListener('click', () => { close(); openReport(); });
  $('#s-block', sheet).addEventListener('click', async () => {
    try { await api('block', { body: { id: m.id } }); close(); toast(`${m.firstName} est bloqué`); setTimeout(() => (location.href = 'app.html'), 1100); }
    catch (e) { oops(e); }
  });
}

/* ---------- Événements ---------- */
const ACTIONS = {
  common() {
    commonOpen = !commonOpen;
    const btn = $('.cc-head');
    btn.setAttribute('aria-expanded', String(commonOpen));
    btn.querySelector('.cc-plus').textContent = commonOpen ? '−' : '+';
    $('#cc-list').hidden = !commonOpen;
  },
  voice() {
    const a = $('#audio'), b = $('.voice-play'), box = $('#voice');
    if (!a.paused) { a.pause(); return; }
    a.onplay = () => { box.classList.add('playing'); b.innerHTML = PAUSE; };
    a.onpause = a.onended = () => { box.classList.remove('playing'); b.innerHTML = PLAY; };
    a.play().catch(() => toast('Lecture impossible'));
  },
  like: () => (m.question && !answered ? openQuestion() : sendLike()),
  answer: () => openQuestion(),
  async wink() {
    try {
      const r = await sendWink(m.id);
      if (r === 'sent' || r === 'mutual') m.winked = true;
      if (r === 'mutual') { m.connected = true; render(); return openMatch(); }
      render();
      toast(winkMessage(r, m.firstName));
    } catch (e) { oops(e); }
  },
  async pass() {
    try {
      await api('pass', { body: { id: m.id } });
      toast('Profil passé');
      setTimeout(() => (history.length > 1 ? history.back() : (location.href = 'app.html')), 700);
    } catch (e) { oops(e); }
  },
  more: () => openMore(),
  report: () => openReport(),
};

app.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act) ACTIONS[act]?.();
});
// Carrousel : met à jour l'indicateur de photo
app.addEventListener('scroll', (e) => {
  if (e.target.id !== 'track') return;
  const i = Math.round(e.target.scrollLeft / e.target.clientWidth);
  app.querySelectorAll('.m-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
}, true);

(async () => {
  loading(app);
  try {
    const [me, member, cfg] = await Promise.all([api('me'), api('member', { query: { id } }), api('config')]);
    applySettings(me.settings);
    m = member;
    reasons = cfg.reasons;
    render();
    // Depuis Voisins : « Intéressé » ouvre directement sa question
    if (params.get('act') === 'like' && !m.liked && !m.connected) ACTIONS.like();
  } catch (e) {
    app.innerHTML = `<div class="view"><div class="topbar"><a class="icon-btn" href="app.html" aria-label="Retour">${ICON.back}</a></div><p class="muted">${esc(e.message)}</p></div>`;
  }
})();
