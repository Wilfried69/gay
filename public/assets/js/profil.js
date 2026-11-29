import { $, esc, load, save, reset, applySettings, registerSW, ageFrom, toast, openSheet } from './common.js';
import { ICON } from './icons.js';
import { INTENTIONS } from './data.js';

const state = load();
applySettings(state.settings);
registerSW();

if (!state.user) location.replace('index.html');

const app = $('#app');

function render() {
  const u = state.user;
  if (!u) return;
  const age = ageFrom(u.birthdate);
  const intention = INTENTIONS.find((i) => i.id === u.intention);
  const verified = state.verification === 'verified';
  const [main, ...others] = u.photos || [];
  const s = state.settings;

  app.innerHTML = `
    <div class="topbar">
      <a class="brand" href="index.html" aria-label="Accueil Alcôve">${ICON.arch}<span class="brand-name">Alcôve</span></a>
      <button class="icon-btn" type="button" data-act="edit" aria-label="Modifier mon profil">${ICON.edit}</button>
    </div>

    ${verified ? '' : `
      <div class="notice">
        ${ICON.clock}
        <span>
          <strong>Vérification en cours</strong>
          Notre équipe valide ton selfie et tes photos, généralement en quelques heures. Ton profil reste invisible jusque-là.
          <br><button type="button" data-act="simulate">Simuler la validation (démo)</button>
        </span>
      </div>`}

    <p class="eyebrow" style="margin-bottom:12px">Aperçu · comme les autres te voient</p>
    <article class="card">
      <div class="card-photo portrait" style="--a:#2E2822;--b:#9C8466">
        ${main ? `<img src="${esc(main)}" alt="Ta photo principale">` : ''}
        <div class="card-id">
          <h2>${esc(u.firstName)} <span class="age">${age ?? ''}</span>${verified ? `<span class="verified" title="Profil vérifié">${ICON.verified}</span>` : ''}</h2>
          <p>${verified ? 'Profil vérifié' : 'En attente de vérification'}</p>
        </div>
      </div>
      <div class="card-body">
        <div class="chips">
          ${intention ? `<span class="chip accent">${ICON.heart}${esc(intention.label)}</span>` : ''}
          ${s.showDistance ? `<span class="chip">${ICON.pin}Distance arrondie</span>` : ''}
        </div>
        <div class="prompt">
          <p class="eyebrow">${esc(u.prompt)}</p>
          <blockquote>${esc(u.answer)}</blockquote>
        </div>
        ${u.interests?.length ? `
          <div class="prompt">
            <p class="eyebrow">Centres d’intérêt</p>
            <div class="chips">${u.interests.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>
          </div>` : ''}
        ${others.length ? `
          <div class="prompt">
            <p class="eyebrow">Photos</p>
            <div class="gallery">${others.map((p, i) => `<img src="${esc(p)}" alt="Photo ${i + 2}" loading="lazy">`).join('')}</div>
          </div>` : ''}
      </div>
    </article>

    <p class="eyebrow" style="margin-top:32px">Confidentialité</p>
    <div class="group">
      ${toggle('discreet', ICON.eyeOff, 'Mode discret', 'Titre et notifications neutres', s.discreet)}
      ${toggle('showDistance', ICON.pin, 'Afficher ma distance', 'Toujours arrondie, jamais exacte', s.showDistance)}
      ${toggle('paused', ICON.pause, 'Mettre mon profil en pause', 'Tu deviens invisible, tes conversations restent', s.paused)}
    </div>

    <p class="eyebrow" style="margin-top:28px">Apparence</p>
    <div class="group" style="padding:12px">
      <div class="segmented" role="group" aria-label="Thème">
        ${[['auto', 'Automatique'], ['light', 'Clair'], ['dark', 'Sombre']].map(([v, l]) =>
          `<button type="button" data-theme="${v}" aria-pressed="${s.theme === v}">${l}</button>`).join('')}
      </div>
    </div>

    <p class="eyebrow" style="margin-top:28px">Compte</p>
    <div class="group">
      <button class="item" type="button" data-act="edit">${ICON.edit}<span class="item-main">Modifier mon profil</span><span class="chev">${ICON.chevR}</span></button>
      <button class="item" type="button" data-act="logout">${ICON.logout}<span class="item-main">Se déconnecter</span></button>
      <button class="item danger" type="button" data-act="delete">${ICON.trash}<span class="item-main">Supprimer mon compte<small>Toutes tes données sont effacées</small></span></button>
    </div>

    <p class="center small muted" style="margin-top:32px">Inscrit depuis le ${new Date(u.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
  `;
}

function toggle(key, icon, label, hint, on) {
  return `<label class="item">
    ${icon}
    <span class="item-main">${label}<small>${hint}</small></span>
    <span class="switch"><input type="checkbox" data-setting="${key}" ${on ? 'checked' : ''}><span></span></span>
  </label>`;
}

/* ---------- Actions ---------- */
app.addEventListener('change', (e) => {
  const key = e.target.dataset?.setting;
  if (!key) return;
  state.settings[key] = e.target.checked;
  save(state);
  applySettings(state.settings);
  if (key === 'showDistance') render();
  if (key === 'paused') toast(e.target.checked ? 'Profil en pause' : 'Profil de nouveau visible');
});

app.addEventListener('click', (e) => {
  const theme = e.target.closest('[data-theme]')?.dataset.theme;
  if (theme) {
    state.settings.theme = theme;
    save(state);
    applySettings(state.settings);
    render();
    return;
  }
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act) ACTIONS[act]?.();
});

const ACTIONS = {
  edit: () => toast('La modification arrive bientôt'),
  simulate() {
    state.verification = 'verified';
    save(state);
    render();
    toast('Profil vérifié');
  },
  logout() {
    // Plus tard : appel à l'API pour fermer la session.
    location.href = 'index.html';
  },
  delete() {
    const { sheet, close } = openSheet(`
      <h2 class="h2">Supprimer ton compte ?</h2>
      <p class="muted">Ton profil, tes photos et tes conversations seront définitivement effacés. Cette action est irréversible.</p>
      <div class="actions">
        <button class="btn btn-block" type="button" id="confirm" style="background:var(--danger);color:#fff">Supprimer définitivement</button>
        <button class="btn btn-ghost btn-block" type="button" data-close>Annuler</button>
      </div>`);
    $('#confirm', sheet).addEventListener('click', () => {
      reset();
      close();
      location.replace('index.html');
    });
  },
};

render();
