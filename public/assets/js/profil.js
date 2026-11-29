import { $, esc, load, save, reset, applySettings, registerSW, ageFrom, toast, openSheet, tabbar } from './common.js';
import { ICON, ARROW, SILHOUETTE } from './icons.js';
import { INTENTIONS, MEMBERS } from './data.js';

const state = load();
applySettings(state.settings);
registerSW();

if (!state.user) location.replace('index.html');

const app = $('#app');

function render() {
  const u = state.user;
  if (!u) return;
  const age = ageFrom(u.birthdate);
  const intention = INTENTIONS.find((i) => i.id === u.intention);
  const verified = state.verification === 'verified';
  const [main, ...others] = u.photos || [];
  const s = state.settings;

  app.innerHTML = `
    <div class="topbar">
      <a class="brand" href="app.html" aria-label="Solaire, aujourd’hui">${ICON.mark}<span class="brand-name">Solaire</span></a>
      <button class="icon-btn" type="button" data-act="edit" aria-label="Modifier mon profil">${ICON.edit}</button>
    </div>

    ${verified ? '' : `
      <div class="notice">
        ${ICON.clock}
        <span>
          <strong>Vérification en cours</strong>
          Votre profil sera visible après validation.
          <br><button type="button" data-act="simulate">Valider (démo)</button>
        </span>
      </div>`}

    <section class="daily-card">
      <p class="eyebrow">Ma question</p>
      ${u.question && !editingDaily
        ? `<p class="ask-q">${esc(u.question)}</p><button class="btn btn-link" type="button" data-act="dailyEdit" style="padding:0">Modifier</button>`
        : `<textarea class="textarea" id="daily" maxlength="120" placeholder="Une question pour ceux qui s’intéressent à vous">${esc(u.question || '')}</textarea>
           <p class="fineprint">Seules les personnes qui montrent leur intérêt pourront y répondre.</p>
           <button class="btn btn-primary btn-block" type="button" data-act="dailySave" style="margin-top:10px"><span>Publier</span>${ARROW}</button>`}
      ${answersBlock()}
    </section>

    <section class="daily-card">
      <p class="eyebrow">Ma voix · 15 s</p>
      ${voiceRecBlock(u)}
    </section>

    <p class="eyebrow" style="margin:28px 0 12px">Aperçu</p>
    <article class="card">
      <div class="card-photo portrait" style="--a:#2E2822;--b:#9C8466">
        ${main ? `<img src="${esc(main)}" alt="Votre photo principale">` : ''}
        <div class="card-id">
          <h2>${esc(u.firstName)} <span class="age">${age ?? ''}</span>${verified ? `<span class="verified" title="Profil vérifié">${ICON.verified}</span>` : ''}</h2>
          ${verified ? '' : '<p>En attente</p>'}
        </div>
      </div>
      <div class="card-body">
        <div class="chips">
          ${intention ? `<span class="chip accent">${esc(intention.label)}</span>` : ''}
        </div>
        <div class="prompt">
          <p class="eyebrow">${esc(u.prompt)}</p>
          <blockquote>${esc(u.answer)}</blockquote>
        </div>
        ${u.question ? `
          <div class="prompt">
            <p class="eyebrow">Ma question</p>
            <p class="ask-q">${esc(u.question)}</p>
          </div>` : ''}
        ${u.interests?.length ? `
          <div class="prompt">
            <p class="eyebrow">Intérêts</p>
            <div class="chips">${u.interests.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>
          </div>` : ''}
        ${others.length ? `
          <div class="prompt">
            <p class="eyebrow">Photos</p>
            <div class="gallery">${others.map((p, i) => `<img src="${esc(p)}" alt="Photo ${i + 2}" loading="lazy">`).join('')}</div>
          </div>` : ''}
      </div>
    </article>

    <p class="eyebrow" style="margin-top:32px">Confidentialité</p>
    <div class="group">
      ${toggle('discreet', 'Mode discret', s.discreet)}
      ${toggle('paused', 'Profil en pause', s.paused)}
    </div>

    <p class="eyebrow" style="margin-top:28px">Compte</p>
    <div class="group">
      <button class="item" type="button" data-act="edit"><span class="item-main">Modifier le profil</span><span class="chev">${ICON.chevR}</span></button>
      <button class="item" type="button" data-act="logout"><span class="item-main">Déconnexion</span></button>
      <button class="item danger" type="button" data-act="delete"><span class="item-main">Supprimer le compte</span></button>
    </div>

    ${tabbar('profile')}
  `;
}

/* ---------- Réponses reçues à ma question (seulement des intéressés) ---------- */
function answersBlock() {
  const list = Object.values(MEMBERS).filter((x) => x.likedYou && x.answerToMe);
  if (!list.length) return '';
  return `
    <div class="answers">
      <p class="eyebrow">Réponses reçues · ${list.length}</p>
      <p class="fineprint private" style="margin:0 0 6px">${ICON.lock}<span>Visibles par vous seul.</span></p>
      ${list.map((x) => `
        <a class="answer" href="membre.html?id=${encodeURIComponent(x.id)}">
          <span class="answer-who">${esc(x.firstName)}, ${x.age}</span>
          <span class="answer-text">${esc(x.answerToMe)}</span>
        </a>`).join('')}
    </div>`;
}

/* ---------- Ils t'ont remarqué ---------- */
function noticedBlock() {
  const list = Object.values(MEMBERS).filter((x) => x.likedYou);
  if (!list.length) return '';
  return `
    <section class="noticed-block">
      <p class="eyebrow">Ils vous ont remarqué · ${list.length}</p>
      <div class="noticed-row">
        ${list.map((x) => `
          <a class="noticed-item" href="membre.html?id=${encodeURIComponent(x.id)}">
            <span class="portrait" style="--a:${x.photos[0][0]};--b:${x.photos[0][1]}">${SILHOUETTE}</span>
            <span>${esc(x.firstName)}, ${x.age}</span>
          </a>`).join('')}
      </div>
    </section>`;
}

/* ---------- Ma voix (15 s) ---------- */
let editingDaily = false;
let recorder = null;
let recTimer = null;
function voiceRecBlock(u) {
  if (recorder) {
    return `<div class="voice recording"><button class="voice-play" type="button" data-act="voiceStop" aria-label="Arrêter">■</button><span class="rec-dot"></span><span class="voice-time" id="rec-time">0:00</span></div>`;
  }
  if (u.voice) {
    return `<div class="voice"><audio id="my-voice" src="${u.voice}" preload="metadata"></audio>
      <button class="voice-play" type="button" data-act="voicePlay" aria-label="Écouter">▶</button>
      <span class="muted small" style="flex:1">Votre présentation vocale</span>
      <button class="btn btn-link" type="button" data-act="voiceDel" style="padding:0">Supprimer</button></div>`;
  }
  return `<button class="btn btn-ghost btn-block" type="button" data-act="voiceRec">Enregistrer ma voix</button>
    <p class="fineprint">Dites bonjour, parlez de vous. 15 secondes maximum.</p>`;
}

async function startRecording() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('Micro indisponible sur cet appareil');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return toast('Accès au micro refusé'); }
  const chunks = [];
  recorder = new MediaRecorder(stream);
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.onstop = () => {
    stream.getTracks().forEach((t) => t.stop());
    clearInterval(recTimer);
    const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
    recorder = null;
    const fr = new FileReader();
    fr.onload = () => { state.user.voice = fr.result; if (!save(state)) toast('Enregistrement trop lourd'); render(); };
    fr.readAsDataURL(blob);
  };
  recorder.start();
  const t0 = Date.now();
  render();
  recTimer = setInterval(() => {
    const s = Math.floor((Date.now() - t0) / 1000);
    const el = $('#rec-time'); if (el) el.textContent = `0:${String(s).padStart(2, '0')}`;
    if (s >= 15) recorder?.stop();
  }, 250);
}

function toggle(key, label, on) {
  return `<label class="item">
    <span class="item-main">${label}</span>
    <span class="switch"><input type="checkbox" data-setting="${key}" ${on ? 'checked' : ''}><span></span></span>
  </label>`;
}

/* ---------- Actions ---------- */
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
  if (act) ACTIONS[act]?.();
});

const ACTIONS = {
  dailyEdit() { editingDaily = true; render(); $('#daily')?.focus(); },
  dailySave() {
    const v = $('#daily').value.trim();
    if (v.length < 5) return toast('Écrivez votre question');
    state.user.question = v.endsWith('?') ? v : `${v} ?`; editingDaily = false; save(state); render(); toast('Question publiée');
  },
  voiceRec: () => startRecording(),
  voiceStop: () => recorder?.stop(),
  voicePlay() { $('#my-voice')?.play(); },
  voiceDel() { delete state.user.voice; save(state); render(); },
  edit: () => toast('Bientôt disponible'),
  simulate() {
    state.verification = 'verified';
    save(state);
    render();
    toast('Profil vérifié');
  },
  logout() {
    // Plus tard : appel à l'API pour fermer la session.
    location.href = 'index.html';
  },
  delete() {
    const { sheet, close } = openSheet(`
      <h2 class="h2">Supprimer votre compte ?</h2>
      <p class="muted">Tout sera effacé définitivement.</p>
      <div class="actions">
        <button class="btn btn-danger btn-block" type="button" id="confirm"><span>Supprimer</span>${ARROW}</button>
        <button class="btn btn-ghost btn-block" type="button" data-close>Annuler</button>
      </div>`);
    $('#confirm', sheet).addEventListener('click', () => {
      reset();
      close();
      location.replace('index.html');
    });
  },
};

render();
