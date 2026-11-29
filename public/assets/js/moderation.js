// Modération : valider les profils (selfie + photos), les nouvelles photos, traiter les signalements.
import { $, esc, api, oops, toast, loading } from './common.js';
import { ARROW } from './icons.js';

const app = $('#app');

function loginView(msg = '') {
  app.innerHTML = `
    <div class="topbar"></div>
    <h1 class="title"><em>Modération</em></h1>
    <form id="login" class="stack" style="--gap:18px;margin-top:26px">
      <div class="field"><label class="label" for="pw">Mot de passe</label><input class="input" id="pw" type="password" autocomplete="current-password" required></div>
      <p class="error" role="alert">${esc(msg)}</p>
      <button class="btn btn-primary btn-block" type="submit"><span>Entrer</span>${ARROW}</button>
    </form>`;
  $('#pw').focus();
}

function view(q) {
  const total = q.profiles.length + q.photos.length + q.reports.length;
  app.innerHTML = `
    <div class="topbar"><span class="eyebrow">Modération · ${total} à traiter</span><button class="btn btn-link" type="button" data-act="logout" style="min-height:44px">Quitter</button></div>
    <h1 class="title">À <em>traiter</em></h1>

    <section class="mod-section">
      <p class="eyebrow">Profils à vérifier · ${q.profiles.length}</p>
      ${q.profiles.length ? q.profiles.map((p) => `
        <article class="mod-card">
          <p class="mod-name">${esc(p.firstName)}, ${p.age} <span class="muted small">· ${esc(p.place)} · ${esc(p.createdAt)}</span></p>
          <p class="small">Geste demandé : <b>${esc(p.gesture || 'aucun selfie')}</b></p>
          <div class="mod-photos">
            ${p.selfie ? `<figure><img src="${esc(p.selfie)}" alt="Selfie"><figcaption>Selfie</figcaption></figure>` : ''}
            ${p.photos.map((ph, i) => `<figure><img src="${esc(ph.url)}" alt="Photo ${i + 1}"><figcaption>Photo ${i + 1}</figcaption></figure>`).join('')}
          </div>
          <p class="fineprint">Le selfie correspond-il aux photos, avec le bon geste ? Pas de nudité, pas de mineur.</p>
          <div class="mod-actions">
            <button class="btn btn-ghost" type="button" data-profile="${p.id}" data-ok="0">Refuser</button>
            <button class="btn btn-primary" type="button" data-profile="${p.id}" data-ok="1"><span>Valider</span></button>
          </div>
        </article>`).join('') : '<p class="muted small">Rien à vérifier.</p>'}
    </section>

    <section class="mod-section">
      <p class="eyebrow">Nouvelles photos · ${q.photos.length}</p>
      <div class="mod-grid">
        ${q.photos.length ? q.photos.map((ph) => `
          <article class="mod-card">
            <img class="mod-single" src="${esc(ph.url)}" alt="Photo de ${esc(ph.firstName)}">
            <p class="small">${esc(ph.firstName)}</p>
            <div class="mod-actions">
              <button class="btn btn-ghost" type="button" data-photo="${ph.id}" data-ok="0">Retirer</button>
              <button class="btn btn-primary" type="button" data-photo="${ph.id}" data-ok="1"><span>OK</span></button>
            </div>
          </article>`).join('') : '<p class="muted small">Rien à vérifier.</p>'}
      </div>
    </section>

    <section class="mod-section">
      <p class="eyebrow">Signalements · ${q.reports.length}</p>
      ${q.reports.length ? q.reports.map((r) => `
        <article class="mod-card">
          <p class="mod-name">${esc(r.to)} <span class="muted small">· signalé ${r.count} fois</span></p>
          <p class="small">« ${esc(r.reason)} » par ${esc(r.from)} · ${esc(r.at)}</p>
          <div class="mod-actions">
            <button class="btn btn-ghost" type="button" data-report="${r.id}" data-action="dismiss">Ignorer</button>
            <button class="btn btn-danger" type="button" data-report="${r.id}" data-action="ban"><span>Bannir</span></button>
          </div>
        </article>`).join('') : '<p class="muted small">Aucun signalement.</p>'}
    </section>`;
}

async function refresh() {
  try { view(await api('admin/queue', { quiet: true })); }
  catch (e) { if (e.status === 403) loginView(); else oops(e); }
}

app.addEventListener('submit', async (e) => {
  e.preventDefault();
  try { await api('admin/login', { body: { password: $('#pw').value } }); refresh(); }
  catch (err) { loginView(err.message); }
});
app.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  try {
    if (b.dataset.profile) { await api('admin/profile', { body: { id: Number(b.dataset.profile), approve: b.dataset.ok === '1' } }); toast(b.dataset.ok === '1' ? 'Profil validé' : 'Profil refusé'); }
    else if (b.dataset.photo) { await api('admin/photo', { body: { id: Number(b.dataset.photo), approve: b.dataset.ok === '1' } }); toast('Fait'); }
    else if (b.dataset.report) { await api('admin/report', { body: { id: Number(b.dataset.report), action: b.dataset.action } }); toast(b.dataset.action === 'ban' ? 'Membre banni' : 'Signalement ignoré'); }
    else if (b.dataset.act === 'logout') { await api('admin/logout', { body: {} }); return loginView(); }
    else return;
    refresh();
  } catch (err) { oops(err); }
});

loading(app);
refresh();
