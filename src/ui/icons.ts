const paths = {
  movie:
    '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M6 4v16M18 4v16M2 9h4M2 15h4M18 9h4M18 15h4"/><path d="m10 8.5 5.3 3.5-5.3 3.5Z" fill="currentColor" stroke="none"/>',
  skip: '<path d="m4 5 10 7-10 7Z" fill="currentColor" stroke="none"/><path d="M18 5v14" stroke-width="3"/>',
  settings:
    '<path d="m9.5 4 .5-2h4l.5 2 2.2 1.24 2.1-.6 2 3.48-1.6 1.55v2.55l1.6 1.55-2 3.5-2.1-.62-2.2 1.25-.5 2.1h-4l-.5-2.1-2.2-1.25-2.1.62-2-3.5 1.6-1.55V9.67l-1.6-1.55 2-3.48 2.1.6Z" transform="translate(0 1)"/><circle cx="12" cy="12" r="3.1"/>',
  map: '<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2Zm6-2v15m8-12v15" />',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  tap: '<path d="M9 12V6a1.8 1.8 0 0 1 3.6 0v5l1-1a2 2 0 0 1 2.85.8 2 2 0 0 1 2.9 1.3 1.7 1.7 0 0 1 2.1 1.65V16c0 3-2 6-5.3 6H13c-2.4 0-3.6-1.5-5.2-3.1L4 14.5c-1.4-1.8.8-4 2.58-2.67L9 14Zm-4-4a5.8 5.8 0 1 1 11.6-1" stroke-width="1.8"/>',
  keyboard:
    '<rect x="1" y="5" width="22" height="14" rx="3"/><path d="M5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M5 12h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M9 15h6"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  external: '<path d="M8 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3m-9-2L21 3m-8 0h8v8"/>',
  starMedal:
    '<circle cx="12" cy="12" r="10"/><path d="m12 5.7 2 4.1 4.5.7-3.3 3.1.8 4.5-4-2.2-4 2.2.8-4.5-3.3-3.1 4.5-.7z" fill="currentColor" stroke="none"/>',
  book: '<path d="M12 6Q7 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1Zm0 0v14M5.5 9.5q1.5-.8 3 0m-3 4q1.5-.8 3 0m7-4q1.5-.8 3 0m-3 4q1.5-.8 3 0"/>',
  heart:
    '<path d="M12 21S2 14 2 8a5.4 5.4 0 0 1 10-2.2A5.4 5.4 0 0 1 22 8c0 6-10 13-10 13Z" stroke-width="1.5" fill="currentColor"/>',
  mail: '<rect x="2" y="4.3" width="20" height="15.4" rx="2.5"/><path d="m3 6 9 7 9-7"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>',
  trophy: '<path d="M7 3h10v7a5 5 0 0 1-10 0zm0 2H2q0 7 5 7m10-7h5q0 7-5 7m-5 3v5m-4 1h8"/>',
  play: '<path fill="currentColor" stroke="none" d="M5 4Q5 1 8 3L21 10Q24 12 21 14L8 21Q5 23 5 20Z"/>',
  pause: '<path stroke-width="4.3" d="M8 5v14m8-14v14"/>',
  help: '<path d="M7.4 8.3a4.6 4.6 0 1 1 7 3.8q-2.4 1.5-2.4 3.1"/><circle fill="currentColor" stroke="none" cx="12" cy="19.1" r="1.45"/>',
  music:
    '<path d="M9 17V5l12-3v12M9 9l12-3"/><ellipse cx="5.8" cy="17.8" rx="3.2" ry="2.7" fill="currentColor"/><ellipse cx="17.8" cy="14.8" rx="3.2" ry="2.7" fill="currentColor"/>',
  volume: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
  moon: '<path d="M20.5 14.4A9 9 0 0 1 9.6 3.5a9.1 9.1 0 1 0 10.9 10.9Z" fill="currentColor" stroke="none"/>',
  star: '<path d="M12 2.8 15 9l6.5 1-4.8 4.5 1.1 6.6-5.8-3.2-5.8 3.2 1.1-6.6L2.5 10 9 9Z" fill="currentColor" stroke-width="1.4"/>',
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42"/>',
  undo: '<path d="m8 4-5 5 5 5M3 9h11a6 6 0 0 1 0 12h-2"/>',
  rewind: '<path d="M3 5v14m9-13-7 6 7 6zm9 0-7 6 7 6z"/>',
  reset: '<path d="M3.3 10a8.8 8.8 0 1 1 1.55 7.3M3.2 4.4V10h5.4"/>',
  bulb: '<path d="M9 17c0-3.2-4-3.8-4-8a7 7 0 1 1 14 0c0 4.2-4 4.8-4 8zm1 4h4"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  camera:
    '<rect x="2" y="6" width="20" height="15" rx="3"/><path d="m8 6 1-3h6l1 3"/><circle cx="12" cy="13" r="4"/>',
  plane: '<path d="M2 10 22 3l-7 19-4.6-7.8L2 10Zm8.4 4.2L22 3"/>',
  home: '<path d="M2 11 12 3l10 8M5 9v12h5v-6h4v6h5V9"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
  upload: '<path d="M12 15V3m-5 5 5-5 5 5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
}
export type Icon = keyof typeof paths
export const icon = (name: Icon) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`
