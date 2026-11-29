// Page « Messages » : toutes les conversations ouvertes (intérêt réciproque).
import { $, api, oops, applySettings, registerSW, tabbar, loading } from './common.js';
import { convRow } from './ui.js';

registerSW();
const app = $('#app');

(async () => {
  loading(app);
  try {
    const [me, chats] = await Promise.all([api('me'), api('chats')]);
    applySettings(me.settings);
    app.innerHTML = `
      <div class="topbar"><h1 class="title">Messages</h1></div>
      ${chats.length
        ? `<div class="conv-list">${chats.map((c) => convRow(c, true)).join('')}</div>`
        : `<div class="empty">
             <p class="eyebrow">Pas encore de conversation</p>
             <p class="muted">Quand un intérêt est réciproque, vous pouvez vous écrire ici.</p>
             <a class="btn btn-primary" href="app.html"><span>Voir mes propositions</span></a>
           </div>`}
      ${tabbar('messages')}
    `;
  } catch (err) { oops(err); }
})();
