// Espace « Voisins » : tous les profils autour de vous, à passer, à marquer d'un intérêt ou d'un clin d'œil.
import { $, esc, api, oops, applySettings, registerSW, toast, tabbar, photoBox, loading } from './common.js';
import { WINK_ICON, sendWink, winkMessage } from './wink.js';
import { badge, profileLink } from './ui.js';

registerSW();
const app = $('#app');
let data;

const row = (c) => {
  const href = profileLink(c.id);
  return `
    <article class="near-row" data-id="${c.id}">
      <a class="near-thumb" href="${href}" aria-label="Voir le profil de ${esc(c.firstName)}">${photoBox(c.photo)}</a>
      <div class="near-info">
        <a class="near-name" href="${href}">${esc(c.firstName)} <span class="age">${c.age}</span>${badge(c.verified)}</a>
        <span class="near-place">${esc(c.place)}</span>
        <span class="near-meta"><em>${c.commons}</em> en commun${c.likedYou ? ' · <b>Il vous a remarqué</b>' : c.winkedYou ? ' · <b>Clin d’œil reçu</b>' : ''}</span>
        <div class="near-actions">
          ${c.liked
            ? '<span class="near-sent">Intérêt envoyé</span>'
            : `<button class="near-btn" type="button" data-pass="${c.id}" aria-label="Passer ${esc(c.firstName)}">Passer</button>
               <button class="near-btn wink ${c.winked ? 'on' : ''}" type="button" data-wink="${c.id}" aria-label="Clin d’œil à ${esc(c.firstName)}">${WINK_ICON}</button>
               <a class="near-btn like" href="${href}&act=like">Intéressé</a>`}
        </div>
      </div>
    </article>`;
};

function render() {
  const near = data.members.filter((c) => c.rank <= 1);
  const far = data.members.filter((c) => c.rank > 1);
  const group = (label, list) => (list.length ? `
    <section class="near-group">
      <p class="eyebrow">${label} · ${list.length}</p>
      <div class="near-list">${list.map(row).join('')}</div>
    </section>` : '');
  app.innerHTML = `
    <div class="topbar"><h1 class="title">Voisins</h1></div>
    <p class="muted small" style="margin:-8px 0 22px">Les profils autour de vous${data.from ? `, à partir de ${esc(data.from)}` : ''}. Seul l’arrondissement est affiché, jamais la position.</p>
    ${data.members.length ? group('Voisins', near) + group('Ailleurs', far) : `
      <div class="empty">
        <p class="eyebrow">Vous avez tout vu</p>
        <p class="muted">De nouveaux profils arrivent chaque jour. Revenez demain.</p>
      </div>`}
    ${tabbar('nearby')}
  `;
}

app.addEventListener('click', async (e) => {
  const w = e.target.closest('[data-wink]');
  const p = e.target.closest('[data-pass]');
  if (!w && !p) return;
  const id = Number((w || p).dataset.wink || (w || p).dataset.pass);
  const c = data.members.find((x) => x.id === id);
  try {
    if (w) {
      const r = await sendWink(id);
      toast(winkMessage(r, c.firstName));
      if (r === 'mutual') return setTimeout(() => (location.href = `conversation.html?id=${id}`), 900);
      if (r === 'sent') c.winked = true;
      return render();
    }
    await api('pass', { body: { id } });
    toast(`${c.firstName} passé`);
    app.querySelector(`.near-row[data-id="${id}"]`)?.classList.add('leaving');
    data.members = data.members.filter((x) => x.id !== id);
    setTimeout(render, 260);
  } catch (err) { oops(err); }
});

(async () => {
  loading(app);
  try {
    const [me, d] = await Promise.all([api('me'), api('nearby')]);
    applySettings(me.settings);
    data = d;
    render();
  } catch (err) { oops(err); }
})();
