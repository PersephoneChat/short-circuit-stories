import { seasonOne, loadProgress, nextEntry } from './season-progress-v1.js';
import { getReaderSession, readAccountProgress } from './account-progress.js';
import { syncReaderProgress } from './progress-sync.js';

const row = document.querySelector('[data-season="origins"]');
const options = document.getElementById('season-one-titles');
const titles = JSON.parse(options.textContent);
const entry = row.querySelector('.season-entry');
const media = row.querySelector('img');
const episodeTitle = row.querySelector('[data-episode-title]');
const episodeLabel = row.querySelector('[data-episode-label]');
const progress = row.querySelector('progress');
const summaries = JSON.parse(document.getElementById('season-one-summaries').textContent);
const summary = row.querySelector('[data-episode-summary]');
let refreshNumber = 0;

function renderSeason(state) {
  const current = nextEntry(state, seasonOne);
  const number = String(current.episode).padStart(2, '0');
  entry.href = seasonOne.episodePath(current.episode) + (current.state === 'resume' ? '#chapter' : '');
  entry.querySelector('span').textContent = current.state === 'resume' ? 'Continue episode ' + current.episode
    : current.state === 'complete' ? 'Replay season 1' : 'Begin season 1';
  media.src = 'episode-' + number + '.png';
  episodeTitle.textContent = titles[current.episode - 1];
  summary.textContent = summaries[current.episode - 1];
  episodeLabel.textContent = current.state === 'complete' ? 'Season complete' : 'Episode ' + number;
  progress.value = state.completed.length;
  progress.hidden = state.completed.length === 0;
}
async function refreshSeason() {
  const request = ++refreshNumber;
  try {
    const session = await getReaderSession();
    const owner = session?.user.id;
    if (owner) {
      await syncReaderProgress(owner, seasonOne).catch(() => {});
      const progress = await readAccountProgress(seasonOne, owner);
      if (request === refreshNumber && progress) renderSeason(progress);
    } else if (request === refreshNumber) {
      renderSeason(loadProgress(seasonOne));
    }
  } catch {
    // Preserve the available season entry when the account service is offline.
  }
}
addEventListener('reader-session-changed', refreshSeason);
addEventListener('pageshow', refreshSeason);
addEventListener('online', refreshSeason);
addEventListener('storage', (event) => {
  if (event.key?.startsWith('nshw-reader-session-v1') || event.key?.startsWith('scs-progress-v1:')) refreshSeason();
});
refreshSeason();
