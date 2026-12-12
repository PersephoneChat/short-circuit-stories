import { seasonOne, loadProgress, nextEntry } from './season-progress-v1.js';
import { getReaderSession, readAccountProgress } from './account-progress.js';
import { syncReaderProgress } from './progress-sync.js';
import { getPilotProgress } from './origins-pilot.js?v=origins-locks-2';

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
const unlocked = document.getElementById('pilot-episodes');
const rail = unlocked?.querySelector('ul');
let refreshNumber = 0;

function renderSeason(state, pilot) {
  const current = pilot ? (pilot.nextEpisode > seasonOne.count ? { episode: 1, state: 'complete' }
    : { episode: pilot.nextEpisode, state: pilot.completed.length ? 'resume' : 'begin' }) : nextEntry(state, seasonOne);
  const number = String(current.episode).padStart(2, '0');
  entry.href = seasonOne.episodePath(current.episode);
  entry.querySelector('span').textContent = current.state === 'resume' ? 'Continue episode ' + current.episode
    : current.state === 'complete' ? 'Replay season 1' : 'Begin season 1';
  media.src = 'episode-' + number + '.png';
  episodeTitle.textContent = titles[current.episode - 1];
  summary.textContent = summaries[current.episode - 1];
  episodeLabel.textContent = current.state === 'complete' ? 'Season complete' : 'Episode ' + number;
  const total = pilot?.completed.length ?? state.completed.length;
  progress.max = seasonOne.count;
  progress.setAttribute('aria-label', pilot ? 'Pilot puzzles completed' : 'Season 1 episodes completed');
  progress.value = total;
  progress.hidden = total === 0;
  renderCarousel(pilot);
}

function renderCarousel(pilot) {
  if (!rail) return;
  unlocked.hidden = !pilot;
  rail.replaceChildren();
  if (!pilot) return;
  const items = pilot.completed.filter(n => n < pilot.nextEpisode).reverse().map(number => ({ number, state: 'Solved' }));
  if (pilot.nextEpisode <= seasonOne.count) items.unshift({ number: pilot.nextEpisode, state: 'Up next' });
  for (const { number, state } of items) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    const thumbnail = document.createElement('img');
    const info = document.createElement('span');
    const label = document.createElement('small');
    const title = document.createElement('strong');
    link.href = seasonOne.episodePath(number);
    thumbnail.src = `episode-${String(number).padStart(2, '0')}.png`;
    thumbnail.alt = '';
    thumbnail.loading = 'lazy';
    label.textContent = `${state} · Episode ${number}`;
    title.textContent = titles[number - 1];
    info.append(label, title);
    link.append(thumbnail, info);
    item.append(link);
    rail.append(item);
  }
}
async function refreshSeason() {
  const request = ++refreshNumber;
  try {
    const session = await getReaderSession();
    const owner = session?.user.id;
    if (owner) {
      const pilot = await getPilotProgress(session).catch(() => null);
      if (pilot) {
        if (request === refreshNumber) renderSeason(null, pilot);
        void syncReaderProgress(owner, seasonOne).catch(() => {});
        return;
      }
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
document.addEventListener('visibilitychange', () => { if (!document.hidden) void refreshSeason(); });
addEventListener('storage', (event) => {
  if (event.key?.startsWith('nshw-reader-session-v1') || event.key?.startsWith('scs-progress-v1:')) refreshSeason();
});
refreshSeason();
