// « Mon profil » : un point d'entrée simple vers l'édition de la fiche et la gestion du compte.
import { $, esc, api, oops, applySettings, registerSW, toast, tabbar, photoBox, loading } from './common.js';
import { ICON } from './icons.js';
import { completion } from './fiche.js';

registerSW();
const app = $('#app');
let u;

function render() {
  const verified = u.verification === 'verified';
  const rejected = u.verification === 'rejected';
  const pct = completion(u);
  app.innerHTML = `
    <div class="topbar"><h1 class="title">Mon profil</h1></div>

    <section class="me">
      ${photoBox(u.photos[0]?.url, 'me-photo')}
      <div class="me-id">
        <p class="me-name">${esc(u.firstName)} <span class="age">${u.age ?? ''}</span>${verified ? `<span class="verified" title="Profil vérifié">${ICON.verified}</span>` : ''}</p>
        <p class="me-sub">${esc(u.place || 'Lieu à compléter')}</p>
        <p class="me-status ${verified ? 'ok' : 'wait'}">${verified ? 'Profil vérifié' : rejected ? 'Vérification refusée' : 'Vérification en cours'}</p>
      </div>
    </section>

    <div class="me-gauge" aria-label="Fiche complétée à ${pct} %">
      <div class="me-gauge-bar"><i style="width:${pct}%"></i></div>
      <span>Fiche complétée à <b>${pct} %</b></span>
    </div>

    ${verified ? '' : `
      <div class="notice">
        ${ICON.clock}
        <span>${rejected
          ? '<strong>Vérification refusée</strong>Votre selfie ne correspond pas à vos photos. Écrivez-nous à hello@solaire.app.'
          : '<strong>Vérification en cours</strong>Votre profil sera visible après validation, en général sous 24 h.'}
          ${u.dev && !rejected ? '<br><button type="button" data-act="simulate">Valider (mode local)</button>' : ''}</span>
      </div>`}

    <nav class="hub" aria-label="Mon profil">
      <a class="hub-item" href="editer.html">
        ${ICON.edit}
        <span class="hub-main"><span class="hub-title">Éditer ma fiche profil</span><span class="hub-sub">Photos, infos, question aux candidats, voix</span></span>
        <span class="chev">${ICON.chevR}</span>
      </a>
      <a class="hub-item" href="compte.html">
        ${ICON.lock}
        <span class="hub-main"><span class="hub-title">Gérer mon compte</span><span class="hub-sub">Confidentialité, notifications, blocages, données</span></span>
        <span class="chev">${ICON.chevR}</span>
      </a>
    </nav>

    ${tabbar('profile')}
  `;
}

app.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-act=simulate]')) return;
  try { u = await api('me/dev-verify', { body: {} }); render(); toast('Profil vérifié'); } catch (err) { oops(err); }
});

(async () => {
  loading(app);
  try { u = await api('me'); applySettings(u.settings); render(); } catch (e) { oops(e); }
})();
