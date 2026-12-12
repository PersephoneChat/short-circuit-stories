import { getReaderSession } from './account-progress.js';
import { puzzleService } from './puzzle-service.js';
import { readPilotArchive } from './origins-pilot.js?v=origins-locks-2';
import { evidenceViewer } from './origins-evidence.js';

const groups = [...document.querySelectorAll('[data-reward-category]')];
const original = groups.map(group => [...group.children]);
let revision = 0;
const headers = session => ({ Authorization: `Bearer ${session.access_token}` });
for (const group of groups) group.closest('details').id = group.dataset.rewardCategory;
function openLinkedCategory() {
  const selected = groups.find(group => `#${group.dataset.rewardCategory}` === location.hash);
  if (selected) {
    const category = selected.closest('details');
    category.open = true;
    category.scrollIntoView({ block: 'nearest' });
  }
}
addEventListener('hashchange', openLinkedCategory);

async function refresh() {
  const request = ++revision;
  groups.forEach((group, index) => group.replaceChildren(...original[index]));
  try {
    const session = await getReaderSession();
    if (!session || request !== revision) return;
    const playtest = await readPilotArchive(null, session).catch(() => null);
    if (request !== revision || (await getReaderSession())?.user.id !== session.user.id) return;
    if (playtest) {
      const toolkit = groups.find(group => group.dataset.rewardCategory === 'operator-toolkit');
      const compass = toolkit?.querySelector('a[href="goldwing-decoder.html"]');
      if (compass) compass.hidden = !playtest.rewards.some(item => item.id === 'goldwing-compass');
      for (const reward of playtest.rewards) {
        if (reward.id === 'goldwing-compass') continue;
        const group = groups.find(element => element.dataset.rewardCategory === reward.category);
        if (!group) continue;
        group.querySelector('.muted')?.remove();
        group.append(evidenceViewer(reward.id, reward.title));
      }
      return;
    }
    if (!puzzleService) return;
    const response = await fetch(new URL('/operator-rewards', puzzleService), { headers: headers(session), signal: AbortSignal.timeout(8000) });
    if (!response.ok) return;
    const { rewards } = await response.json();
    if ((await getReaderSession())?.user.id !== session.user.id || request !== revision) return;
    for (const reward of rewards) {
      const group = groups.find(element => element.dataset.rewardCategory === reward.category);
      if (!group) continue;
      group.querySelector('.muted')?.remove();
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = reward.title;
      button.addEventListener('click', async () => {
        button.disabled = true;
        try {
          const latest = await getReaderSession();
          if (latest?.user.id !== session.user.id || request !== revision) return;
          const url = new URL('/operator-reward', puzzleService);
          url.searchParams.set('id', reward.id);
          const item = await fetch(url, { headers: headers(latest), signal: AbortSignal.timeout(15000) });
          if (!item.ok) throw new Error('Reward not available');
          const file = await item.blob();
          if (request !== revision) return;
          const blob = URL.createObjectURL(file);
          const link = document.createElement('a');
          link.href = blob;
          link.download = reward.filename;
          link.click();
          setTimeout(() => URL.revokeObjectURL(blob), 30000);
        } catch {
          button.textContent = `Retry: ${reward.title}`;
        } finally {
          button.disabled = false;
        }
      });
      group.append(button);
    }
  } catch {}
}

addEventListener('pageshow', refresh);
document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); });
addEventListener('reader-session-changed', refresh);
addEventListener('storage', event => { if (event.key === 'nshw-reader-session-v1') refresh(); });
refresh();
openLinkedCategory();
