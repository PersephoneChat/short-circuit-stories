import { getClient } from './auth-client.js';
import { readProfile, portraitURL } from './operator-profile.js';

const menu = document.querySelector('.profile-menu');
if (menu) {
  const summary = menu.querySelector('summary');
  const profile = menu.querySelector('[data-profile-link]');
  const signOut = menu.querySelector('[data-profile-signout]');
  const title = summary.querySelector('span');
  const icon = summary.querySelector('svg');
  const face = document.createElement('img');
  face.className = 'profile-thumb';
  face.alt = '';
  face.hidden = true;
  icon.before(face);
  let version = 0;
  async function update(client, session) {
    const request = ++version;
    title.textContent = session ? 'Operator' : 'Profile';
    profile.textContent = session ? 'Operator profile' : 'Sign in';
    signOut.hidden = !session;
    face.hidden = true;
    icon.style.display = '';
    face.removeAttribute('src');
    if (!session) return;
    try {
      const owner = session.user.id;
      const record = await readProfile(client, owner);
      if (!record || request !== version) return;
      title.textContent = `@${record.handle}`;
      if (!record.has_avatar) return;
      const url = await portraitURL(client, owner);
      if (url && request === version) { face.src = url; face.hidden = false; icon.style.display = 'none'; }
    } catch {}
  }
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      summary.focus();
    }
  });
  getClient().then(async client => {
    if (!client) return;
    const { data } = await client.auth.getSession();
    void update(client, data.session);
    client.auth.onAuthStateChange((_event, session) => setTimeout(() => update(client, session), 0));
    addEventListener('pageshow', async () => { const { data } = await client.auth.getSession(); void update(client, data.session); });
    signOut.querySelector('button').addEventListener('click', async event => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const { error } = await client.auth.signOut({ scope: 'local' });
        if (error) throw error;
        menu.open = false;
        summary.focus();
        window.dispatchEvent(new Event('reader-session-changed'));
      } catch {
        button.textContent = 'Retry sign out';
      } finally {
        button.disabled = false;
      }
    });
  }).catch(() => {});
}
