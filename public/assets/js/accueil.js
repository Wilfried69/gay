import { $, load, applySettings, registerSW } from './common.js';

const state = load();
applySettings(state.settings);
registerSW();

// Déjà inscrit : on propose directement le profil.
if (state.user) {
  const cta = $('#cta');
  cta.querySelector('span').textContent = 'Continuer';
  cta.href = 'app.html';
  $('#login').hidden = true;
}
