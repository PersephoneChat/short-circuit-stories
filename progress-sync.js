import { getReaderSession, recordAccountProgress } from './account-progress.js';

const prefix = 'nshw-pending-reader-progress:';
const memory = new Map();
let draining = Promise.resolve();

export function queueReaderProgress(owner, season, episode, event) {
  const key = prefix + owner + ':' + crypto.randomUUID();
  const message = { season: season.id, episode, event, queuedAt: Date.now() };
  memory.set(key, message);
  try { localStorage.setItem(key, JSON.stringify(message)); } catch {}
}

function entriesFor(owner, season) {
  const ownerPrefix = prefix + owner + ':';
  const pending = new Map(memory);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(ownerPrefix)) continue;
      try { pending.set(key, JSON.parse(localStorage.getItem(key))); } catch {}
    }
  } catch {}
  return [...pending].filter(([key, message]) => key.startsWith(ownerPrefix)
    && message?.season === season.id
    && Number.isInteger(message.episode) && message.episode >= 1 && message.episode <= season.count
    && ['start', 'complete'].includes(message.event))
    .sort((a, b) => a[1].queuedAt - b[1].queuedAt);
}

export function syncReaderProgress(owner, season) {
  const flush = draining.catch(() => {}).then(async () => {
    for (const [key, message] of entriesFor(owner, season)) {
      const session = await getReaderSession();
      if (session?.user.id !== owner) break;
      if (!(await recordAccountProgress(season, message.episode, message.event, owner))) break;
      memory.delete(key);
      try { localStorage.removeItem(key); } catch {}
    }
  });
  draining = flush;
  return flush;
}
