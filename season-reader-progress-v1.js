import { seasonOne, recordProgress } from './season-progress-v1.js';

const chapter = document.getElementById('chapter');
const end = document.querySelector('.record-end');
const episode = Number(/\/episode-(\d+)\.html$/.exec(location.pathname)?.[1]);

if (chapter && end && episode) {
  let started = false;
  let finished = false;
  function start() {
    if (!started && !finished) {
      started = true;
      recordProgress(seasonOne, episode, 'start');
    }
  }
  function complete() {
    if (!finished) {
      finished = true;
      recordProgress(seasonOne, episode, 'complete');
    }
  }
  document.querySelectorAll('a[href="#chapter"]').forEach(link => link.addEventListener('click', start));
  for (const link of document.querySelectorAll('.episode-nav a')) {
    if (link.getAttribute('href') === seasonOne.episodePath(episode + 1)) link.addEventListener('click', complete);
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
