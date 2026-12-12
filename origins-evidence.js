import { readPilotArchive } from './origins-pilot.js?v=origins-locks-2';

export function evidenceViewer(id, title, { onOpen } = {}) {
  const viewer = document.createElement('details');
  viewer.className = 'origins-evidence';
  const label = document.createElement('summary');
  label.textContent = title;
  const body = document.createElement('p');
  body.className = 'document-body';
  body.style.whiteSpace = 'pre-wrap';
  viewer.append(label, body);
  let request = 0;
  viewer.addEventListener('toggle', async () => {
    const turn = ++request;
    if (!viewer.open) { body.textContent = ''; return; }
    onOpen?.();
    body.textContent = 'Retrieving record…';
    try {
      const record = await readPilotArchive(id);
      if (turn === request && viewer.isConnected) body.textContent = record?.body ?? 'This record has not been released to your account.';
    } catch {
      if (turn === request) body.textContent = 'Could not load the record. Close and reopen it to retry.';
    }
  });
  return viewer;
}
