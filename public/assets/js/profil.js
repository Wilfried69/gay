// « Mon profil » : un point d'entrée simple vers l'édition de la fiche et la gestion du compte.
import { $, esc, load, save, applySettings, registerSW, ageFrom, toast, tabbar } from './common.js';
import { ICON, SILHOUETTE } from './icons.js';
import { completion, placeLabel } from './fiche.js';

const state = load();
applySettings(state.settings);
registerSW();

if (!state.user) location.replace('index.html');

const app = $('#app');

function render() {
  const u = state.user;
  if (!u) return;
  const age = ageFrom(u.birthdate);
  const verified = state.verification === 'verified';
  const pct = completion(u);
  const main = (u.photos || [])[0];

  app.innerHTML = `
    <div class="topbar">
      <h1 class="title">Mon profil</h1>
    </div>

    <section class="me">
      <span class="me-photo portrait" style="--a:#2E2822;--b:#9C8466">${main ? `<img src="${esc(main)}" alt="">` : SILHOUETTE}</span>
      <div class="me-id">
        <p class="me-name">${esc(u.firstName)} <span class="age">${age ?? ''}</span>${verified ? `<span class="verified" title="Profil vérifié">${ICON.verified}</span>` : ''}</p>
        <p class="me-sub">${esc(placeLabel(u) || 'Lieu à compléter')}</p>
        <p class="me-status ${verified ? 'ok' : 'wait'}">${verified ? 'Profil vérifié' : 'Vérification en cours'}</p>
      </div>
    </section>

    <div class="me-gauge" aria-label="Fiche complétée à ${pct} %">
      <div class="me-gauge-bar"><i style="width:${pct}%"></i></div>
      <span>Fiche complétée à <b>${pct} %</b></span>
    </div>

    ${verified ? '' : `
      <div class="notice">
        ${ICON.clock}
        <span><strong>Vérification en cours</strong>Votre profil sera visible après validation.<br><button type="button" data-act="simulate">Valider (démo)</button></span>
      </div>`}

    <nav class="hub" aria-label="Mon profil">
      <a class="hub-item" href="editer.html">
        ${ICON.edit}
        <span class="hub-main"><span class="hub-title">Éditer ma fiche profil</span><span class="hub-sub">Photos, infos, présentation, question, voix</span></span>
        <span class="chev">${ICON.chevR}</span>
      </a>
      <a class="hub-item" href="compte.html">
        ${ICON.lock}
        <span class="hub-main"><span class="hub-title">Gérer mon compte</span><span class="hub-sub">Confidentialité, déconnexion, suppression</span></span>
        <span class="chev">${ICON.chevR}</span>
      </a>
    </nav>

    ${tabbar('profile')}
  `;
}

app.addEventListener('click', (e) => {
  if (e.target.closest('[data-act=simulate]')) {
    state.verification = 'verified';
    save(state);
    render();
    toast('Profil vérifié');
  }
});

render();
