import { seasonOne, recordProgress } from './season-progress-v1.js';
import { getReaderSession } from './account-progress.js';
import { queueReaderProgress, syncReaderProgress } from './progress-sync.js';

const chapter = document.getElementById('chapter');
const end = document.querySelector('.record-end');
const episode = Number(/\/episode-(\d+)\.html$/.exec(location.pathname)?.[1]);

if (chapter && end && episode) {
  let started = false;
  let finished = false;
  let completion;
  const reader = getReaderSession().catch(() => undefined);
  function record(event) {
    const queued = reader.then((session) => {
      if (session === null) recordProgress(seasonOne, episode, event);
      else if (session) queueReaderProgress(session.user.id, seasonOne, episode, event);
    });
    queued.then(flush).catch(() => {});
    return queued;
  }
  async function flush() {
    const session = await reader;
    if (session) await syncReaderProgress(session.user.id, seasonOne);
  }
  reader.then(flush).catch(() => {});
  addEventListener('online', () => { flush().catch(() => {}); });
  function start() {
    if (!started && !finished) {
      started = true;
      record('start');
    }
  }
  function complete() {
    if (!finished) {
      finished = true;
      completion = record('complete');
    }
    return completion;
  }
  document.querySelectorAll('a[href="#chapter"]').forEach(link => link.addEventListener('click', start));
  for (const link of document.querySelectorAll('.episode-nav a')) {
    if (link.getAttribute('href') !== seasonOne.episodePath(episode + 1)) continue;
    link.addEventListener('click', event => {
      const queued = complete();
      if (!queued || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const target = link.href;
      const deadline = new Promise(resolve => setTimeout(resolve, 1200));
      Promise.race([queued, deadline]).finally(() => location.assign(target));
    });
  }
  if ('IntersectionObserver' in window) {
    const first = chapter.querySelector('p');
    if (first) {
      const beginObserver = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) { start(); beginObserver.disconnect(); }
      }, { rootMargin: '0px 0px -20% 0px' });
      beginObserver.observe(first);
    }
    const endObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && started) { complete(); endObserver.disconnect(); }
    }, { threshold: 0.8 });
    endObserver.observe(end);
  }
}
