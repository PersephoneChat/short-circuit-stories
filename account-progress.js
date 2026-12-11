import { getClient } from './auth-client.js';
import { authConfig } from './auth-config.js';

export function progressFromRows(rows, count) {
  const valid = rows.filter(({ episode }) => Number.isInteger(episode) && episode >= 1 && episode <= count);
  const completed = [...new Set(valid.filter(row => row.is_complete).map(row => row.episode))];
  const unfinished = valid.filter(row => !row.is_complete).sort((a, b) =>
    Date.parse(b.last_activity) - Date.parse(a.last_activity) || b.episode - a.episode);
  return { completed, active: unfinished[0]?.episode ?? null };
}

export async function getReaderSession() {
  const client = await getClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function readAccountProgress(season, owner) {
  const client = await getClient();
  const session = await getReaderSession();
  if (!session || (owner && session.user.id !== owner)) return null;
  const { data: rows, error: queryError } = await client.from('reader_episode_progress')
    .select('episode,is_complete,last_activity').eq('season_id', season.id).eq('user_id', session.user.id);
  if (queryError) throw queryError;
  return progressFromRows(rows, season.count);
}

export async function recordAccountProgress(season, episode, event, owner) {
  if (!Number.isInteger(episode) || episode < 1 || episode > season.count) return;
  const session = await getReaderSession();
  if (!session || session.user.id !== owner) return;
  const result = await fetch(authConfig.url + '/rest/v1/rpc/record_reader_progress', {
    method: 'POST',
    credentials: 'omit',
    headers: {
      apikey: authConfig.publishableKey,
      Authorization: 'Bearer ' + session.access_token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ p_season: season.id, p_episode: episode, p_complete: event === 'complete' })
  });
  if (!result.ok) throw new Error('Progress could not be synchronized.');
  return true;
}
