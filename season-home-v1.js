import { seasonOne, loadProgress, nextEntry } from './season-progress-v1.js';

const row = document.querySelector('[data-season="origins"]');
const options = document.getElementById('season-one-titles');
const titles = JSON.parse(options.textContent);
const entry = row.querySelector('.season-entry');
const media = row.querySelector('img');
const episodeTitle = row.querySelector('[data-episode-title]');
const episodeLabel = row.querySelector('[data-episode-label]');
const progress = row.querySelector('progress');
const save = document.getElementById('save');
const library = document.getElementById('libraryStatus');
const saveLabel = document.getElementById('save-label');
let saved = false;
try { saved = localStorage.getItem('nightshift-saved') === 'true'; } catch {}

function renderSeason() {
  const state = loadProgress(seasonOne);
  const current = nextEntry(state, seasonOne);
  const number = String(current.episode).padStart(2, '0');
  entry.href = seasonOne.episodePath(current.episode) + (current.state === 'resume' ? '#chapter' : '');
  entry.querySelector('span').textContent = current.state === 'resume' ? 'Continue episode ' + current.episode
    : current.state === 'complete' ? 'Replay season 1' : 'Begin season 1';
  media.src = 'episode-' + number + '.png';
  episodeTitle.textContent = titles[current.episode - 1];
  episodeLabel.textContent = current.state === 'complete' ? 'Season complete' : 'Episode ' + number;
  progress.value = state.completed.length;
  progress.hidden = state.completed.length === 0;
}
function renderLibrary() {
  saveLabel.textContent = saved ? 'In my library' : 'My library';
  save.setAttribute('aria-pressed', String(saved));
  library.textContent = saved ? 'Night Shift: Hollow Weapons is saved on this device.' : 'Your library is empty.';
}
save.addEventListener('click', () => {
  saved = !saved;
  try { localStorage.setItem('nightshift-saved', String(saved)); } catch {}
  renderLibrary();
});
addEventListener('pageshow', renderSeason);
addEventListener('storage', renderSeason);
renderSeason();
renderLibrary();
