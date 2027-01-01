import { evidenceViewer } from './origins-evidence.js';

export function normalizeAnswer(value) {
  return value.trim().replace(/[_\s]+/g, '_').toUpperCase();
}

export function mountAnswerTerminal(mount, { episode, check, brief, slots, onSuccess, mountArtifact, artifactPrompt = 'Join the report fragments first.' }) {
  const panel = document.createElement('section');
  panel.className = 'episode-puzzle puzzle-inline answer-terminal';
  panel.setAttribute('aria-labelledby', 'answer-terminal-title');
  panel.innerHTML = `
    <header class="answer-terminal-head">
      <h2 id="answer-terminal-title">Episode puzzle</h2>
      <p class="answer-brief"></p>
    </header>
    <div class="answer-log" role="log" aria-label="Attempt history" tabindex="0"></div>
    <form class="answer-form">
      <label class="answer-prompt" for="episode-answer" aria-hidden="true">&gt;</label>
      <span class="answer-field">
        <input id="episode-answer" aria-label="Episode solution" type="text" enterkeyhint="go"
          autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder=" " maxlength="120">
        <span class="answer-cursor" aria-hidden="true">_</span>
      </span>
      <button type="submit">Enter</button>
    </form>`;
  mount.replaceWith(panel);

  const head = panel.querySelector('header');
  const log = panel.querySelector('.answer-log');
  const form = panel.querySelector('form');
  const input = form.querySelector('input');
  const submit = form.querySelector('button');
  panel.querySelector('h2').textContent = brief?.name ?? 'Episode puzzle';
  panel.querySelector('.answer-brief').textContent = brief?.clue
    ?? (check ? 'Enter your solution.' : 'This episode’s puzzle is not available yet.');
  if (brief?.compass) {
    const compass = document.createElement('a');
    compass.href = 'goldwing-decoder.html';
    compass.target = '_blank';
    compass.rel = 'noopener noreferrer';
    compass.textContent = 'Open Goldwing Compass';
    head.append(compass);
  }
  if (brief?.evidence) head.append(evidenceViewer(brief.evidence.id, brief.evidence.title));
  const artifactReady = mountArtifact?.(head);

  function print(value, kind = 'reply') {
    const row = document.createElement('p');
    row.className = 'answer-' + kind;
    row.textContent = value;
    log.append(row);
    log.scrollTop = log.scrollHeight;
  }

  const hints = [brief?.hint, brief?.hint2].filter(Boolean);
  let misses = 0, pending = false, accepted = false;
  input.disabled = submit.disabled = !check;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!check || pending || accepted) return;
    const guess = input.value.trim();
    if (!guess) return;
    if (artifactReady && !artifactReady()) {
      print(artifactPrompt);
      return;
    }
    const answer = normalizeAnswer(guess);
    if (!/^[a-z0-9]+(?:[ _]+[a-z0-9]+)*$/i.test(guess) || answer.length > slots) {
      print(`Use letters, numbers and spaces. Maximum ${slots} characters.`);
      return;
    }

    print('> ' + guess, 'guess');
    pending = submit.disabled = input.readOnly = true;
    form.setAttribute('aria-busy', 'true');
    let retry = false;
    try {
      const response = await check({ episode, answer });
      const verdict = response.ok ? await response.json() : {};
      if (verdict.correct === true) {
        accepted = true;
        print(verdict.rewardReleased ? 'ACCESS GRANTED. New records in Deep Space Operator Access.'
          : verdict.nextEpisode === 24 ? 'ACCESS GRANTED. Origins complete.' : 'ACCESS GRANTED.', 'granted');
        onSuccess?.(panel);
      } else if (verdict.correct === false) {
        misses++;
        print(misses === 1 ? 'No match. Try another answer.' : 'No match.');
        if (misses % 2 === 0 && hints[misses / 2 - 1]) print('Hint: ' + hints[misses / 2 - 1], 'hint');
      } else {
        retry = true;
        print(({ 401: 'Sign in before submitting again.', 403: 'This puzzle is still locked.',
          404: 'This episode’s puzzle is not available yet.',
          429: 'Too many attempts. Try again in a minute.' })[response.status] ?? 'Could not check the answer. Try again.');
      }
    } catch {
      retry = true;
      print('Could not check the answer. Try again.');
    } finally {
      pending = false;
      submit.disabled = input.readOnly = accepted;
      form.removeAttribute('aria-busy');
      if (!retry) input.value = '';
      if (!accepted && (document.activeElement === submit || document.activeElement === document.body)) {
        input.focus({ preventScroll: true });
      }
    }
  });
  return panel;
}
