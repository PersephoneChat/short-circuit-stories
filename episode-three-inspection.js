const fullSheet = [[0,0],[1,0],[1,1],[0,1]];
const sideOf = ([x,y], [ax,ay], [bx,by]) => (bx-ax)*(y-ay)-(by-ay)*(x-ax);
const sheetArea = vertices => Math.abs(vertices.reduce((sum,[x,y],i) => {
  const [nx,ny]=vertices[(i+1)%vertices.length];
  return sum + x*ny-y*nx;
},0))/2;

function keepLargerPiece(sheet, from, to) {
  if (Math.hypot(to[0]-from[0], to[1]-from[1]) < .055) return sheet;
  // Clip the remaining paper on either side of the cut; discard the smaller side.
  const pieces = [1,-1].map(sign => sheet.flatMap((point,i) => {
    const next = sheet[(i+1)%sheet.length];
    const a = sideOf(point,from,to)*sign, b = sideOf(next,from,to)*sign;
    const points = a >= 0 ? [point] : [];
    if ((a < 0 && b > 0) || (a > 0 && b < 0)) {
      const t = a / (a - b);
      points.push(point.map((v,j)=>v + (next[j]-v)*t));
    }
    return points;
  }));
  const [first,second]=pieces.map(sheetArea);
  if (Math.min(first,second)<.0001) return sheet;
  return pieces[first>=second?0:1];
}

export function mountInspection(head, journal) {
  const section = document.createElement('section');
  section.className = 'uv-panel';
  section.setAttribute('aria-label', 'Miles Goldwing’s workshop journal');
  section.innerHTML = `
    <div class="uv-rail"><strong>GOLDWING WORKSHOP / INSPECTION TRAY</strong>
      <div class="uv-tools" role="group" aria-label="Inspection tools">
        <button type="button" data-tool="pen" aria-pressed="false" aria-label="Pen" title="Pen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 19 7-7-7-7-7 7-2 9zm-8 1 6-6m4-11 7 7"/></svg></button>
        <button type="button" data-tool="water" aria-pressed="false" aria-label="Water dropper" title="Water dropper"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c-3 5-6 8-6 12a6 6 0 0 0 12 0c0-4-3-7-6-12zM9 16c0 1 1 2 2 2"/></svg></button>
        <button type="button" data-tool="uv" aria-pressed="false" aria-label="UV lamp" title="UV lamp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 15 8-8 5 5-8 8H4zM13 6l2-2 5 5-2 2m1-9 2 2m-1 1 2 2"/></svg></button>
        <button type="button" data-tool="scissors" aria-pressed="false" aria-label="Scissors" title="Scissors"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8.2 8.2 11 11M8.2 15.8 19.2 4.8"/></svg></button>
        <button type="button" class="uv-reset" aria-label="Reset puzzle" title="Reset puzzle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 1 3 6.7M3 5v7h7"/></svg></button>
      </div>
    </div>
    <article class="uv-stage" tabindex="0" aria-label="Journal page. When the UV lamp is selected, arrow keys move the beam.">
      <h3>M. Goldwing / The Transmitter With No Radio</h3>
      <div class="uv-journal-entry"></div>
      <p class="uv-signature">M.G.</p>
      <div class="uv-hidden" aria-label="Ultraviolet markings">
        <span data-mark="word" style="left:20%;top:17%" aria-hidden="true">BLIND</span>
        <span data-mark="symbol" class="uv-mark" style="left:52%;top:48%" role="img" aria-label="Sky King emblem" aria-hidden="true"><svg viewBox="0 0 30 27" aria-hidden="true">
          <path d="M8.9 10.1q2.5 1 4.1 3l1.8-6.3q1 3 2.2 6.1l4.1-3.2q-1.1 4.8-1.9 9l-8 .4q-1.2-4.9-2.3-9zM10.8 22.2q3-.4 8.5-.5M3.6 10.8q2.1 1.1 4.5 4.5m-6.1-.8 6.4 3.7m18-8q-3 1.2-4.2 4.4m5.8.2-6 3.2M14.7 1.3l.5 3"/>
          <path class="sketch-pass" d="m8.3 9.8 4.4 3.9 2.1-7.5m1.8 6.8 5-3.8-2 9.7m-8.8.8 8.4-.4m-8.8 3.5 8 .1m-15-12.6 5.7 4.6m17.8-4.5-4.6 4.8"/>
          <path class="sketch-hatch" d="m11.7 17.6 1.1-1.6m.2 1.8 1.1-1.7m2.6 1.5 1.1-1.4m-14.3.1 1.2 1.9m1.1-1 .9 1.8m18.5-2.7-1 1.8m2.5-2.5-.9 1.8"/>
        </svg></span>
        <span data-mark="symbol" class="uv-mark" style="left:25%;top:77%" role="img" aria-label="Mammoth insignia" aria-hidden="true"><svg viewBox="0 0 30 27" aria-hidden="true">
          <path d="M2.9 4.5q8.7-.9 15.3-.6l8.9-.3q-2.9 5.4-6.3 10.4l-5.7 9.1q-3.2-4.5-6.5-10.1zM6.8 10.2q.6 5.1.2 14.1m16-14.5q-.1 8.6.5 14"/>
          <path class="sketch-pass" d="M2.4 3.8q13-.8 25.4-.7m-.4.5-5.1 8.7-7.1 11.6m-.5-.4-7-10.6-5-8.4m3.6 5.6.1 13.8m17.5-14.1.1 13.4"/>
          <path class="sketch-hatch" d="m5.3 5.3 1.1 1.5m.2-1.5 1.1 1.4m14.2-1.8 1 1.2m.1-1.4 1.1 1.1m-11.3 12.7 1.8.1m-1.1 1 1.5.1m-.5 1h1"/>
        </svg></span>
        <span data-mark="word" style="left:78%;top:89%" aria-hidden="true">FAITH</span>
      </div>
      <span class="uv-lamp-spot" aria-hidden="true"></span>
      <svg class="uv-ink" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line class="uv-cut-guide"/></svg>
    </article>
    <p class="uv-state" role="status">Select an inspection tool.</p>`;
  head.after(section);
  const stage = section.querySelector('.uv-stage');
  const entry = section.querySelector('.uv-journal-entry');
  for (const text of journal ?? []) {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    entry.append(paragraph);
  }
  const status = section.querySelector('.uv-state');
  const ink = section.querySelector('.uv-ink');
  const guide = section.querySelector('.uv-cut-guide');
  const tools = [...section.querySelectorAll('button[data-tool]')];
  const marks = [...section.querySelector('.uv-hidden').children];
  const found = new Set();
  const toolNames = { uv:'UV lamp', pen:'Pen', water:'Water dropper', scissors:'Scissors' };
  let active = '', pointer = null, stroke = null, cutStart = null, x = .52, y = .48, sheet = fullSheet;
  section.querySelector('.uv-reset').addEventListener('click', () => {
    active = '';
    pointer = null;
    stroke = cutStart = null;
    x = .52;
    y = .48;
    sheet = fullSheet;
    found.clear();
    delete stage.dataset.tool;
    stage.removeAttribute('data-cutting');
    stage.style.clipPath = '';
    for (const node of [...ink.querySelectorAll('polyline'), ...stage.querySelectorAll('.uv-wet')]) node.remove();
    for (const tool of tools) tool.setAttribute('aria-pressed','false');
    for (const mark of marks) mark.setAttribute('aria-hidden','true');
    status.textContent = 'Paper restored.';
  });

  function scan(nextX, nextY) {
    const rect = stage.getBoundingClientRect();
    x = nextX;
    y = nextY;
    stage.style.setProperty('--beam-x', x * 100 + '%');
    stage.style.setProperty('--beam-y', y * 100 + '%');
    const glimpses = [];
    for (const mark of marks) {
      const bounds = mark.getBoundingClientRect();
      const dx = Math.abs(bounds.left + bounds.width / 2 - (rect.left + x * rect.width));
      const dy = Math.abs(bounds.top + bounds.height / 2 - (rect.top + y * rect.height));
      const onPaper = [bounds.left,bounds.right].every(left => [bounds.top,bounds.bottom].every(top =>
        sheet.every((point,i)=>sideOf([(left-rect.left)/rect.width,(top-rect.top)/rect.height],point,sheet[(i+1)%sheet.length]) >= -.00001)));
      const radius = mark.dataset.mark === 'word'
        ? Math.hypot(dx + bounds.width / 2, dy + bounds.height / 2) : Math.hypot(dx,dy);
      const inBeam = onPaper && radius <= 46;
      mark.setAttribute('aria-hidden', String(!inBeam));
      if (!inBeam) continue;
      const isWord = mark.dataset.mark === 'word';
      if (isWord) found.add(mark);
      glimpses.push(isWord ? mark.textContent : mark.getAttribute('aria-label') ?? 'Fluorescent mark');
    }
    status.textContent = glimpses.join(' / ') || 'UV lamp on.';
  }

  function coords(event) {
    const rect = stage.getBoundingClientRect();
    const unit = n => Math.max(0, Math.min(1, n));
    return [unit((event.clientX - rect.left) / rect.width), unit((event.clientY - rect.top) / rect.height)];
  }

  function writeMark(px, py) {
    const point = `${(px * 100).toFixed(2)},${(py * 100).toFixed(2)}`;
    const points = stroke.getAttribute('points');
    if (points.length < 9000) stroke.setAttribute('points', points ? points + ' ' + point : point + ' ' + point);
  }

  function previewCut([x,y]) {
    for (const [attr,value] of Object.entries({x1:cutStart[0],y1:cutStart[1],x2:x,y2:y})) {
      guide.setAttribute(attr,value*100);
    }
    stage.setAttribute('data-cutting','');
  }

  for (const btn of tools) btn.addEventListener('click', () => {
    const selected = btn.dataset.tool;
    active = selected === active ? '' : selected;
    for (const item of tools) item.setAttribute('aria-pressed', String(item.dataset.tool === active));
    for (const mark of marks) mark.setAttribute('aria-hidden', 'true');
    if (active) stage.dataset.tool = active;
    else delete stage.dataset.tool;
    status.textContent = active ? toolNames[active] + ' selected.' : 'Select an inspection tool.';
    if (active === 'uv') {
      scan(x, y);
      stage.focus({ preventScroll: true });
    }
  });

  stage.addEventListener('pointerdown', event => {
    if (!active || pointer !== null || !event.isPrimary || event.button !== 0) return;
    const [px,py] = coords(event);
    if (active === 'water') {
      if (stage.querySelectorAll('.uv-wet').length >= 8) stage.querySelector('.uv-wet').remove();
      const spot = document.createElement('span');
      spot.className = 'uv-wet';
      spot.style.left = px * 100 + '%';
      spot.style.top = py * 100 + '%';
      spot.setAttribute('aria-hidden','true');
      stage.append(spot);
      return;
    }
    pointer = event.pointerId;
    stage.setPointerCapture(pointer);
    if (active === 'uv') scan(px,py);
    if (active === 'scissors') {
      cutStart = [px,py];
      previewCut(cutStart);
    }
    if (active === 'pen') {
      const strokes = ink.querySelectorAll('polyline');
      if (strokes.length >= 32) strokes[0].remove();
      stroke = document.createElementNS('http://www.w3.org/2000/svg','polyline');
      stroke.setAttribute('points','');
      ink.append(stroke);
      writeMark(px,py);
    }
  });
  stage.addEventListener('pointermove', event => {
    if (active === 'uv' && (pointer === event.pointerId || (pointer === null && event.pointerType === 'mouse'))) scan(...coords(event));
    if (active === 'pen' && stroke && pointer === event.pointerId) writeMark(...coords(event));
    if (active === 'scissors' && cutStart && pointer === event.pointerId) previewCut(coords(event));
  });
  function release(event) {
    if (event.pointerId !== pointer) return;
    pointer = null;
    stroke = null;
    cutStart = null;
    stage.removeAttribute('data-cutting');
  }
  stage.addEventListener('pointerup', event => {
    if (active === 'scissors' && cutStart && event.pointerId === pointer) {
      const remaining = keepLargerPiece(sheet,cutStart,coords(event));
      if (remaining !== sheet) {
        sheet = remaining;
        stage.style.clipPath = 'polygon(' + sheet.map(([x,y]) => x*100+'% '+y*100+'%').join(',') + ')';
        status.textContent = 'Paper cut. Reset to restore the full page.';
      }
    }
    release(event);
  });
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('lostpointercapture', release);
  stage.addEventListener('keydown', event => {
    const step = { ArrowUp:[0,-.045], ArrowDown:[0,.045], ArrowLeft:[-.045,0], ArrowRight:[.045,0] }[event.key];
    if (active !== 'uv' || !step) return;
    event.preventDefault();
    const unit = n => Math.max(0, Math.min(1, n));
    scan(unit(x + step[0]), unit(y + step[1]));
  });
  return () => found.size === 2;
}
