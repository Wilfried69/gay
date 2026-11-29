import { $, $$, esc, api, registerSW, ageFrom, processPhoto, toast } from './common.js';
import { ICON, ARROW } from './icons.js';
import { INTENTIONS, PROMPTS, INTERESTS, GESTURES, PLACES } from './data.js';

registerSW();

// Déjà connecté : direction l'app. Mode local : l'étape selfie peut être passée.
let devMode = false;
api('me', { quiet: true }).then(() => location.replace('app.html')).catch(() => {});
api('config', { quiet: true }).then((c) => { devMode = c.dev; }).catch(() => {});

const app = $('#app');
const TOTAL = 4;
const MAX_PHOTOS = 6;
const MIN_PHOTOS = 2;
const MAX_INTERESTS = 5;

const draft = {
  firstName: '', birthdate: '', email: '', place: '',
  intention: '', prompt: PROMPTS[0], answer: '', interests: [],
  photos: [], // { blob, thumb }
};
const gesture = GESTURES[Math.floor(Math.random() * GESTURES.length)];
let step = 1;
let stream = null;
let selfie = null;

/* ---------- Rendu ---------- */
function header(title, sub = '') {
  return `
    <div class="topbar">
      <button class="icon-btn" type="button" data-back aria-label="Retour">${ICON.back}</button>
      <span class="eyebrow">${step} / ${TOTAL}</span>
      <span style="width:44px" aria-hidden="true"></span>
    </div>
    <div class="steps" aria-hidden="true">${Array.from({ length: TOTAL }, (_, i) => `<i class="${i < step ? 'on' : ''}"></i>`).join('')}</div>
    <h1 class="title">${title}</h1>
    ${sub ? `<p class="lead muted" style="margin-top:10px">${sub}</p>` : ''}`;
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
    ${header('Faisons <em>connaissance</em>')}
    <form id="f" class="stack" style="--gap:20px;margin-top:30px" novalidate>
      <div class="field">
        <label class="label" for="firstName">Prénom</label>
        <input class="input" id="firstName" name="firstName" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" maxlength="30" required value="${esc(draft.firstName)}">
      </div>
      <div class="field">
        <label class="label" for="birthdate">Date de naissance</label>
        <input class="input" id="birthdate" name="birthdate" type="date" autocomplete="bday" max="${maxBirthdate()}" required value="${esc(draft.birthdate)}">
      </div>
      <div class="field">
        <label class="label" for="place">Où habitez-vous ?</label>
        <select class="select" id="place" name="place" required>
          <option value="">Choisir</option>
          ${PLACES.map((p) => `<option ${draft.place === p.label ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
        </select>
        <span class="hint">Seul votre arrondissement est affiché, jamais votre position.</span>
      </div>
      <div class="field">
        <label class="label" for="email">Email</label>
        <input class="input" id="email" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="go" required value="${esc(draft.email)}">
        <span class="hint">Jamais affiché.</span>
      </div>
      <p class="error" id="err" role="alert"></p>
      <div class="step-foot"><button class="btn btn-primary btn-block" type="submit"><span>Continuer</span>${ARROW}</button></div>
    </form>`,

  /* ---------- Étape 2 : intention + présentation ---------- */
  2: () => `
    ${header('Ce que vous <em>recherchez</em>')}
    <form id="f" style="margin-top:30px" novalidate>
      <fieldset class="choices" style="border:0;padding:0;margin:0">
        <legend class="sr-only">Votre intention</legend>
        ${INTENTIONS.map((it) => `
          <label class="choice">
            <input type="radio" name="intention" value="${it.id}" ${draft.intention === it.id ? 'checked' : ''}>
            <span class="dot"></span>
            <span>${esc(it.label)}</span>
          </label>`).join('')}
      </fieldset>

      <div class="field" style="margin-top:28px">
        <label class="label" for="prompt">Te présenter</label>
        <select class="select" id="prompt" name="prompt">
          ${PROMPTS.map((p) => `<option ${draft.prompt === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
        </select>
        <textarea class="textarea" id="answer" name="answer" maxlength="200" enterkeyhint="done" placeholder="Votre réponse">${esc(draft.answer)}</textarea>
        <span class="hint" id="count">${draft.answer.length} / 200</span>
      </div>

      <div class="field" style="margin-top:24px">
        <span class="label" id="int-label">Centres d'intérêt · ${MAX_INTERESTS} max</span>
        <div class="chips" role="group" aria-labelledby="int-label">
          ${INTERESTS.map((t) => `<button type="button" class="chip toggle" data-interest="${esc(t)}" aria-pressed="${draft.interests.includes(t)}">${esc(t)}</button>`).join('')}
        </div>
      </div>

      <p class="error" id="err" role="alert" style="margin-top:16px"></p>
      <div class="step-foot"><button class="btn btn-primary btn-block" type="submit"><span>Continuer</span>${ARROW}</button></div>
    </form>`,

  /* ---------- Étape 3 : photos ---------- */
  3: () => `
    ${header('Vos <em>photos</em>', 'Deux minimum, visage visible.')}
    <div class="photo-grid" id="grid" style="margin-top:28px">${slots()}</div>
    <input type="file" id="file" accept="image/*" multiple hidden>
    <p class="fineprint">Photos vérifiées. Pas de nudité. Localisation retirée.</p>
    <div class="step-foot"><button class="btn btn-primary btn-block" id="next" type="button" ${draft.photos.length < MIN_PHOTOS ? 'disabled' : ''}><span>Continuer</span>${ARROW}</button></div>`,

  /* ---------- Étape 4 : vérification selfie ---------- */
  4: () => `
    ${header('<em>Vérification</em>', 'Un selfie avec ce geste. Jamais publié.')}
    <div class="gesture" style="margin-top:26px">
      <span class="g-ico" aria-hidden="true">${gesture.ico}</span>
      <strong>${esc(gesture.label)}</strong>
    </div>
    <div class="verify-stage" id="stage">
      <div class="placeholder">${ICON.camera}</div>
    </div>
    <div id="controls">${controls('idle')}</div>
    <p class="fineprint center">Vu par la modération uniquement, puis supprimé.</p>`,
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
        <button class="btn btn-primary btn-block" type="button" id="submit"><span>Envoyer</span>${ARROW}</button>
        <button class="btn btn-ghost btn-block" type="button" id="retake">Reprendre</button>
      </div>`;
    case 'error':
      return `<p class="error" style="margin-bottom:12px">Caméra indisponible.</p>
        <div style="display:grid;gap:10px">
          <button class="btn btn-primary btn-block" type="button" id="start">Réessayer</button>
          ${devMode ? '<button class="btn btn-link btn-block" type="button" id="demo">Passer (mode local)</button>' : ''}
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
      if (firstName.length < 2) return fail(err, 'Indiquez votre prénom.', f.firstName);
      if (age === null) return fail(err, 'Indiquez votre date de naissance.', f.birthdate);
      if (age < 18) return fail(err, 'Réservé aux majeurs.', f.birthdate);
      if (age > 99) return fail(err, 'Vérifiez votre date de naissance.', f.birthdate);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(err, 'Email invalide.', f.email);
      const place = f.place.value;
      if (!place) return fail(err, 'Choisissez votre arrondissement.', f.place);
      Object.assign(draft, { firstName, birthdate, email, place });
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
      if (!intention) return fail(err, 'Choisissez une intention.');
      if (answer.length < 10) return fail(err, 'Une phrase au moins.', f.answer);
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
  $('#stage').innerHTML = `<img src="${c.toDataURL('image/jpeg', 0.85)}" alt="Votre selfie de vérification">`;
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
// Envoi de l'inscription au serveur (profil, photos, selfie)
async function finish() {
  const form = new FormData();
  for (const k of ['firstName', 'birthdate', 'email', 'place', 'intention', 'prompt', 'answer']) form.append(k, draft[k] || '');
  form.append('interests', JSON.stringify(draft.interests));
  draft.photos.forEach((p, i) => form.append('photos[]', p.blob, `photo-${i}.jpg`));
  if (selfie) { form.append('selfie', selfie, 'selfie.jpg'); form.append('gesture', gesture.label); }
  const ctrl = $('#controls');
  if (ctrl) ctrl.innerHTML = '<p class="muted center">Envoi en cours…</p>';
  try {
    const r = await api('auth/register', { form });
    if (r.status === 'check-email') {
      app.innerHTML = `
        <div class="topbar"></div>
        <h1 class="title">Vous avez déjà <em>un compte</em></h1>
        <p class="lead muted" style="margin-top:12px">Nous vous avons envoyé un lien de connexion par email.</p>
        <div class="stack" style="--gap:10px;margin-top:28px">
          ${r.devLink ? `<a class="btn btn-primary btn-block" href="${esc(r.devLink)}"><span>Ouvrir le lien (mode local)</span>${ARROW}</a>` : ''}
          <a class="btn btn-link btn-block" href="connexion.html">Aller à la connexion</a>
        </div>`;
      return;
    }
    location.href = 'app.html';
  } catch (e) {
    toast(e.message);
    if (ctrl) ctrl.innerHTML = controls(selfie ? 'shot' : 'error');
  }
}

render();
