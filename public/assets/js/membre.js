import { $, esc, load, applySettings, registerSW, toast, openSheet } from './common.js';
import { ICON, ARROW, SILHOUETTE } from './icons.js';
import { INTENTIONS, MEMBERS, REPORT_REASONS } from './data.js';

const state = load();
applySettings(state.settings);
registerSW();

const app = $('#app');
const id = new URLSearchParams(location.search).get('id') || 'maxime';
const m = MEMBERS[id];
let liked = false;

const photo = ([a, b], cls, label) =>
  `<div class="portrait ${cls}" style="--a:${a};--b:${b}" role="img" aria-label="${esc(label)}">${SILHOUETTE}</div>`;

function render() {
  if (!m) {
    app.innerHTML = `<div class="view"><p class="muted">Ce profil n’est plus disponible.</p><a class="btn btn-link" href="index.html">Retour</a></div>`;
    return;
  }
  const intention = INTENTIONS.find((i) => i.id === m.intention);
  const [p1, p2, p3] = m.photos;
  const [q1, q2] = m.prompts;

  app.innerHTML = `
    <article class="member">
      <div class="m-top">
        <a class="icon-btn" href="javascript:history.back()" aria-label="Retour">${ICON.back}</a>
        <button class="icon-btn" type="button" data-act="more" aria-label="Plus d’options">${ICON.more}</button>
      </div>

      <section class="m-hero">
        ${photo(p1, '', `Photo de ${m.firstName}`)}
        <div class="m-id">
          <h1>${esc(m.firstName)} <span class="age">${m.age}</span>${m.verified ? `<span class="verified" title="Profil vérifié">${ICON.verified}</span>` : ''}</h1>
          <p>${esc(m.city)}${m.district ? ` ${esc(m.district)}` : ''}</p>
        </div>
      </section>

      <div class="m-body">
        <dl class="facts">${[
          ...(intention ? [['Recherche', intention.label]] : []),
          ...(m.couple ? [['Le couple pour moi', m.couple]] : []),
          ...(m.position ? [['Position', m.position]] : []),
          ...(m.visibility ? [['Visibilité', m.visibility]] : []),
          ...m.facts.slice(0, 2),
          ...(m.zodiac ? [['Signe astro', m.zodiac]] : []),
          ...m.facts.slice(2),
        ].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>

        ${q1 ? `<div class="prompt"><p class="eyebrow">${esc(q1.q)}</p><blockquote>${esc(q1.a)}</blockquote></div>` : ''}

        ${p2 ? photo(p2, 'm-inline', `Photo 2 de ${m.firstName}`) : ''}

        ${q2 ? `<div class="prompt"><p class="eyebrow">${esc(q2.q)}</p><blockquote>${esc(q2.a)}</blockquote></div>` : ''}

        ${m.interests.length ? `<div class="prompt"><p class="eyebrow">Intérêts</p><div class="chips">${m.interests.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div></div>` : ''}

        ${p3 ? photo(p3, 'm-inline', `Photo 3 de ${m.firstName}`) : ''}

        <button class="btn btn-link btn-block m-report" type="button" data-act="report">Signaler ou bloquer ${esc(m.firstName)}</button>
      </div>

      <div class="m-actions">
        <button class="btn btn-ghost" type="button" data-act="pass">Passer</button>
        <button class="btn btn-primary" type="button" data-act="like" ${liked ? 'disabled' : ''}><span>${liked ? 'Envoyé' : 'Intéressé'}</span>${ARROW}</button>
      </div>
    </article>`;
}

/* ---------- Actions ---------- */
const ACTIONS = {
  like() {
    liked = true;
    render();
    toast(`${m.firstName} sera prévenu si c’est réciproque`);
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

app.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act) ACTIONS[act]?.();
});

render();
