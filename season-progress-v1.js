export const seasonOne = {
  id: 'origins',
  count: 23,
  episodePath(episode) { return 'episode-' + String(episode).padStart(2, '0') + '.html'; }
};

const key = season => 'scs-progress-v1:' + season.id;
const valid = (episode, season) => Number.isInteger(episode) && episode >= 1 && episode <= season.count;

export function loadProgress(season, storage) {
  try {
    const value = JSON.parse((storage ?? globalThis.localStorage).getItem(key(season)));
    const completed = Array.isArray(value?.completed) ? [...new Set(value.completed.filter(n => valid(n, season)))] : [];
    return { completed, active: valid(value?.active, season) && !completed.includes(value.active) ? value.active : null };
  } catch {
    return { completed: [], active: null };
  }
}

export function nextEntry(progress, season) {
  if (progress.completed.length === season.count) return { state: 'complete', episode: 1 };
  if (progress.active) return { state: 'resume', episode: progress.active };
  if (!progress.completed.length) return { state: 'begin', episode: 1 };
  const frontier = Math.max(...progress.completed);
  const episode = Array.from({ length: season.count }, (_, i) => i + 1)
    .find(n => n > frontier && !progress.completed.includes(n))
    ?? Array.from({ length: season.count }, (_, i) => i + 1).find(n => !progress.completed.includes(n));
  return { state: 'resume', episode };
}

export function recordProgress(season, episode, event, storage) {
  const progress = loadProgress(season, storage);
  if (!valid(episode, season)) return progress;
  if (event === 'start' && !progress.completed.includes(episode)) progress.active = episode;
  if (event === 'complete' && !progress.completed.includes(episode)) {
    progress.completed.push(episode);
    if (progress.active === episode) progress.active = null;
  }
  try { (storage ?? globalThis.localStorage).setItem(key(season), JSON.stringify(progress)); } catch {}
  return progress;
}
