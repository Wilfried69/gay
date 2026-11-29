import { $, load, applySettings, registerSW, toast } from './common.js';

const state = load();
applySettings(state.settings);
registerSW();

// Déjà inscrit : on propose directement le profil.
if (state.user) {
  const cta = $('#cta');
  cta.querySelector('span').textContent = 'Voir mon profil';
  cta.href = 'profil.html';
  $('#login').hidden = true;
} else {
  // Pas encore de connexion réelle : elle arrivera avec l'API PHP (lien envoyé par email).
  $('#login').addEventListener('click', (e) => {
    e.preventDefault();
    toast('La connexion arrivera avec le serveur');
  });
}
