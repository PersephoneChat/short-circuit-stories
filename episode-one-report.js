const glyphs = {
  A: [14,17,17,31,17,17,17], C: [14,17,16,16,16,17,14],
  E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16],
  I: [31,4,4,4,4,4,31], L: [16,16,16,16,16,16,31],
  R: [30,17,17,30,20,18,17], S: [15,16,16,14,1,1,30]
};
const stencil = [83,69,76,70,32,83,65,67,82,73,70,73,67,69];

function disposition(fragment) {
  const path = stencil.flatMap((code, i) => (glyphs[String.fromCharCode(code)] ?? [])
    .flatMap((bits, y) => Array.from({ length: 5 }, (_, x) => (bits & (16 >> x))
      ? `M${i * 6 + x} ${y}h1v1h-1z` : ''))).join('');
  return `<span class="report-stencil ${fragment}" aria-hidden="true"><svg viewBox="0 0 83 7" preserveAspectRatio="none" focusable="false"><path d="${path}"/></svg></span>`;
}

export function mountIncidentReport(head) {
  const report = document.createElement('section');
  report.className = 'incident-report';
  report.setAttribute('aria-label', 'Torn Mammoth after-action report');
  report.innerHTML = `
    <div class="report-sheet report-upper">
      <div class="report-banner">
        <svg viewBox="0 0 44 40" aria-hidden="true" focusable="false"><path d="M3 4h38L22 36zM10 16v20m24-20v20M10 17l12 13 12-13"/></svg>
        <div><b>MAMMOTH CORPORATION</b><span>CONTAINMENT COMMAND &middot; INTERNAL ONLY</span></div>
        <span class="report-stamp">RESTRICTED</span>
      </div>
      <p class="report-title">AFTER-ACTION ABSTRACT <span>GD-01 / REV 01</span></p>
      <dl class="report-fields">
        <div><dt>FIELD COMMAND</dt><dd>CDR. UREK</dd></div>
        <div><dt>SUBJECT</dt><dd>DR. MILES GOLDWING / AEGIS</dd></div>
        <div><dt>EVENT</dt><dd>GATES OF DISORDER</dd></div>
        <div><dt>DISCHARGE</dt><dd>18.1 GJ / PRESSURE WAVE</dd></div>
      </dl>
      <p class="report-classification">ASSET DENIAL / DISPOSITION</p>
      <span class="report-register" aria-hidden="true"></span>
      ${disposition('upper')}
    </div>
    <div class="report-sheet report-lower" role="button" tabindex="0"
      aria-label="Move lower report fragment. Use arrow keys to align the registration marks.">
      ${disposition('lower')}
      <span class="report-register" aria-hidden="true"></span>
      <p><b>RECOVERY:</b> Subject opened Genesis faceplate before entry. Aperture collapsed; chamber floor resealed. No surviving biological signal detected. No remains recovered.</p>
      <p><b>COMMAND DISPOSITION:</b> Urek reported Goldwing dead. Genesis, archive, and Sky King access not secured.</p>
      <div class="report-footer"><span>ATTACHMENT: CHAMBER TELEMETRY</span><span aria-hidden="true" class="report-bars"></span></div>
    </div>
    <span class="report-accessible" role="status"></span>`;
  head.after(report);

  const strip = report.querySelector('.report-lower');
  const status = report.querySelector('[role=status]');
  let x = 0, y = 64, drag = null, joined = false;
  function place(left, top) {
    const width = report.clientWidth;
    x = Math.min(width * .15, Math.max(-width * .045, left));
    y = Math.min(66, Math.max(-8, top));
    strip.style.setProperty('--piece-x', x + 'px');
    strip.style.setProperty('--piece-y', y + 'px');
  }
  function snap() {
    if (joined || Math.abs(x) > 12 || Math.abs(y) > 12) return;
    place(0, 0);
    joined = true;
    report.classList.add('report-joined');
    strip.setAttribute('aria-disabled', 'true');
    strip.setAttribute('aria-label', 'Restored lower fragment');
    status.textContent = 'Report restored. Disposition: ' + String.fromCharCode(...stencil);
    if (typeof navigator.vibrate === 'function') navigator.vibrate(16);
  }
  place(Math.min(54, report.clientWidth * .14), y);
  strip.addEventListener('pointerdown', event => {
    if (joined || drag || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, left: event.clientX - x, top: event.clientY - y };
    strip.setPointerCapture(event.pointerId);
  });
  strip.addEventListener('pointermove', event => {
    if (drag?.id === event.pointerId) place(event.clientX - drag.left, event.clientY - drag.top);
  });
  strip.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    snap();
  });
  function release(event) { if (drag?.id === event.pointerId) drag = null; }
  strip.addEventListener('pointercancel', release);
  strip.addEventListener('lostpointercapture', release);
  strip.addEventListener('keydown', event => {
    const offset = { ArrowUp: [0,-10], ArrowDown: [0,10], ArrowLeft: [-10,0], ArrowRight: [10,0] }[event.key];
    if (joined || !offset) return;
    event.preventDefault();
    place(x + offset[0], y + offset[1]);
    snap();
  });
  return () => joined;
}
