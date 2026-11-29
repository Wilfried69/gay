// « Gérer mon compte » : confidentialité, déconnexion, suppression (sera enrichi plus tard).
import { $, load, save, reset, applySettings, registerSW, toast, openSheet } from './common.js';
import { ICON, ARROW } from './icons.js';

const state = load();
applySettings(state.settings);
registerSW();

if (!state.user) location.replace('index.html');

const app = $('#app');

const toggle = (key, label, hint, on) => `
  <label class="item">
    <span class="item-main">${label}<small>${hint}</small></span>
    <span class="switch"><input type="checkbox" data-setting="${key}" ${on ? 'checked' : ''}><span></span></span>
  </label>`;

function render() {
  const s = state.settings;
  app.innerHTML = `
    <div class="topbar">
      <a class="icon-btn" href="profil.html" aria-label="Retour à Mon profil">${ICON.back}</a>
      <span class="eyebrow">Mon compte</span>
      <span style="width:44px" aria-hidden="true"></span>
    </div>
    <h1 class="title">Gérer mon <em>compte</em></h1>

    <p class="eyebrow" style="margin-top:26px">Confidentialité</p>
    <div class="group">
      ${toggle('discreet', 'Mode discret', 'Titre et notifications neutres', s.discreet)}
      ${toggle('paused', 'Profil en pause', 'Vous n’apparaissez plus, vos conversations restent', s.paused)}
    </div>

    <p class="eyebrow" style="margin-top:28px">Compte</p>
    <div class="group">
      <button class="item" type="button" data-act="logout"><span class="item-main">Déconnexion</span></button>
      <button class="item danger" type="button" data-act="delete"><span class="item-main">Supprimer le compte</span></button>
    </div>
  `;
}

app.addEventListener('change', (e) => {
  const key = e.target.dataset?.setting;
  if (!key) return;
  state.settings[key] = e.target.checked;
  save(state);
  applySettings(state.settings);
  if (key === 'paused') toast(e.target.checked ? 'Profil en pause' : 'Profil de nouveau visible');
});

app.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'logout') location.href = 'index.html'; // Plus tard : fermeture de la session côté serveur
  if (act === 'delete') {
    const { sheet, close } = openSheet(`
      <h2 class="h2">Supprimer votre compte ?</h2>
      <p class="muted">Tout sera effacé définitivement.</p>
      <div class="actions">
        <button class="btn btn-danger btn-block" type="button" id="confirm"><span>Supprimer</span>${ARROW}</button>
        <button class="btn btn-ghost btn-block" type="button" data-close>Annuler</button>
      </div>`);
    $('#confirm', sheet).addEventListener('click', () => { reset(); close(); location.replace('index.html'); });
  }
});

render();
