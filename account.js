import { getClient } from './auth-client.js';
import { authConfig } from './auth-config.js';
import { handlePattern, readProfile, portraitURL, avatarBucket, avatarPath, operatorSince } from './operator-profile.js';
import { showOperatorActivity } from './profile-activity.js?v=origins-locks-2';

const byId = id => document.getElementById(id);
const status = byId('account-status');
const sections = ['access', 'onboarding', 'operator'];
const logout = byId('sign-out');
const callback = new URL('account.html', location.href).href;
let client, user, profile, signupPending = false;
let viewVersion = 0;

function screen(name) {
  sections.forEach(id => { byId(id).hidden = id !== name; });
  logout.hidden = !user;
}

async function show(session) {
  const version = ++viewVersion;
  user = session?.user;
  profile = null;
  if (!user) { showOperatorActivity(null); screen('access'); return; }
  const owner = user;
  const record = await readProfile(client, owner.id);
  if (version !== viewVersion) return;
  profile = record;
  if (!profile) { screen('onboarding'); return; }
  byId('handle').value = profile.handle;
  byId('slogan').value = profile.slogan;
  byId('current-handle').textContent = `@${profile.handle}`;
  byId('operator-since').textContent = operatorSince(owner.created_at);
  byId('operator-email').textContent = owner.email ?? '';
  byId('remove-image').hidden = !profile.has_avatar;
  byId('avatar').hidden = true;
  byId('avatar').removeAttribute('src');
  screen('operator');
  showOperatorActivity(owner.id);
  if (profile.has_avatar) {
    const url = await portraitURL(client, owner.id);
    if (url && version === viewVersion) { byId('avatar').src = url; byId('avatar').hidden = false; }
  }
}

function form(id, action) {
  const element = byId(id);
  element.addEventListener('submit', async event => {
    event.preventDefault();
    const button = element.querySelector('button[type=submit]');
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = 'Working...';
    try { status.textContent = await action(); }
    catch (error) { status.textContent = error.code === '23505' ? 'That Operator handle is already taken.' : (error.publicMessage ?? 'Could not complete that request. Try again.'); }
    finally { button.disabled = false; }
  });
}
function message(text) { return { publicMessage: text }; }
function checkPassword(password) {
  if (password.length < 10 || new TextEncoder().encode(password).length > 72) {
    throw message('Use at least 10 characters and no more than 72 bytes for your password.');
  }
}
function checkHandle(handle) {
  if (!handlePattern.test(handle)) throw message('Use 3 to 24 letters, numbers or underscores.');
}

async function encodePortrait(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) throw message('Choose a JPG, PNG or WebP image up to 12 MB.');
  const objectURL = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectURL;
    await image.decode();
    const size = Math.min(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 320;
    canvas.getContext('2d').drawImage(image, (image.naturalWidth - size) / 2, (image.naturalHeight - size) / 2,
      size, size, 0, 0, 320, 320);
    const data = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (!data) throw message('That image could not be processed.');
    return data;
  } finally { URL.revokeObjectURL(objectURL); }
}

async function refresh() {
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  await show(data.session);
}

async function run() {
  client = await getClient();
  if (!client) throw Error('Unavailable');
  form('join-form', async () => {
    if (signupPending) return 'Confirmation requested. Check your inbox.';
    const { error } = await client.auth.signInWithOtp({ email: byId('join-email').value.trim(),
      options: { emailRedirectTo: callback, shouldCreateUser: true } });
    if (error) throw error;
    signupPending = true;
    return 'Confirmation requested. Open the link in this browser.';
  });
  form('recovery-form', async () => {
    const { error } = await client.auth.signInWithOtp({ email: byId('recovery-email').value.trim(),
      options: { emailRedirectTo: callback, shouldCreateUser: false } });
    if (error && error.status !== 400 && error.status !== 422) throw error;
    return 'If that email belongs to an Operator, a link will arrive shortly.';
  });
  form('sign-in', async () => {
    const identity = byId('identity').value.trim();
    const password = byId('login-password').value;
    try {
      if (identity.includes('@')) {
        const { error } = await client.auth.signInWithPassword({ email: identity, password });
        if (error) throw error;
      } else {
        if (!handlePattern.test(identity)) throw Error('Invalid handle');
        const response = await fetch(`${authConfig.url}/functions/v1/operator-sign-in`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', apikey: authConfig.publishableKey },
          body: JSON.stringify({ handle: identity, password }), signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) throw Error('Sign-in refused');
        const { access_token, refresh_token } = await response.json();
        const { error } = await client.auth.setSession({ access_token, refresh_token });
        if (error) throw error;
      }
    } catch { throw message('Sign-in failed. Check your details or request an account access link.'); }
    finally { byId('login-password').value = ''; }
    await refresh();
    return '';
  });
  form('onboarding-form', async () => {
    const handle = byId('new-handle').value.trim();
    const password = byId('new-password').value;
    const owner = user.id;
    checkHandle(handle);
    checkPassword(password);
    const { error: passwordError } = await client.auth.updateUser({ password });
    if (passwordError) throw message('Could not set that password. Try a different one or request a fresh account access link.');
    const { error } = await client.from('operator_profiles').upsert({ user_id: owner, handle });
    if (error) throw error;
    byId('new-password').value = '';
    await refresh();
    return 'Operator profile active.';
  });
  form('profile-form', async () => {
    const handle = byId('handle').value.trim();
    const owner = user.id;
    checkHandle(handle);
    const { error } = await client.from('operator_profiles').update({ handle, slogan: byId('slogan').value.trim() }).eq('user_id', owner);
    if (error) throw error;
    const file = byId('portrait-file').files[0];
    if (file) {
      const data = await encodePortrait(file);
      const { error: uploadError } = await client.storage.from(avatarBucket).upload(avatarPath(owner), data, { upsert: true, contentType: 'image/jpeg', cacheControl: '0' });
      if (uploadError) throw message('Your text was saved, but the image could not be uploaded.');
      const { error: flagError } = await client.from('operator_profiles').update({ has_avatar: true }).eq('user_id', owner);
      if (flagError) throw flagError;
      byId('portrait-file').value = '';
    }
    await refresh();
    return 'Profile saved.';
  });
  form('password-form', async () => {
    const input = byId('change-password');
    checkPassword(input.value);
    const { error } = await client.auth.updateUser({ password: input.value });
    if (error) throw message('Could not update that password. Try a different one or request a fresh account access link.');
    input.value = '';
    return 'Password updated.';
  });
  byId('remove-image').onclick = async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const owner = user.id;
      const { error } = await client.storage.from(avatarBucket).remove([avatarPath(owner)]);
      if (error) throw error;
      const { error: flagError } = await client.from('operator_profiles').update({ has_avatar: false }).eq('user_id', owner);
      if (flagError) throw flagError;
      await refresh();
      status.textContent = 'Profile image removed.';
    } catch { status.textContent = 'Could not remove the image. Try again.'; }
    finally { button.disabled = false; }
  };
  logout.onclick = async () => {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (!error) { await show(null); status.textContent = 'Signed out.'; }
    else status.textContent = 'Could not sign out. Try again.';
  };
  await refresh();
  status.textContent = new URLSearchParams(location.search).has('error') || new URLSearchParams(location.hash.slice(1)).has('error')
    ? 'That link could not be used. Request a new one and open it in this browser.' : '';
  client.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') void show(null);
    if (event === 'PASSWORD_RECOVERY') setTimeout(() => { byId('security').open = true; }, 0);
  });
}
run().catch(() => { status.textContent = 'Operator access could not be loaded. Try again shortly.'; });
