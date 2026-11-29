// Connexion sans mot de passe : un lien est envoyé par email.
import { $, esc, api, registerSW, toast, oops } from './common.js';
import { ICON, ARROW } from './icons.js';

registerSW();

const app = $('#app');
let sentTo = '';
let devLink = null;
const expired = new URLSearchParams(location.search).get('lien') === 'expire';

function render() {
  app.innerHTML = sentTo ? `
    <div class="topbar"><button class="icon-btn" type="button" data-act="back" aria-label="Retour">${ICON.back}</button></div>
    <h1 class="title">Vérifiez vos <em>emails</em></h1>
    <p class="lead muted" style="margin-top:12px">Si un compte existe pour <strong style="color:var(--ink)">${esc(sentTo)}</strong>, un lien de connexion vient d’y être envoyé. Il est valable 15 minutes.</p>
    <div class="stack" style="--gap:10px;margin-top:30px">
      ${devLink ? `<a class="btn btn-primary btn-block" href="${esc(devLink)}"><span>Ouvrir le lien (mode local)</span>${ARROW}</a>` : ''}
      <button class="btn btn-link btn-block" type="button" data-act="resend">Je n’ai rien reçu, renvoyer</button>
    </div>
    <p class="fineprint">Pensez à regarder dans vos indésirables.</p>`
  : `
    <div class="topbar"><a class="icon-btn" href="index.html" aria-label="Retour à l’accueil">${ICON.back}</a></div>
    <h1 class="title"><em>Connexion</em></h1>
    <p class="lead muted" style="margin-top:12px">Pas de mot de passe : entrez votre email, nous vous envoyons un lien.</p>
    ${expired ? '<div class="notice" style="margin-top:18px"><span><strong>Lien expiré ou déjà utilisé</strong>Demandez-en un nouveau ci-dessous.</span></div>' : ''}
    <form id="f" class="stack" style="--gap:20px;margin-top:30px" novalidate>
      <div class="field">
        <label class="label" for="email">Email</label>
        <input class="input" id="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="send" required>
      </div>
      <p class="error" id="err" role="alert"></p>
      <button class="btn btn-primary btn-block" type="submit"><span>Recevoir mon lien</span>${ARROW}</button>
    </form>
    <p class="muted small center" style="margin-top:28px">Pas encore de compte ? <a href="inscription.html" style="color:var(--ink)">Créer mon profil</a></p>`;
  $('#email')?.focus();
}

async function request(email) {
  const r = await api('auth/request', { body: { email } });
  sentTo = email;
  devLink = r.devLink;
  render();
}
app.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#email').value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { $('#err').textContent = 'Email invalide.'; return; }
  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true;
  try { await request(email); } catch (err) { $('#err').textContent = err.message; btn.disabled = false; }
});
app.addEventListener('input', () => { const e = $('#err'); if (e) e.textContent = ''; });
app.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'back') { sentTo = ''; render(); }
  if (act === 'resend') request(sentTo).then(() => toast('Nouveau lien envoyé')).catch(oops);
});

render();
