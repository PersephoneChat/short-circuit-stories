import { getReaderSession } from './account-progress.js';

const pilotOrigin = 'https://puzzles.hollowweapons.com';
const active = /^episode-0[123]$/;
export async function loadPilot() {
  const episode = /\/(episode-\d+)\.html$/.exec(location.pathname)?.[1];
  if (!pilotOrigin || !episode || !active.test(episode)) return null;
  const url = new URL('/pilot', pilotOrigin);
  url.searchParams.set('episode', episode);
  const getHeaders = async () => {
    const session = await getReaderSession();
    return session ? { Authorization: `Bearer ${session.access_token}` } : null;
  };
  const headers = await getHeaders();
  if (!headers) return null;
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  if (!response.ok) return null;
  const brief = await response.json();
  return {
    ...brief,
    compass: episode === 'episode-02',
    check: async ({ answer }) => {
      const headers = await getHeaders();
      if (!headers) return new Response(null, { status: 401 });
      return fetch(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer }), signal: AbortSignal.timeout(8000) });
    }
  };
}
