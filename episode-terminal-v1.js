import './season-reader-progress-v1.js';
import { mountAnswerTerminal } from './episode-answer-terminal.js?v=dos-prompt-3';
import { getReaderSession } from './account-progress.js';
import { puzzleService } from './puzzle-service.js';
import { getPilotProgress, loadPilot, pilotPath, originsCount } from './origins-pilot.js?v=origins-locks-2';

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
const episode = /\/(episode-(\d+))\.html$/.exec(location.pathname);
const number = Number(episode?.[2]);
const originsAnswerSlots = 20;
const progress = number >= 1 && number <= originsCount
  ? await getReaderSession().then(getPilotProgress).catch(() => null) : null;
if (progress && number > progress.nextEpisode) {
  const transcript = document.querySelector('.transcript');
  const gate = document.createElement('section');
  gate.className = 'transcript';
  const title = document.createElement('h2');
  title.textContent = 'Episode locked';
  const explanation = document.createElement('p');
  explanation.textContent = `Solve Episode ${progress.nextEpisode} to continue.`;
  const resume = document.createElement('a');
  resume.className = 'command';
  resume.href = pilotPath(progress.nextEpisode);
  resume.textContent = `Continue Episode ${progress.nextEpisode}`;
  gate.append(title, explanation, resume);
  transcript.hidden = true;
  transcript.before(gate);
  document.querySelector('.skip').hidden = true;
} else {
  const pilot = progress ? await loadPilot(episode[1]).catch(() => null) : null;
  const mountArtifact = number === 1 && pilot?.artifact === 'mammoth-incident-gd01'
    ? (await import('./episode-one-report.js?v=gd01')).mountIncidentReport : undefined;
  const keyway = number === 2 && pilot?.artifact === 'goldwing-keyway';
  const keywayArtifact = keyway ? (await import('./episode-two-keyway.js?v=pcb04')).mountKeyway : undefined;
  const inspection = number === 3 && pilot?.artifact === 'goldwing-uv-journal';
  const inspectionArtifact = inspection ? (await import('./episode-three-inspection.js?v=journal-uv-1')).mountInspection : undefined;
  const contact = number === 4 && pilot?.artifact === 'globetec-contact-mask';
  const contactArtifact = contact ? (await import('./episode-four-contact.js?v=mask-1')).mountContactRecovery : undefined;
  const ladder = number === 5 && pilot?.artifact === 'cloudkicker-four-feed';
  const ladderArtifact = ladder ? (await import('./episode-five-ladder.js?v=ladder-1')).mountLadder : undefined;
  const next = number > 0 ? [...document.querySelectorAll('.episode-nav a')].find(a => a.getAttribute('href') === pilotPath(number + 1)) : null;
  const locked = Boolean(progress && number === progress.nextEpisode && next);
  const gateNote = document.createElement('span');
  if (locked) {
    next.hidden = true;
    gateNote.textContent = 'Solve this puzzle to continue.';
    next.before(gateNote);
  }
  mountAnswerTerminal(document.getElementById('wheel-mount'), { episode: episode?.[1], slots: originsAnswerSlots, check: pilot?.check ?? (progress ? undefined : check), brief: pilot,
    mountArtifact: inspectionArtifact ? head => inspectionArtifact(head, pilot.journal) : ladderArtifact ?? contactArtifact ?? keywayArtifact ?? mountArtifact,
    artifactPrompt: ladder ? 'Bring all four stages online before entering the control mode.' : contact ? 'Restore the contact image before entering its symbol match.' : inspection ? 'Recover both UV markings first.' : keyway ? 'Trace a circuit all the way to OUT first.' : undefined,
    onSuccess(panel) {
      if (locked) {
        next.hidden = false;
        gateNote.remove();
      }
      panel.classList.remove('puzzle-success');
      requestAnimationFrame(() => panel.classList.add('puzzle-success'));
    }
  });
}
