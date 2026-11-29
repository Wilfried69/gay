// « Éditer ma fiche » : chaque information sur une ligne, un appui ouvre un panneau pour la modifier.
import { $, $$, esc, api, oops, applySettings, registerSW, toast, openSheet, processPhoto, loading } from './common.js';
import { ICON, ARROW } from './icons.js';
import { SECTIONS, valueOf, completion } from './fiche.js';

registerSW();


const app = $('#app');
let u; // mon profil, chargé depuis le serveur
let answersList = [];
const MAX_PHOTOS = 6;
const FIELDS = SECTIONS.flatMap((s) => s.fields);
// Pas de liens ni de numéros dans les textes publics (anti-arnaque)
const FORBIDDEN = /(https?:\/\/|www\.|\.(com|fr|net|io)\b|@\w|(?:\d[\s.-]?){8,})/i;

// Enregistre une modification sur le serveur puis réaffiche la fiche
async function persist(patch, msg = 'Enregistré') {
  try {
    u = await api('me/update', { body: patch });
    render();
    toast(msg);
    return true;
  } catch (e) { oops(e); return false; }
}
async function call(route, opts, msg) {
  try { u = await api(route, opts); render(); toast(msg); } catch (e) { oops(e); }
}

/* ---------- Rendu ---------- */
function photoSlots() {
  const photos = u.photos || [];
  return Array.from({ length: MAX_PHOTOS }, (_, i) => {
    const p = photos[i];
    if (p) {
      return `<button class="slot" type="button" data-photo="${i}" aria-label="Photo ${i + 1}${i === 0 ? ', principale' : ''}">
        <img src="${esc(p.url)}" alt="">
        ${i === 0 ? '<span class="badge-main">Principale</span>' : ''}
        ${p.status === 'pending' ? '<span class="badge-wait">En vérification</span>' : ''}
      </button>`;
    }
    if (i === photos.length) return `<label class="slot add" for="file" tabindex="0" role="button" aria-label="Ajouter une photo">${ICON.plus}</label>`;
    return '<div class="slot" aria-hidden="true"></div>';
  }).join('');
}

function row(f) {
  const v = valueOf(f, u);
  return `
    <button class="edit-row" type="button" data-field="${f.key}">
      <span class="edit-label">${esc(f.label)}${f.private ? ` <span class="edit-tag">${ICON.lock}Facultatif</span>` : ''}</span>
      <span class="edit-value ${v ? '' : 'empty'}">${v ? esc(v) : 'Ajouter'}</span>
      <span class="chev">${ICON.chevR}</span>
    </button>`;
}

function answers() {
  if (!u.question || !answersList.length) return '';
  return `
    <div class="answers">
      <p class="eyebrow">Réponses à ma question · ${answersList.length}</p>
      <p class="fineprint private" style="margin:0 0 6px">${ICON.lock}<span>Visibles par vous seul.</span></p>
      ${answersList.map((x) => `
        <a class="answer" href="membre.html?id=${x.id}">
          <span class="answer-who">${esc(x.firstName)}, ${x.age}</span>
          <span class="answer-text">${esc(x.answer)}</span>
        </a>`).join('')}
    </div>`;
}

function render() {
  const pct = completion(u);
  const age = u.age;
  app.innerHTML = `
    <div class="topbar">
      <a class="icon-btn" href="profil.html" aria-label="Retour à Mon profil">${ICON.back}</a>
      <span class="eyebrow">Ma fiche · ${pct} %</span>
      <span style="width:44px" aria-hidden="true"></span>
    </div>

    <h1 class="title">Éditer ma <em>fiche</em></h1>
    <p class="fixed-id">${esc(u.firstName)}, ${age ?? ''} ans <span class="muted">· vérifiés, non modifiables</span></p>

    <section class="edit-section">
      <p class="eyebrow">Mes photos · ${(u.photos || []).length} / ${MAX_PHOTOS}</p>
      <div class="photo-grid" id="grid">${photoSlots()}</div>
      <input type="file" id="file" accept="image/*" multiple hidden>
      <p class="fineprint">Touchez une photo pour la mettre en principale ou la retirer. Chaque nouvelle photo est vérifiée.</p>
    </section>

    ${SECTIONS.map((s) => `
      <section class="edit-section">
        <p class="eyebrow">${esc(s.title)}</p>
        <div class="edit-list">${s.fields.map(row).join('')}</div>
        ${s.fields.some((f) => f.key === 'question') ? answers() : ''}
      </section>`).join('')}

    <section class="edit-section">
      <p class="eyebrow">Ma voix · 15 s</p>
      <div id="voice-box">${voiceBlock()}</div>
    </section>
  `;
}

/* ---------- Panneaux d'édition ---------- */
const footer = (label = 'Enregistrer') => `
  <div class="actions">
    <button class="btn btn-primary btn-block" type="button" id="ok"><span>${label}</span>${ARROW}</button>
    <button class="btn btn-link btn-block" type="button" data-close>Annuler</button>
  </div>`;

function edit(key) {
  const f = FIELDS.find((x) => x.key === key);
  if (!f) return;
  const head = `<h2 class="h2">${esc(f.label)}</h2>${f.hint ? `<p class="fineprint" style="margin-top:0">${esc(f.hint)}</p>` : ''}`;

  if (f.type === 'choice') {
    const current = valueOf(f, u);
    const { sheet, close } = openSheet(`${head}
      <fieldset class="choices" style="border:0;padding:0;margin:14px 0 0">
        <legend class="sr-only">${esc(f.label)}</legend>
        ${f.options.map((o) => `<label class="choice"><input type="radio" name="opt" value="${esc(o)}" ${o === current ? 'checked' : ''}><span class="dot"></span><span>${esc(o)}</span></label>`).join('')}
        ${f.optional ? `<label class="choice"><input type="radio" name="opt" value="" ${!current ? 'checked' : ''}><span class="dot"></span><span class="muted">Ne pas afficher</span></label>` : ''}
      </fieldset>${footer()}`);
    $('#ok', sheet).addEventListener('click', () => {
      const v = sheet.querySelector('input[name=opt]:checked')?.value ?? '';
      if (f.key === 'place' && !v) return toast('Choisissez un arrondissement');
      persist({ [f.key]: f.toValue ? f.toValue(v) : v }).then((ok) => ok && close());
    });
    return;
  }

  if (f.type === 'multi') {
    const cur = new Set(u[f.key] || []);
    const { sheet, close } = openSheet(`${head}
      <p class="fineprint" style="margin-top:0">${f.maxPick} maximum.</p>
      <div class="chips" style="margin-top:10px">${f.options.map((o) => `<button type="button" class="chip toggle" data-opt="${esc(o)}" aria-pressed="${cur.has(o)}">${esc(o)}</button>`).join('')}</div>
      ${footer()}`);
    sheet.addEventListener('click', (e) => {
      const b = e.target.closest('[data-opt]');
      if (!b) return;
      const on = b.getAttribute('aria-pressed') === 'true';
      if (!on && $$('[data-opt][aria-pressed="true"]', sheet).length >= f.maxPick) return toast(`${f.maxPick} maximum`);
      b.setAttribute('aria-pressed', String(!on));
    });
    $('#ok', sheet).addEventListener('click', () => {
      persist({ [f.key]: $$('[data-opt][aria-pressed="true"]', sheet).map((b) => b.dataset.opt) }).then((ok) => ok && close());
    });
    return;
  }

  if (f.type === 'text' || f.type === 'number') {
    const isNum = f.type === 'number';
    const { sheet, close } = openSheet(`${head}
      <div class="field" style="margin-top:14px">
        <label class="sr-only" for="val">${esc(f.label)}</label>
        <div class="with-unit">
          <input class="input" id="val" ${isNum ? `type="number" inputmode="numeric" min="${f.min}" max="${f.max}"` : `maxlength="${f.max}"`} placeholder="${esc(f.placeholder || '')}" value="${esc(u[f.key] ?? '')}">
          ${f.unit ? `<span class="unit">${f.unit}</span>` : ''}
        </div>
        <p class="error" id="val-err" role="alert"></p>
      </div>
      ${f.optional ? '<button class="btn btn-link" type="button" id="clear" style="padding:0">Ne pas afficher</button>' : ''}
      ${footer()}`);
    const input = $('#val', sheet);
    input.focus();
    $('#clear', sheet)?.addEventListener('click', () => persist({ [f.key]: '' }, 'Retiré de votre fiche').then((ok) => ok && close()));
    $('#ok', sheet).addEventListener('click', () => {
      const raw = input.value.trim();
      if (!raw) return persist({ [f.key]: '' }).then((ok) => ok && close());
      if (isNum) {
        const n = Math.round(Number(raw));
        if (!Number.isFinite(n) || n < f.min || n > f.max) { $('#val-err', sheet).textContent = `Entre ${f.min} et ${f.max} ${f.unit}.`; return; }
        return persist({ [f.key]: n }).then((ok) => ok && close());
      }
      if (FORBIDDEN.test(raw)) { $('#val-err', sheet).textContent = 'Pas de liens ni de numéros.'; return; }
      persist({ [f.key]: raw }).then((ok) => ok && close());
    });
    return;
  }

  if (f.type === 'prompt') {
    const { sheet, close } = openSheet(`${head}
      <div class="field" style="margin-top:14px">
        <label class="label" for="pq">Question</label>
        <select class="select" id="pq">${f.options.map((o) => `<option ${o === u.prompt ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
        <label class="sr-only" for="pa">Votre réponse</label>
        <textarea class="textarea" id="pa" maxlength="200" placeholder="Votre réponse">${esc(u.answer || '')}</textarea>
        <p class="error" id="pa-err" role="alert"></p>
      </div>${footer()}`);
    $('#ok', sheet).addEventListener('click', () => {
      const a = $('#pa', sheet).value.trim();
      if (a.length < 10) { $('#pa-err', sheet).textContent = 'Une phrase au moins.'; return; }
      if (FORBIDDEN.test(a)) { $('#pa-err', sheet).textContent = 'Pas de liens ni de numéros.'; return; }
      persist({ prompt: $('#pq', sheet).value, answer: a }).then((ok) => ok && close());
    });
    return;
  }

  if (f.type === 'question') {
    const { sheet, close } = openSheet(`${head}
      <div class="field" style="margin-top:14px">
        <label class="sr-only" for="qq">Ma question</label>
        <textarea class="textarea" id="qq" maxlength="120" placeholder="Une question pour ceux qui s’intéressent à vous">${esc(u.question || '')}</textarea>
        <p class="error" id="qq-err" role="alert"></p>
      </div>
      ${u.question ? '<button class="btn btn-link" type="button" id="clear" style="padding:0">Retirer ma question</button>' : ''}
      ${footer('Publier')}`);
    $('#clear', sheet)?.addEventListener('click', () => persist({ question: '' }, 'Question retirée').then((ok) => ok && close()));
    $('#ok', sheet).addEventListener('click', () => {
      const v = $('#qq', sheet).value.trim();
      if (v.length < 5) { $('#qq-err', sheet).textContent = 'Écrivez votre question.'; return; }
      if (FORBIDDEN.test(v)) { $('#qq-err', sheet).textContent = 'Pas de liens ni de numéros.'; return; }
      persist({ question: v }, 'Question publiée').then((ok) => ok && close());
    });
  }
}

/* ---------- Photos ---------- */
function photoMenu(i) {
  const photos = u.photos || [];
  const { sheet, close } = openSheet(`
    <h2 class="h2">Photo ${i + 1}</h2>
    <img class="sheet-photo" src="${esc(photos[i].url)}" alt="">
    <div class="actions">
      ${i > 0 ? `<button class="btn btn-primary btn-block" type="button" id="main"><span>Mettre en principale</span>${ARROW}</button>` : ''}
      <button class="btn btn-ghost btn-block" type="button" id="del">Retirer cette photo</button>
      <button class="btn btn-link btn-block" type="button" data-close>Annuler</button>
    </div>`);
  $('#main', sheet)?.addEventListener('click', () => {
    close(); call('me/photo/main', { body: { id: photos[i].id } }, 'Photo principale changée');
  });
  $('#del', sheet).addEventListener('click', () => {
    if (photos.length <= 2) { toast('Gardez au moins 2 photos'); return; }
    close(); call('me/photo/delete', { body: { id: photos[i].id } }, 'Photo retirée');
  });
}

app.addEventListener('change', async (e) => {
  if (e.target.id !== 'file') return;
  const files = [...e.target.files].slice(0, MAX_PHOTOS - (u.photos || []).length);
  e.target.value = '';
  let added = 0;
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;
    try {
      const form = new FormData();
      form.append('photo', (await processPhoto(file)).blob, 'photo.jpg');
      u = await api('me/photo', { form });
      added++;
    } catch (err) { oops(err); }
  }
  render();
  if (added) toast(added > 1 ? 'Photos ajoutées, en cours de vérification' : 'Photo ajoutée, en cours de vérification');
});

/* ---------- Ma voix (15 s) ---------- */
let recorder = null, recTimer = null;
function voiceBlock() {
  if (recorder) return `<div class="voice recording"><button class="voice-play" type="button" data-act="voiceStop" aria-label="Arrêter">■</button><span class="rec-dot"></span><span class="voice-time" id="rec-time">0:00</span></div>`;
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
    const form = new FormData();
    form.append('voice', blob, 'voix.webm');
    call('me/voice', { form }, 'Voix enregistrée');
  };
  recorder.start();
  const t0 = Date.now();
  $('#voice-box').innerHTML = voiceBlock();
  recTimer = setInterval(() => {
    const s = Math.floor((Date.now() - t0) / 1000);
    const el = $('#rec-time'); if (el) el.textContent = `0:${String(s).padStart(2, '0')}`;
    if (s >= 15) recorder?.stop();
  }, 250);
}

/* ---------- Événements ---------- */
app.addEventListener('click', (e) => {
  const field = e.target.closest('[data-field]')?.dataset.field;
  if (field) return edit(field);
  const ph = e.target.closest('[data-photo]')?.dataset.photo;
  if (ph != null) return photoMenu(Number(ph));
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'voiceRec') startRecording();
  if (act === 'voiceStop') recorder?.stop();
  if (act === 'voicePlay') $('#my-voice')?.play();
  if (act === 'voiceDel') call('me/voice/delete', { body: {} }, 'Voix supprimée');
});
app.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('label.add')) { e.preventDefault(); $('#file').click(); }
});

(async () => {
  loading(app);
  try {
    [u, answersList] = await Promise.all([api('me'), api('me/answers')]);
    applySettings(u.settings);
    render();
  } catch (e) { oops(e); }
})();
