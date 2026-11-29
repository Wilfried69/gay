import { $, $$, esc, load, save, applySettings, registerSW, ageFrom, processPhoto, toast } from './common.js';
import { ICON, ARROW } from './icons.js';
import { INTENTIONS, PROMPTS, INTERESTS, GESTURES } from './data.js';

const state = load();
applySettings(state.settings);
registerSW();

// Inscription déjà envoyée : direction le profil.
if (state.user && state.verification !== 'none') location.replace('profil.html');

const app = $('#app');
const TOTAL = 4;
const MAX_PHOTOS = 6;
const MIN_PHOTOS = 2;
const MAX_INTERESTS = 5;

const draft = {
  firstName: '', birthdate: '', email: '',
  intention: '', prompt: PROMPTS[0], answer: '', interests: [],
  photos: [], // { blob, thumb }
};
const gesture = GESTURES[Math.floor(Math.random() * GESTURES.length)];
let step = 1;
let stream = null;
let selfie = null;

/* ---------- Rendu ---------- */
function header(title, sub) {
  return `
    <div class="topbar">
      <button class="icon-btn" type="button" data-back aria-label="Retour">${ICON.back}</button>
      <span class="eyebrow">Étape ${step} sur ${TOTAL}</span>
      <span style="width:44px" aria-hidden="true"></span>
    </div>
    <div class="steps" aria-hidden="true">${Array.from({ length: TOTAL }, (_, i) => `<i class="${i < step ? 'on' : ''}"></i>`).join('')}</div>
    <h1 class="title">${title}</h1>
    <p class="lead muted" style="margin-top:10px">${sub}</p>`;
}

function render() {
  stopCamera();
  app.innerHTML = VIEWS[step]();
  BIND[step]?.();
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

// L'erreur disparaît dès que la personne corrige.
app.addEventListener('input', () => { const err = $('#err'); if (err) err.textContent = ''; });

app.addEventListener('click', (e) => {
  if (!e.target.closest('[data-back]')) return;
  if (step > 1) { step--; render(); } else { location.href = 'index.html'; }
});

/* ---------- Étape 1 : identité ---------- */
function maxBirthdate() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().slice(0, 10);
}

const VIEWS = {
  1: () => `
    ${header('Faisons <em>connaissance</em>', 'Quelques informations pour commencer.')}
    <form id="f" class="stack" style="--gap:20px;margin-top:30px" novalidate>
      <div class="field">
        <label class="label" for="firstName">Prénom</label>
        <input class="input" id="firstName" name="firstName" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" maxlength="30" required value="${esc(draft.firstName)}">
      </div>
      <div class="field">
        <label class="label" for="birthdate">Date de naissance</label>
        <input class="input" id="birthdate" name="birthdate" type="date" autocomplete="bday" max="${maxBirthdate()}" required value="${esc(draft.birthdate)}">
        <span class="hint">Seuls ton prénom et ton âge seront visibles.</span>
      </div>
      <div class="field">
        <label class="label" for="email">Email</label>
        <input class="input" id="email" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="go" required value="${esc(draft.email)}">
        <span class="hint">Pour te connecter, sans mot de passe. Jamais affiché.</span>
      </div>
      <p class="error" id="err" role="alert"></p>
      <div class="step-foot"><button class="btn btn-primary btn-block" type="submit"><span>Continuer</span>${ARROW}</button></div>
    </form>`,

  /* ---------- Étape 2 : intention + présentation ---------- */
  2: () => `
    ${header('Ce que tu <em>recherches</em>', 'Tu es mis en relation avec des hommes qui veulent la même chose.')}
    <form id="f" style="margin-top:30px" novalidate>
      <fieldset class="choices" style="border:0;padding:0;margin:0">
        <legend class="label" style="margin-bottom:10px">Ton intention</legend>
        ${INTENTIONS.map((it) => `
          <label class="choice">
            <input type="radio" name="intention" value="${it.id}" ${draft.intention === it.id ? 'checked' : ''}>
            <span class="dot"></span>
            <span><strong>${esc(it.label)}</strong><span class="muted">${esc(it.hint)}</span></span>
          </label>`).join('')}
      </fieldset>

      <div class="field" style="margin-top:28px">
        <label class="label" for="prompt">Une question pour te présenter</label>
        <select class="select" id="prompt" name="prompt">
          ${PROMPTS.map((p) => `<option ${draft.prompt === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
        </select>
        <textarea class="textarea" id="answer" name="answer" maxlength="200" enterkeyhint="done" placeholder="Ta réponse, en quelques mots…">${esc(draft.answer)}</textarea>
        <span class="hint" id="count">${draft.answer.length} / 200</span>
      </div>

      <div class="field" style="margin-top:24px">
        <span class="label" id="int-label">Tes centres d'intérêt <span class="muted">(jusqu'à ${MAX_INTERESTS})</span></span>
        <div class="chips" role="group" aria-labelledby="int-label">
          ${INTERESTS.map((t) => `<button type="button" class="chip toggle" data-interest="${esc(t)}" aria-pressed="${draft.interests.includes(t)}">${esc(t)}</button>`).join('')}
        </div>
      </div>

      <p class="error" id="err" role="alert" style="margin-top:16px"></p>
      <div class="step-foot"><button class="btn btn-primary btn-block" type="submit"><span>Continuer</span>${ARROW}</button></div>
    </form>`,

  /* ---------- Étape 3 : photos ---------- */
  3: () => `
    ${header('Tes <em>photos</em>', `${MIN_PHOTOS} photos minimum. Ton visage doit être bien visible sur la première.`)}
    <div class="photo-grid" id="grid" style="margin-top:28px">${slots()}</div>
    <input type="file" id="file" accept="image/*" multiple hidden>
    <div class="notice" style="margin-top:20px">
      ${ICON.shield}
      <span><strong>Chaque photo est vérifiée</strong>Pas de nudité ni de photo d'une autre personne. Les informations de localisation contenues dans tes photos sont supprimées automatiquement.</span>
    </div>
    <div class="step-foot"><button class="btn btn-primary btn-block" id="next" type="button" ${draft.photos.length < MIN_PHOTOS ? 'disabled' : ''}><span>Continuer</span>${ARROW}</button></div>`,

  /* ---------- Étape 4 : vérification selfie ---------- */
  4: () => `
    ${header('Vérifions que <em>c’est bien toi</em>', 'Un selfie avec un geste précis. Il ne sera jamais affiché sur ton profil.')}
    <div class="gesture" style="margin-top:26px">
      <span class="g-ico" aria-hidden="true">${gesture.ico}</span>
      <div><span class="eyebrow">Ton geste</span><strong>${esc(gesture.label)}</strong></div>
    </div>
    <div class="verify-stage" id="stage">
      <div class="placeholder">${ICON.camera}<p>Place ton visage dans l’ovale, fais le geste, puis prends la photo.</p></div>
    </div>
    <div id="controls">${controls('idle')}</div>
    <p class="privacy">${ICON.lock}<span>Ce selfie est vu uniquement par notre équipe de modération, puis supprimé dès la décision.</span></p>`,
};

function slots() {
  return Array.from({ length: MAX_PHOTOS }, (_, i) => {
    const p = draft.photos[i];
    if (p) {
      return `<div class="slot">
        <img src="${p.thumb}" alt="Photo ${i + 1}">
        ${i === 0 ? '<span class="badge-main">Principale</span>' : ''}
        <button class="remove" type="button" data-remove="${i}" aria-label="Retirer la photo ${i + 1}">${ICON.x}</button>
      </div>`;
    }
    if (i === draft.photos.length) {
      return `<label class="slot add" for="file" tabindex="0" role="button" aria-label="Ajouter une photo">${ICON.plus}</label>`;
    }
    return '<div class="slot" aria-hidden="true"></div>';
  }).join('');
}

function controls(mode) {
  switch (mode) {
    case 'live':
      return '<button class="shutter" type="button" id="shoot" aria-label="Prendre la photo"></button>';
    case 'shot':
      return `<div style="display:grid;gap:10px">
        <button class="btn btn-primary btn-block" type="button" id="submit"><span>Envoyer pour vérification</span>${ARROW}</button>
        <button class="btn btn-ghost btn-block" type="button" id="retake">Reprendre</button>
      </div>`;
    case 'error':
      return `<p class="error" style="margin-bottom:12px">Caméra indisponible. Autorise l’accès à la caméra, ou ouvre Alcôve sur ton téléphone.</p>
        <div style="display:grid;gap:10px">
          <button class="btn btn-primary btn-block" type="button" id="start">Réessayer</button>
          <button class="btn btn-link btn-block" type="button" id="demo">Continuer sans caméra (démo)</button>
        </div>`;
    default:
      return '<button class="btn btn-primary btn-block" type="button" id="start"><span>Activer la caméra</span>${ARROW}</button>';
  }
}

/* ---------- Comportements ---------- */
const BIND = {
  1() {
    $('#f').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      const firstName = f.firstName.value.trim();
      const birthdate = f.birthdate.value;
      const email = f.email.value.trim();
      const age = ageFrom(birthdate);
      const err = $('#err');
      if (firstName.length < 2) return fail(err, 'Indique ton prénom.', f.firstName);
      if (age === null) return fail(err, 'Indique ta date de naissance.', f.birthdate);
      if (age < 18) return fail(err, 'Alcôve est réservé aux personnes majeures.', f.birthdate);
      if (age > 99) return fail(err, 'Vérifie ta date de naissance.', f.birthdate);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(err, 'Cette adresse email ne semble pas valide.', f.email);
      Object.assign(draft, { firstName, birthdate, email });
      step = 2; render();
    });
  },

  2() {
    const f = $('#f');
    f.answer.addEventListener('input', () => { $('#count').textContent = `${f.answer.value.length} / 200`; });
    f.addEventListener('click', (e) => {
      const b = e.target.closest('[data-interest]');
      if (!b) return;
      const on = b.getAttribute('aria-pressed') === 'true';
      if (!on && $$('[data-interest][aria-pressed="true"]', f).length >= MAX_INTERESTS) {
        toast(`${MAX_INTERESTS} centres d'intérêt maximum`);
        return;
      }
      b.setAttribute('aria-pressed', String(!on));
    });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = $('#err');
      const intention = f.intention.value;
      const answer = f.answer.value.trim();
      if (!intention) return fail(err, 'Choisis ce que tu recherches.');
      if (answer.length < 10) return fail(err, 'Écris au moins une phrase pour te présenter.', f.answer);
      Object.assign(draft, {
        intention, answer,
        prompt: f.prompt.value,
        interests: $$('[data-interest][aria-pressed="true"]', f).map((b) => b.dataset.interest),
      });
      step = 3; render();
    });
  },

  3() {
    const input = $('#file');
    const refresh = () => {
      $('#grid').innerHTML = slots();
      $('#next').disabled = draft.photos.length < MIN_PHOTOS;
    };
    input.addEventListener('change', async () => {
      const files = [...input.files].slice(0, MAX_PHOTOS - draft.photos.length);
      input.value = '';
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        try { draft.photos.push(await processPhoto(file)); } catch { toast('Cette photo n’a pas pu être lue'); }
      }
      refresh();
    });
    $('#grid').addEventListener('click', (e) => {
      const r = e.target.closest('[data-remove]');
      if (r) { draft.photos.splice(Number(r.dataset.remove), 1); refresh(); }
    });
    $('#grid').addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('label.add')) { e.preventDefault(); input.click(); }
    });
    $('#next').addEventListener('click', () => { step = 4; render(); });
  },

  4() {
    $('#controls').addEventListener('click', (e) => {
      const id = e.target.closest('button')?.id;
      if (id === 'start') startCamera();
      if (id === 'shoot') capture();
      if (id === 'retake') { selfie = null; startCamera(); }
      if (id === 'submit' || id === 'demo') finish();
    });
  },
};

function fail(el, msg, field) {
  el.textContent = msg;
  field?.focus();
}

/* ---------- Caméra ---------- */
async function startCamera() {
  const stage = $('#stage');
  if (!navigator.mediaDevices?.getUserMedia) return setControls('error');
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1080 }, height: { ideal: 1440 } },
      audio: false,
    });
  } catch {
    return setControls('error');
  }
  stage.innerHTML = '<video class="mirror" playsinline muted autoplay></video><div class="oval"></div>';
  const video = $('video', stage);
  video.srcObject = stream;
  await video.play().catch(() => {});
  setControls('live');
}

function capture() {
  const video = $('#stage video');
  if (!video?.videoWidth) return;
  const c = document.createElement('canvas');
  c.width = video.videoWidth;
  c.height = video.videoHeight;
  const ctx = c.getContext('2d');
  ctx.translate(c.width, 0); // même sens que l'aperçu miroir
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0);
  stopCamera();
  c.toBlob((b) => { selfie = b; }, 'image/jpeg', 0.85);
  $('#stage').innerHTML = `<img src="${c.toDataURL('image/jpeg', 0.85)}" alt="Ton selfie de vérification">`;
  setControls('shot');
}

function stopCamera() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}
window.addEventListener('pagehide', stopCamera);

function setControls(mode) {
  $('#controls').innerHTML = controls(mode);
  $('#controls button')?.focus();
}

/* ---------- Fin ---------- */
function finish() {
  // Plus tard : envoi du profil, des photos et du selfie à l'API PHP (multipart/form-data).
  state.user = {
    firstName: draft.firstName,
    birthdate: draft.birthdate,
    email: draft.email,
    intention: draft.intention,
    prompt: draft.prompt,
    answer: draft.answer,
    interests: draft.interests,
    photos: draft.photos.map((p) => p.thumb),
    createdAt: new Date().toISOString(),
  };
  state.verification = 'pending';
  if (!save(state)) {
    state.user.photos = state.user.photos.slice(0, 1);
    save(state);
  }
  location.href = 'profil.html';
}

render();
