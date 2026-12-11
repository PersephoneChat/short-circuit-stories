export const handlePattern = /^[a-zA-Z0-9_]{3,24}$/;
export const avatarBucket = 'operator-portraits';
export const avatarPath = id => `${id}/portrait.jpg`;
export async function readProfile(client, owner) {
  const { data, error } = await client.from('operator_profiles').select('handle,slogan,has_avatar').eq('user_id', owner).maybeSingle();
  if (error) throw error;
  return data;
}
export async function portraitURL(client, owner) {
  const { data, error } = await client.storage.from(avatarBucket).createSignedUrl(avatarPath(owner), 600);
  return error ? '' : data.signedUrl;
}
export function operatorSince(timestamp, now = new Date()) {
  const start = new Date(timestamp);
  if (!Number.isFinite(start.getTime())) return '';
  const days = Math.max(0, Math.floor((now - start) / 86400000));
  const age = days === 0 ? 'joined today' : `${days} ${days === 1 ? 'day' : 'days'}`;
  return `Operator since ${start.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })} (${age})`;
}
