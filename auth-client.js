import { authConfig } from './auth-config.js';

let client;
export async function getClient() {
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(authConfig.url)
      || !authConfig.publishableKey.startsWith('sb_publishable_')) return null;
  if (!client) {
    client = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm')
      .then(({ createClient }) => createClient(authConfig.url, authConfig.publishableKey, {
        auth: { flowType: 'pkce', storageKey: 'nshw-reader-session-v1' }
      }));
  }
  return client;
}
