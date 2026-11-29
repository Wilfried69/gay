// Icônes SVG en ligne (trait fin 1.5) — aucune requête réseau.
const s = (body, vb = '0 0 24 24') =>
  `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${body}</svg>`;

export const ICON = {
  mark: `<svg class="brand-mark" viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="#0A0A0A"/><defs><clipPath id="pma"><rect x="0" y="0" width="200" height="146"/></clipPath><clipPath id="pms"><circle cx="100" cy="98" r="72"/></clipPath></defs>
  <g clip-path="url(#pma)">
    <circle cx="100" cy="100" r="64" fill="#DFFF1F"/>
    <g transform="translate(11.111111111111114 12.8888888888889) scale(0.8888888888888888)">
      <g fill="#0A0A0A"><circle cx="80" cy="88" r="20"/><rect x="37" y="114.4" width="86" height="80" rx="30"/></g>
      <g fill="none" stroke="#DFFF1F" stroke-width="12" clip-path="url(#pms)"><circle cx="118" cy="80" r="21"/><rect x="72.85" y="107.72" width="90.3" height="84" rx="31.5"/></g>
      <g fill="#0A0A0A"><circle cx="118" cy="80" r="21"/><rect x="72.85" y="107.72" width="90.3" height="84" rx="31.5"/></g>
    </g>
  </g>
  <rect x="24" y="144.5" width="152" height="3" fill="#DFFF1F"/></svg>`,
  today: s('<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>'),
  chat: s('<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4A8 8 0 1 1 20 12z"/>'),
  user: s('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>'),
  x: s('<path d="M6 6l12 12M18 6L6 18"/>'),
  heart: s('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>'),
  verified: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8l2.6 1.9 3.2-.1 1 3 2.6 1.9-1 3 1 3.1-2.6 1.8-1 3.1-3.2-.1L12 22.2l-2.6-1.9-3.2.1-1-3.1-2.6-1.8 1-3.1-1-3 2.6-1.9 1-3 3.2.1z"/><path d="M8.2 12.2l2.6 2.6 5-5.2" fill="none" stroke="var(--badge-check, #fff)" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter"/></svg>`,
  shield: s('<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>'),
  lock: s('<rect x="5" y="10.5" width="14" height="10"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  eyeOff: s('<path d="M3 3l18 18"/><path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4.5 9.5 6-.5.8-1.6 2.2-3.1 3.5M6.6 6.6C4.6 8 3.2 10 2.5 12c1 1.5 4.5 6 9.5 6 1.7 0 3.2-.5 4.5-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
  flag: s('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>'),
  more: s('<circle cx="5.5" cy="12" r=".6" fill="currentColor"/><circle cx="12" cy="12" r=".6" fill="currentColor"/><circle cx="18.5" cy="12" r=".6" fill="currentColor"/>'),
  chevR: s('<path d="M9 5l7 7-7 7"/>'),
  back: s('<path d="M15 5l-7 7 7 7"/>'),
  camera: s('<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8l1.5-2h4.4l1.5 2h1.8A2.5 2.5 0 0 1 20 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.8" r="3.6"/>'),
  plus: s('<path d="M12 5v14M5 12h14"/>'),
  send: s('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  pin: s('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
  work: s('<rect x="3.5" y="7.5" width="17" height="12"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17"/>'),
  ruler: s('<path d="M12 3v18M9 6h3M10 9h2M9 12h3M10 15h2M9 18h3"/>'),
  sparkle: s('<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/>'),
  clock: s('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  pause: s('<circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/>'),
  moon: s('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>'),
  ban: s('<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>'),
  trash: s('<path d="M4.5 7h15M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4.5h6V7"/>'),
  logout: s('<path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14M10 16l-4-4 4-4M6 12h10"/>'),
  edit: s('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  image: s('<rect x="3.5" y="4.5" width="17" height="15"/><circle cx="9" cy="10" r="1.7"/><path d="M20.5 16l-4.5-4.5L6 19.5"/>'),
  info: s('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>'),
  book: s('<path d="M5 4.5h10.5a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z"/><path d="M5 16.5a3 3 0 0 1 3-3h10.5"/>'),
};

export const ARROW = `<svg class="arrow" viewBox="0 0 26 10" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M0 5h25M20.5 1l4.5 4-4.5 4"/></svg>`;

export const SILHOUETTE = `<svg class="silhouette" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><circle cx="50" cy="40" r="17" fill="currentColor"/><path d="M10 100c0-23 18-38 40-38s40 15 40 38z" fill="currentColor"/></svg>`;
