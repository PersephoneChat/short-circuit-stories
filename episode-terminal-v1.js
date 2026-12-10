import './season-reader-progress-v1.js';
import { mountPuzzle } from './episode-dials-v1.js';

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

// Practice answers are not included in the live site. Reading order stays open.
mountPuzzle(document.getElementById('wheel-mount'), '', { openInline: true });
