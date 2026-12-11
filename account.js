import { getClient } from './auth-client.js';

const form = document.querySelector('#sign-in');
const reader = document.querySelector('#reader-session');
const email = document.querySelector('#email');
const readerEmail = document.querySelector('#reader-email');
const status = document.querySelector('#account-status');
const logout = document.querySelector('#sign-out');
const submit = form.querySelector('button');

function showSession(session) {
  form.hidden = Boolean(session);
  reader.hidden = !session;
  readerEmail.textContent = session?.user?.email ?? '';
  status.textContent = '';
}
async function run() {
  const client = await getClient();
  if (!client) {
    status.textContent = 'Reader accounts are not available yet.';
    return;
  }
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  showSession(data.session);
  client.auth.onAuthStateChange((_event, session) => showSession(session));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    submit.disabled = true;
    status.textContent = 'Sending sign-in link…';
    try {
      const returnTo = new URL('account.html', location.href);
      const { error } = await client.auth.signInWithOtp({
        email: email.value.trim(),
        options: { emailRedirectTo: returnTo.href, shouldCreateUser: true }
      });
      if (error) throw error;
      status.textContent = 'Check your inbox. Open the sign-in link in this browser.';
    } catch {
      status.textContent = 'Could not send a sign-in link. Try again in a minute.';
    } finally {
      submit.disabled = false;
    }
  });
  logout.addEventListener('click', async () => {
    logout.disabled = true;
    try {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
      email.value = '';
      showSession(null);
      status.textContent = 'Signed out.';
    } catch {
      status.textContent = 'Could not sign out. Try again.';
    } finally {
      logout.disabled = false;
    }
  });
}
run().catch(() => { status.textContent = 'Could not load reader sign-in. Please try again.'; });
