/* The form on the page contributors/ for people in other areas of neurology. It goes to the author by email. */
{
  const KEY = '334763ef-ef65-44d1-a812-060a151d2267'; // the same Web3Forms address as the comment form in site.js
  const f = document.querySelector('#c'), out = document.querySelector('#c-out'), btn = document.querySelector('#c-go'), mail = document.querySelector('#c-mail');
  const stop = (text, at) => { out.textContent = text; at.focus(); };
  f.addEventListener('submit', async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f));
    if (d.botcheck) return;
    const gap = [...f.querySelectorAll('[required]')].find(x => !x.value.trim());
    if (gap) return stop(`Fill in “${gap.labels[0].textContent}” first.`, gap);
    if (!mail.checkValidity()) return stop('That email address looks incomplete.', mail);
    btn.disabled = true; out.textContent = 'Sending…';
    try {
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({
        access_key: KEY, subject: `Neurountangled: an idea to work together (${d.field.trim()})`, from_name: 'Neurountangled', name: d.name, email: d.email, role_and_institution: d.place, subspecialty: d.field, idea: d.message }) });
      const j = await r.json(); if (!r.ok || !j.success) throw 0;
      f.reset(); out.textContent = 'Sent. Thank you. Shervin will reply by email.';
    } catch { out.textContent = 'It didn’t send. What you wrote is still here, so please check your connection and try again.'; }
    btn.disabled = false;
  });
}
