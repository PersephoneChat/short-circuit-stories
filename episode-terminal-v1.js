import './season-reader-progress-v1.js';
import { mountPuzzle } from './episode-dials-v1.js?v=origins-pilot-1';
import { getReaderSession } from './account-progress.js';
import { puzzleService } from './puzzle-service.js';
import { loadPilot } from './origins-pilot.js';

const chapter = document.getElementById('chapter');
const meter = document.getElementById('read-meter');
let scheduled = false;
function updateMeter() {
  scheduled = false;
  const bounds = chapter.getBoundingClientRect();
  const position = Math.max(0, Math.min(1, (innerHeight * 0.65 - bounds.top) / Math.max(1, bounds.height)));
  meter.style.transform = 'scaleX(' + position + ')';
}
function queueMeter() {
  if (!scheduled) { scheduled = true; requestAnimationFrame(updateMeter); }
}
addEventListener('scroll', queueMeter, { passive: true });
addEventListener('resize', queueMeter);
updateMeter();

const scaleKey = 'scs-terminal-reading-size';
const size = document.querySelector('.text-size');
const controls = [...size.querySelectorAll('button')];
let offset = 0;
try { offset = Math.min(7, Math.max(-1, Number(localStorage.getItem(scaleKey)) || 0)); } catch {}
function updateSize() {
  document.documentElement.style.setProperty('--text-adjust', offset + 'px');
  controls[0].disabled = offset <= -1;
  controls[1].disabled = offset >= 7;
  queueMeter();
}
controls.forEach(control => control.addEventListener('click', () => {
  offset = Math.min(7, Math.max(-1, offset + Number(control.dataset.scale)));
  try { localStorage.setItem(scaleKey, String(offset)); } catch {}
  updateSize();
}));
updateSize();
size.hidden = false;

const check = puzzleService ? async payload => {
  const session = await getReaderSession();
  const headers = { 'Content-Type': 'application/json' };
  if (session) headers.Authorization = `Bearer ${session.access_token}`;
  return fetch(new URL('/check', puzzleService), {
    method: 'POST', headers, body: JSON.stringify(payload), signal: AbortSignal.timeout(8000)
  });
} : undefined;
const pilot = await loadPilot().catch(() => null);
mountPuzzle(document.getElementById('wheel-mount'), '', { openInline: true, check: pilot?.check ?? check, brief: pilot,
  onSuccess() {
    const panel = document.querySelector('.puzzle-inline');
    panel?.classList.remove('puzzle-success');
    requestAnimationFrame(() => panel?.classList.add('puzzle-success'));
  }
});
