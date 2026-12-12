import { evidenceViewer } from './origins-evidence.js';

const symbols = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_';
const size = 24;
const wrap = (n) => (n % symbols.length + symbols.length) % symbols.length;
const motion = matchMedia('(prefers-reduced-motion: reduce)');

export function mountPuzzle(nextButton, endpoint, { check, onSuccess, openInline = false, brief } = {}) {
  const match = /\/(episode-\d{2,})\.html$/.exec(location.pathname);
  if (!match) return () => {};
  const episode = match[1];
  const trigger = document.createElement('button');
  trigger.className = 'puzzle-open';
  trigger.type = 'button';
  trigger.textContent = 'Decode episode';
  trigger.hidden = true;
  nextButton.before(trigger);

  const dialog = document.createElement('dialog');
  dialog.className = 'episode-puzzle';
  dialog.setAttribute('aria-labelledby', 'puzzle-title');
  dialog.innerHTML = `
    <div class="puzzle-head">
      <h2 id="puzzle-title">Enter solution</h2>
      <form method="dialog"><button autofocus aria-label="Close puzzle">×</button></form>
    </div>
    <form class="puzzle-entry">
      <div class="puzzle-bank" role="group" aria-label="20 combination wheels" aria-describedby="puzzle-help"></div>
      <p id="puzzle-help"><code>_</code> = space. Leave unused wheels untouched.</p>
      <div class="puzzle-actions"><button type="submit">Check solution</button><button type="reset">Clear</button></div>
      <p class="puzzle-result" role="status"></p>
    </form>`;
  if (brief) {
    dialog.querySelector('#puzzle-title').textContent = brief.name;
    const clues = document.createElement('div');
    clues.className = 'pilot-brief';
    const marker = document.createElement('strong');
    marker.textContent = 'PRIVATE OPERATOR PLAYTEST';
    const clue = document.createElement('p');
    clue.textContent = brief.clue;
    clue.style.whiteSpace = 'pre-wrap';
    clues.append(marker, clue);
    if (brief.compass) {
      const compass = document.createElement('a');
      compass.href = 'goldwing-decoder.html';
      compass.target = '_blank';
      compass.rel = 'noopener noreferrer';
      compass.textContent = 'Open Goldwing Compass (new tab)';
      clues.append(compass);
    }
    if (brief.evidence) clues.append(evidenceViewer(brief.evidence.id, brief.evidence.title));
    for (const [i, text] of [brief.hint, brief.hint2].entries()) {
      if (!text) continue;
      const hint = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = `Hint ${i + 1}`;
      const detail = document.createElement('p');
      detail.textContent = text;
      hint.append(summary, detail);
      clues.append(hint);
    }
    dialog.querySelector('.puzzle-entry').before(clues);
  }
  document.body.append(dialog);
  trigger.onclick = () => dialog.showModal();
  const form = dialog.querySelector('.puzzle-entry');
  const bank = dialog.querySelector('.puzzle-bank');
  const result = dialog.querySelector('.puzzle-result');
  const submit = form.querySelector('[type=submit]');
  if (!endpoint && !check) {
    submit.disabled = true;
    result.textContent = 'Answer checking is not open yet.';
  }
  const wheels = [];
  let revision = 0;
  let pending = false;

  function render(w, p, blank = false) {
    const n = Math.round(p);
    const values = blank ? ['', '·', ''] : [-1, 0, 1].map(d => symbols[wrap(n + d)]);
    w.cells.forEach((cell, i) => { cell.textContent = values[i]; });
    w.drum.style.transform = `translateY(${(n - p) * size}px)`;
  }
  function stop(w, value) {
    cancelAnimationFrame(w.frame);
    w.value = value === null ? null : wrap(value);
    w.position = w.value ?? 0;
    render(w, w.position, w.value === null);
    const symbol = w.value === null ? 'unused' : symbols[w.value];
    w.button.setAttribute('aria-label', `Position ${w.number}, ${symbol === '_' ? 'space' : symbol}`);
  }
  function changed() { revision++; if (endpoint || check) result.textContent = ''; }
  function step(w, amount) {
    changed();
    stop(w, (w.value ?? (amount > 0 ? -1 : 0)) + amount);
  }
  function snap(w, value) {
    const from = w.position, started = performance.now();
    changed();
    w.value = wrap(value);
    if (motion.matches || Math.abs(from - value) < 0.1) return stop(w, value);
    const length = Math.min(320, 120 + Math.abs(value - from) * 26);
    function tick(now) {
      const t = Math.min(1, (now - started) / length);
      w.position = from + (value - from) * (1 - (1 - t) ** 3);
      render(w, w.position);
      if (t < 1) w.frame = requestAnimationFrame(tick);
      else stop(w, value);
    }
    w.frame = requestAnimationFrame(tick);
  }

  for (let i = 0; i < 20; i++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'puzzle-wheel';
    const drum = document.createElement('span');
    drum.className = 'puzzle-drum';
    drum.setAttribute('aria-hidden', 'true');
    for (let j = 0; j < 3; j++) drum.append(document.createElement('span'));
    button.append(drum);
    bank.append(button);
    const w = { button, drum, cells: [...drum.children], number: i + 1 };
    wheels.push(w);
    stop(w, null);
    button.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || w.drag) return;
      cancelAnimationFrame(w.frame);
      w.drag = { id: e.pointerId, start: e.clientY, previous: e.clientY,
        time: performance.now(), from: w.position, speed: 0, moved: false };
      button.setPointerCapture(e.pointerId);
    };
    button.onpointermove = (e) => {
      const d = w.drag;
      if (!d || d.id !== e.pointerId) return;
      const distance = d.start - e.clientY;
      if (!d.moved && Math.abs(distance) < 5) return;
      d.moved = true;
      const now = performance.now();
      if (e.clientY !== d.previous) {
        d.speed = (d.previous - e.clientY) / Math.max(8, now - d.time);
        d.previous = e.clientY;
        d.time = now;
      }
      w.position = d.from + distance / size;
      render(w, w.position);
    };
    button.onpointerup = (e) => {
      const d = w.drag;
      if (!d || d.id !== e.pointerId) return;
      w.drag = null;
      if (!d.moved) {
        const top = button.getBoundingClientRect().top;
        return step(w, e.clientY < top + size ? -1 : 1);
      }
      const coast = !motion.matches && performance.now() - d.time < 90
        ? Math.max(-8, Math.min(8, d.speed * 2.5)) : 0;
      snap(w, Math.round(w.position + coast));
    };
    button.onpointercancel = button.onlostpointercapture = (e) => {
      if (w.drag?.id !== e.pointerId) return;
      w.drag = null;
      stop(w, w.value);
    };
    button.onclick = (e) => { if (e.detail === 0) step(w, 1); };
    button.onkeydown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        step(w, e.key === 'ArrowUp' ? 1 : -1);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault(); changed(); stop(w, null);
      } else if (e.key === ' ' || /^[0-9a-z_]$/i.test(e.key)) {
        e.preventDefault();
        changed();
        stop(w, symbols.indexOf(e.key === ' ' ? '_' : e.key.toUpperCase()));
        wheels[i + 1]?.button.focus();
      }
    };
  }
  form.onreset = () => { changed(); wheels.forEach(w => stop(w, null)); };
  form.onsubmit = async e => {
    e.preventDefault();
    if ((!endpoint && !check) || pending) return;
    const last = wheels.findLastIndex(w => w.value !== null);
    if (last < 0) { result.textContent = 'Enter a solution first.'; return; }
    const entry = wheels.slice(0, last + 1);
    if (entry.some(w => w.value === null)) {
      result.textContent = 'Fill unused positions before your final character.';
      return;
    }
    const answer = entry.map(w => symbols[w.value]).join('');
    pending = true;
    submit.disabled = true;
    const submitted = revision;
    result.textContent = 'Checking solution…';
    try {
      const response = check ? await check({ episode, answer }) : await fetch(endpoint, {
        method: 'POST', credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ episode, answer }), signal: AbortSignal.timeout(8000)
      });
      const data = response.ok ? await response.json() : {};
      if (submitted === revision) {
        result.textContent = response.status === 429 ? 'Too many attempts. Try again in a minute.'
          : response.status === 404 ? 'This episode’s puzzle is not available yet.'
          : response.status === 401 ? 'Sign in to claim this release, then submit again.'
          : data.correct === true ? (data.rewardReleased ? 'Solution accepted. New records in Deep Space Operator Access.'
            : data.nextEpisode === 24 ? 'Solution accepted. Origins complete.' : 'Solution accepted.')
          : data.correct === false ? 'No match. Try again.'
          : 'Could not check the solution. Try again.';
        if (data.correct === true) onSuccess?.(dialog);
      }
    } catch {
      if (submitted === revision) result.textContent = 'Could not check the solution. Try again.';
    } finally {
      pending = false;
      submit.disabled = false;
    }
  };
  if (openInline) {
    const panel = document.createElement('div');
    panel.className = 'episode-puzzle puzzle-inline';
    panel.append(...dialog.children);
    panel.querySelector('.puzzle-head form').remove();
    nextButton.replaceWith(panel);
    dialog.remove();
    trigger.remove();
    return () => {};
  }
  return (lastPage) => { trigger.hidden = !lastPage; nextButton.hidden = lastPage; };
}
