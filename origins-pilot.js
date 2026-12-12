import { getReaderSession } from './account-progress.js';

const pilotOrigin = 'https://puzzles.hollowweapons.com';
const active = /^episode-0[123]$/;
export const pilotPath = episode => `episode-${String(episode).padStart(2, '0')}.html`;
const getHeaders = async () => {
  const session = await getReaderSession();
  return session ? { Authorization: `Bearer ${session.access_token}` } : null;
};

export async function getPilotProgress(session) {
  if (!session) return null;
  const response = await fetch(new URL('/pilot-progress', pilotOrigin), {
    headers: { Authorization: `Bearer ${session.access_token}` }, signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) return null;
  return response.json();
}

export async function loadPilot(episode) {
  if (!active.test(episode ?? '')) return null;
  const url = new URL('/pilot', pilotOrigin);
  url.searchParams.set('episode', episode);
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
