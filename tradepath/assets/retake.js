// Retake planner — dates and costs from the PSI bulletin and WAC 296-400A-045.
const FEES = { app: 202.10, part: 52, full: 84, cert: 242.70 };
const KEY = 'tp:wa:retake:v1';
const root = document.getElementById('retake-app');
const PARTS = ['Code & trade knowledge (100 questions)', 'Waste & vent sizing (25)', 'Water pipe sizing (25)'];
const money = (n) => '$' + n.toFixed(2);

let s = { mode: 'failed', failed: '', parts: [false, true, false], approved: '', passed: '' };
try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* ignore */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } };

const d = (str) => (str ? new Date(str + 'T12:00:00') : null);
const add = (date, days) => { const x = new Date(date); x.setDate(x.getDate() + days); return x; };
const addYear = (date) => { const x = new Date(date); x.setFullYear(x.getFullYear() + 1); return x; };
const long = (x) => x.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const daysFromNow = (x) => Math.ceil((x - new Date()) / 86400000);
const rel = (x) => { const n = daysFromNow(x); return n > 1 ? `in ${n} days` : n === 1 ? 'tomorrow' : n === 0 ? 'today' : `${-n} days ago`; };

function ics(title, date, desc) {
  const ymd = (x) => x.toISOString().slice(0, 10).replace(/-/g, '');
  const next = add(date, 1);
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TradePath//EN', 'BEGIN:VEVENT',
    `UID:${Date.now()}@tradepath`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${ymd(date)}`, `DTEND;VALUE=DATE:${ymd(next)}`, `SUMMARY:${title}`, `DESCRIPTION:${desc}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
}

function render() {
  const failedCount = s.parts.filter(Boolean).length;
  let out = '';
  if (s.mode === 'failed' && s.failed) {
    const f = d(s.failed);
    const earliest = add(f, 14);
    const waived = failedCount && failedCount < 3 ? FEES.app + Math.min(FEES.full, FEES.part * failedCount) : null;
    const full = FEES.app + FEES.full;
    out = `
      <div class="result">
        <div class="big-date"><span>Earliest you can retest</span><strong>${long(earliest)}</strong><em>${rel(earliest)} · 14 days after your test</em></div>
        <p class="btn-row"><a class="btn ghost" download="earliest-retest.ics" href="${ics('Earliest plumbing exam retest date', earliest, 'You can retake the WA plumbing exam from today. Book with PSI: 855-746-8173')}">Add to calendar</a></p>
        ${s.approved ? (() => { const exp = addYear(d(s.approved)); return `<div class="big-date small"><span>Your L&amp;I approval runs out</span><strong>${long(exp)}</strong><em>${rel(exp)} · test before this or reapply</em></div>`; })() : '<p class="sub">Add your L&amp;I approval date to see when it runs out.</p>'}
        <h3>What the retake costs</h3>
        <table class="cmp"><tbody>
          ${waived !== null ? `<tr><th scope="row">If L&amp;I waives the part${3 - failedCount > 1 ? 's' : ''} you passed<span class="payee">$202.10 L&amp;I + ${failedCount} × $52 PSI</span></th><td>${money(waived)}</td></tr>` : ''}
          <tr><th scope="row">If you retake all 3 parts<span class="payee">$202.10 L&amp;I + $84 PSI</span></th><td>${money(full)}</td></tr>
        </tbody></table>
        ${failedCount && failedCount < 3 ? '<p class="fine">L&amp;I decides whether parts are waived. Ask them when you call — it can save you time on test day.</p>' : ''}
        <h3>Your next steps</h3>
        <ol class="mini-steps">
          <li>Call L&amp;I at <a href="tel:+13609025207">360-902-5207</a>. Ask: are my hours, classes and trainee card good? Will you waive the parts I passed?</li>
          <li>Make sure your trainee card is active. If not, renew it.</li>
          <li>Send a new exam application (F627-008-000) with $202.10. Answer "No" to "first application".</li>
          <li>When approved, book with PSI at <a href="https://test-takers.psiexams.com/waplumb" target="_blank" rel="noopener">test-takers.psiexams.com/waplumb</a> or <a href="tel:+18557468173">855-746-8173</a> — on or after ${earliest.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.</li>
          <li>Study the part${failedCount > 1 ? 's' : ''} you missed: ${s.parts.map((p, i) => (p ? PARTS[i].split(' (')[0] : null)).filter(Boolean).join(', ') || '—'}. <a href="../../study/">Study guide</a>${s.parts[1] || s.parts[2] ? ' · <a href="../../study/sizing-practice/">Sizing practice</a>' : ''}</li>
        </ol>
      </div>`;
  } else if (s.mode === 'passed' && s.passed) {
    const due = add(d(s.passed), 90);
    out = `<div class="result">
      <div class="big-date"><span>Pay for your card by</span><strong>${long(due)}</strong><em>${rel(due)} · 90 days after passing</em></div>
      <p>Pay the ${money(FEES.cert)} certificate fee when L&amp;I's invoice comes. Miss this and you have to take the test again.</p>
      <p class="btn-row"><a class="btn ghost" download="pay-for-plumbing-card.ics" href="${ics('Deadline: pay for plumbing certificate', add(due, -14), 'Pay the $242.70 L&I certificate fee. Final deadline is 90 days after passing.')}">Add a reminder (2 weeks before)</a></p>
    </div>`;
  }

  root.innerHTML = `
    <div class="seg" role="radiogroup" aria-label="What happened">
      <label><input type="radio" name="mode" value="failed" ${s.mode === 'failed' ? 'checked' : ''}><span>I failed part of it</span></label>
      <label><input type="radio" name="mode" value="passed" ${s.mode === 'passed' ? 'checked' : ''}><span>I passed</span></label>
    </div>
    <form class="tform" onsubmit="return false">
      ${s.mode === 'failed' ? `
        <label>Date of the test you failed <input type="date" name="failed" value="${s.failed}"></label>
        <label>L&amp;I approval date <small>(optional — on your approval letter)</small><input type="date" name="approved" value="${s.approved}"></label>
        <fieldset class="wide"><legend>Which part(s) did you fail?</legend>
          ${PARTS.map((p, i) => `<label class="check"><input type="checkbox" name="part" data-i="${i}" ${s.parts[i] ? 'checked' : ''}> ${p}</label>`).join('')}
        </fieldset>` : `
        <label>Date you passed <input type="date" name="passed" value="${s.passed}"></label>`}
    </form>
    <div aria-live="polite">${out}</div>`;

  root.querySelectorAll('input[name=mode]').forEach((r) => r.addEventListener('change', () => { s.mode = r.value; save(); render(); }));
  root.querySelectorAll('input[type=date]').forEach((i) => i.addEventListener('change', () => { s[i.name] = i.value; save(); render(); root.querySelector(`input[name=${i.name}]`)?.focus(); }));
  root.querySelectorAll('input[name=part]').forEach((c) => c.addEventListener('change', () => { s.parts[+c.dataset.i] = c.checked; save(); render(); root.querySelector(`input[name=part][data-i="${c.dataset.i}"]`)?.focus(); }));
}

render();
