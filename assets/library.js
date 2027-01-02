/* The page library/: sends an educator's offer of a case by email. It takes no files. */
{
  const KEY = '334763ef-ef65-44d1-a812-060a151d2267'; // the same Web3Forms address as the comment form in site.js
  const $ = s => document.querySelector(s), f = $('#f'), out = $('#o-out'), btn = $('#o-go');
  // a full date, a long number or an email address in the teaching point may belong to a patient
  const RISKY = /\b\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}\b|\b\d{6,}\b|\b(?:MRN|DOB)\b|\S+@\S+\.\S+|\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}(?:st|nd|rd|th)?\b/i;
  const stop = (text, at) => { out.textContent = text; at.focus(); };
  f.addEventListener('submit', async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f));
    if (d.botcheck) return;
    const gap = [...f.querySelectorAll('[required]')].find(x => !x.value.trim());
    if (gap) return stop(`Fill in “${gap.labels[0].textContent}” first.`, gap);
    if (!$('#o-mail').checkValidity()) return stop('That email address looks incomplete.', $('#o-mail'));
    if (RISKY.test(d.message)) return stop('The teaching point seems to hold a date, a long number or an email address. Take it out, so that nothing points to a patient.', $('#o-point'));
    const has = [...f.querySelectorAll('#o-has :checked')].map(x => x.value);
    if (!has.length) return stop('Say what you have for this case.', $('#o-has input'));
    const open = $('#o-must input:not(:checked)');
    if (open) return stop('Tick the three boxes under “Before you send” first.', open);
    btn.disabled = true; out.textContent = 'Sending…';
    try {
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({
        access_key: KEY, subject: `Neurountangled: a case offer (${d.topic})`, from_name: 'Neurountangled', name: d.name, email: d.email, role_and_institution: d.place,
        topic: d.topic, best_for: d.level, teaching_point: d.message, has: has.join('; '), confirmed: 'Right to share, institution’s rules, no patient identifiers' }) });
      const j = await r.json(); if (!r.ok || !j.success) throw 0;
      f.reset(); out.textContent = 'Sent. Thank you for offering a case. Shervin will reply by email.';
    } catch { out.textContent = 'It didn’t send. What you wrote is still here, so please check your connection and try again.'; }
    btn.disabled = false;
  });
}
