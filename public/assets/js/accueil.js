import { $, api, applySettings, registerSW } from './common.js';

registerSW();
// Déjà connecté : on propose de continuer
api('me', { quiet: true }).then((me) => {
  applySettings(me.settings);
  const cta = $('#cta');
  cta.querySelector('span').textContent = 'Continuer';
  cta.href = 'app.html';
  $('#login').hidden = true;
}).catch(() => {});
