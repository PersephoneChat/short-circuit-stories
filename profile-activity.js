import { getReaderSession } from './account-progress.js';

const url = 'https://puzzles.hollowweapons.com/activity';
const localLink = /^(episode-\d{2,6}\.html|index\.html#(?:archives|episodes|background-checks|classified-documents|operator-toolkit))$/;
const byId = id => document.getElementById(id);
const latest = byId('last-puzzle');
const inbox = byId('notifications-list');
const count = byId('notification-count');
const status = byId('notifications-status');
const mark = byId('notifications-read');
let activeOwner, revision = 0, latestSequence;

function renderEvent(event, prefix = '') {
  const tag = localLink.test(event.href) ? 'a' : 'span';
  const element = document.createElement(tag);
  if (tag === 'a') element.href = event.href;
  element.textContent = prefix + event.label;
  return element;
}

function render(data) {
  const notifications = Array.isArray(data.notifications) ? data.notifications : [];
  const unread = notifications.filter(event => event.sequence > data.readThrough).length;
  latestSequence = notifications[0]?.sequence;
  latest.replaceChildren(data.latestPuzzle ? renderEvent(data.latestPuzzle) : 'No puzzles completed yet.');
  inbox.replaceChildren(...notifications.map(event => {
    const item = document.createElement('li');
    item.toggleAttribute('data-unread', event.sequence > data.readThrough);
    const prefix = { puzzle: 'Puzzle complete: ', reward: 'New item: ', update: 'Update: ' }[event.kind] ?? '';
    const time = document.createElement('time');
    time.dateTime = event.at;
    time.textContent = new Date(event.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    item.append(renderEvent(event, prefix), time);
    return item;
  }));
  inbox.hidden = !notifications.length;
  count.hidden = mark.hidden = !unread;
  count.textContent = `${unread} unread`;
  status.textContent = notifications.length ? '' : 'No notifications yet.';
}

async function request(through) {
  const owner = activeOwner;
  const current = ++revision;
  if (!owner) return;
  try {
    const session = await getReaderSession();
    if (session?.user.id !== owner) return;
    const options = {
      headers: { Authorization: `Bearer ${session.access_token}` }, signal: AbortSignal.timeout(8000)
    };
    if (through !== undefined) {
      options.method = 'POST';
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify({ through });
    }
    const response = await fetch(url, options);
    if (!response.ok) throw Error('Activity unavailable');
    const data = await response.json();
    if (current === revision) render(data);
  } catch {
    if (current !== revision) return;
    if (through === undefined && latest.textContent === 'Checking puzzle history...') latest.textContent = 'Puzzle history unavailable.';
    status.textContent = through === undefined ? 'Could not load notifications. Refresh to try again.' : 'Could not mark notifications as read. Try again.';
  }
}

export function showOperatorActivity(owner) {
  if (owner !== activeOwner) {
    activeOwner = owner;
    revision++;
    latestSequence = undefined;
    latest.textContent = 'Checking puzzle history...';
    status.textContent = 'Checking notifications...';
    inbox.replaceChildren();
    inbox.hidden = count.hidden = mark.hidden = true;
  }
  if (owner) void request();
}

mark.addEventListener('click', async () => {
  if (!latestSequence) return;
  mark.disabled = true;
  try { await request(latestSequence); } finally { mark.disabled = false; }
});
addEventListener('pageshow', event => { if (event.persisted) void request(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) void request(); });
