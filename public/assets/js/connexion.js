// Connexion sans mot de passe : un lien est envoyé par email.
import { $, esc, load, applySettings, registerSW, toast } from './common.js';
import { ICON, ARROW } from './icons.js';

const state = load();
applySettings(state.settings);
registerSW();

const app = $('#app');
let sentTo = '';

function render() {
  app.innerHTML = sentTo ? `
    <div class="topbar"><button class="icon-btn" type="button" data-act="back" aria-label="Retour">${ICON.back}</button></div>
    <h1 class="title">Vérifiez vos <em>emails</em></h1>
    <p class="lead muted" style="margin-top:12px">Nous avons envoyé un lien de connexion à <strong style="color:var(--ink)">${esc(sentTo)}</strong>. Il est valable 15 minutes.</p>
    <div class="stack" style="--gap:10px;margin-top:30px">
      <button class="btn btn-primary btn-block" type="button" data-act="open"><span>Ouvrir le lien (démo)</span>${ARROW}</button>
      <button class="btn btn-link btn-block" type="button" data-act="resend">Je n’ai rien reçu, renvoyer</button>
    </div>
    <p class="fineprint">Pensez à regarder dans vos indésirables.</p>`
  : `
    <div class="topbar"><a class="icon-btn" href="index.html" aria-label="Retour à l’accueil">${ICON.back}</a></div>
    <h1 class="title"><em>Connexion</em></h1>
    <p class="lead muted" style="margin-top:12px">Pas de mot de passe : entrez votre email, nous vous envoyons un lien.</p>
    <form id="f" class="stack" style="--gap:20px;margin-top:30px" novalidate>
      <div class="field">
        <label class="label" for="email">Email</label>
        <input class="input" id="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="send" required value="${esc(state.user?.email || '')}">
      </div>
      <p class="error" id="err" role="alert"></p>
      <button class="btn btn-primary btn-block" type="submit"><span>Recevoir mon lien</span>${ARROW}</button>
    </form>
    <p class="muted small center" style="margin-top:28px">Pas encore de compte ? <a href="inscription.html" style="color:var(--ink)">Créer mon profil</a></p>`;
  $('#email')?.focus();
}

app.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = $('#email').value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { $('#err').textContent = 'Email invalide.'; return; }
  // Plus tard : appel à l'API, qui envoie le lien (même réponse que l'email existe ou non, par sécurité).
  sentTo = email;
  render();
});
app.addEventListener('input', () => { const e = $('#err'); if (e) e.textContent = ''; });
app.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'back') { sentTo = ''; render(); }
  if (act === 'resend') toast('Nouveau lien envoyé');
  if (act === 'open') {
    if (state.user) location.href = 'app.html';
    else { toast('Aucun compte avec cet email'); setTimeout(() => (location.href = 'inscription.html'), 1100); }
  }
});

render();
