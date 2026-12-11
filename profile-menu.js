import { getClient } from './auth-client.js';

const menu = document.querySelector('.profile-menu');
if (menu) {
  const summary = menu.querySelector('summary');
  const profile = menu.querySelector('[data-profile-link]');
  const signOut = menu.querySelector('[data-profile-signout]');
  function update(session) {
    profile.textContent = session ? 'Your profile' : 'Sign in';
    signOut.hidden = !session;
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
    update(data.session);
    client.auth.onAuthStateChange((_event, session) => update(session));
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
