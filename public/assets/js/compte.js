// « Gérer mon compte » : confidentialité, notifications, comptes bloqués, données, sécurité.
import { $, esc, load, save, reset, applySettings, registerSW, toast, openSheet } from './common.js';
import { ICON, ARROW, SILHOUETTE } from './icons.js';
import { MEMBERS } from './data.js';

const state = load();
applySettings(state.settings);
registerSW();

if (!state.user) location.replace('index.html');

const app = $('#app');
const s = state.settings;
// Notifications activées par défaut
s.notifMessages ??= true; s.notifInterest ??= true; s.notifDaily ??= true;

const maskEmail = (e = '') => { const [a, d] = e.split('@'); return d ? `${a[0]}${'•'.repeat(Math.max(2, a.length - 1))}@${d}` : 'Non renseigné'; };
const toggle = (key, label, hint) => `
  <label class="item">
    <span class="item-main">${label}${hint ? `<small>${hint}</small>` : ''}</span>
    <span class="switch"><input type="checkbox" data-setting="${key}" ${s[key] ? 'checked' : ''}><span></span></span>
  </label>`;
const link = (act, label, hint, cls = '') => `
  <button class="item ${cls}" type="button" data-act="${act}">
    <span class="item-main">${label}${hint ? `<small>${hint}</small>` : ''}</span>
    ${cls ? '' : `<span class="chev">${ICON.chevR}</span>`}
  </button>`;

function render() {
  const blocked = (state.blocked || []).filter((id) => MEMBERS[id]);
  app.innerHTML = `
    <div class="topbar">
      <a class="icon-btn" href="profil.html" aria-label="Retour à Mon profil">${ICON.back}</a>
      <span class="eyebrow">Mon compte</span>
      <span style="width:44px" aria-hidden="true"></span>
    </div>
    <h1 class="title">Gérer mon <em>compte</em></h1>

    <p class="eyebrow acc-h">Connexion</p>
    <div class="group">
      <div class="item"><span class="item-main">Email<small>${esc(maskEmail(state.user.email))}</small></span></div>
    </div>

    <p class="eyebrow acc-h">Confidentialité</p>
    <div class="group">
      ${toggle('discreet', 'Mode discret', 'Titre et notifications neutres')}
      ${toggle('paused', 'Profil en pause', 'Vous n’apparaissez plus, vos conversations restent')}
    </div>

    <p class="eyebrow acc-h">Notifications</p>
    <div class="group">
      ${toggle('notifMessages', 'Nouveaux messages')}
      ${toggle('notifInterest', 'Intérêts et clins d’œil')}
      ${toggle('notifDaily', 'Propositions du jour')}
    </div>

    <p class="eyebrow acc-h">Comptes bloqués · ${blocked.length}</p>
    <div class="group">
      ${blocked.length ? blocked.map((id) => {
        const m = MEMBERS[id]; const [a, b] = m.photos[0];
        return `<div class="item"><span class="portrait acc-av" style="--a:${a};--b:${b}">${SILHOUETTE}</span><span class="item-main">${esc(m.firstName)}, ${m.age}</span><button class="acc-unblock" type="button" data-unblock="${esc(id)}">Débloquer</button></div>`;
      }).join('') : '<div class="item"><span class="item-main muted">Personne pour l’instant</span></div>'}
    </div>

    <p class="eyebrow acc-h">Aide</p>
    <div class="group">
      ${link('safety', 'Conseils de sécurité', 'Avant et pendant un rendez-vous')}
      <a class="item" href="conditions.html"><span class="item-main">Conditions d’utilisation</span><span class="chev">${ICON.chevR}</span></a>
      <a class="item" href="confidentialite.html"><span class="item-main">Confidentialité</span><span class="chev">${ICON.chevR}</span></a>
    </div>

    <p class="eyebrow acc-h">Mes données</p>
    <div class="group">
      ${link('export', 'Télécharger mes données', 'Un fichier avec tout ce que Solaire sait de vous')}
      ${link('logout', 'Déconnexion', '', 'plain')}
      ${link('delete', 'Supprimer le compte', 'Tout est effacé définitivement', 'danger')}
    </div>
  `;
}

app.addEventListener('change', (e) => {
  const key = e.target.dataset?.setting;
  if (!key) return;
  s[key] = e.target.checked;
  save(state);
  applySettings(s);
  if (key === 'paused') toast(e.target.checked ? 'Profil en pause' : 'Profil de nouveau visible');
  else toast('Enregistré');
});

app.addEventListener('click', (e) => {
  const un = e.target.closest('[data-unblock]')?.dataset.unblock;
  if (un) {
    state.blocked = (state.blocked || []).filter((x) => x !== un);
    save(state); render(); toast(`${MEMBERS[un].firstName} est débloqué`);
    return;
  }
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'logout') location.href = 'index.html'; // Plus tard : fermeture de la session côté serveur
  if (act === 'safety') {
    openSheet(`
      <h2 class="h2">Conseils de sécurité</h2>
      <ol class="guide-steps" style="margin-top:16px">
        <li><b>Lieu public</b><span>Pour un premier rendez-vous, un bar ou un café fréquenté.</span></li>
        <li><b>Prévenez un proche</b><span>Dites où vous allez et avec qui.</span></li>
        <li><b>Gardez vos infos</b><span>Pas d’adresse, de numéro ni d’argent tant que la confiance n’est pas là.</span></li>
        <li><b>Un doute ?</b><span>Signalez le profil. Notre équipe vérifie sous 24 h.</span></li>
      </ol>
      <div class="actions"><button class="btn btn-ghost btn-block" type="button" data-close>Fermer</button></div>`);
  }
  if (act === 'export') {
    // Plus tard : l'export complet est préparé par le serveur et envoyé par email.
    const data = { ...state, exportedAt: new Date().toISOString() };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'solaire-mes-donnees.json' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Fichier téléchargé');
  }
  if (act === 'delete') {
    const { sheet, close } = openSheet(`
      <h2 class="h2">Supprimer votre compte ?</h2>
      <p class="muted">Votre profil, vos photos et vos conversations seront effacés définitivement.</p>
      <div class="actions">
        <button class="btn btn-danger btn-block" type="button" id="confirm"><span>Supprimer</span>${ARROW}</button>
        <button class="btn btn-ghost btn-block" type="button" data-close>Annuler</button>
      </div>`);
    $('#confirm', sheet).addEventListener('click', () => { reset(); close(); location.replace('index.html'); });
  }
});

render();
