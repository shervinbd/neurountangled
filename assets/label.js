// Says what kind of image a viewer shows. Put data-img="real", "added", "sim" or "quiz" on the
// viewer (or the picture) and this script keeps a short label just above it.
// "quiz" is for questions: it is the same for every case, so it gives nothing away before the answer.
(() => {
  const TEXT = {
    real: 'Real scan', added: 'Real scan, lesion added', sim: 'Simulated',
    quiz: 'Real scan or lesion added: shown after you answer',
  };
  const labels = new Map();
  const css = document.createElement('style');
  css.textContent = 'scan-kind{display:block;box-sizing:border-box;width:fit-content;max-width:100%;margin:0 0 6px;padding:3px 11px;border:1px solid #fff1dc59;border-radius:99px;background:#3c1a40;color:#fff1dc;font-size:14px;font-weight:600;line-height:1.35;letter-spacing:0;text-align:left;text-transform:none;justify-self:start;align-self:start}scan-kind[hidden]{display:none}';
  document.head.append(css);
  function update(el) {
    const text = el.dataset.imgText || TEXT[el.dataset.img];
    let tag = labels.get(el);
    if (!text) { tag?.remove(); labels.delete(el); return; }
    if (!tag) labels.set(el, tag = document.createElement('scan-kind'));
    if (tag.textContent !== text) tag.textContent = text;
    if (tag.hidden !== el.hidden) tag.hidden = el.hidden;
    if (el.previousSibling !== tag) el.before(tag);
  }
  function scan() {
    for (const [el, tag] of labels) if (!el.isConnected) { tag.remove(); labels.delete(el); }
    document.querySelectorAll('[data-img]').forEach(update);
  }
  scan();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-img', 'data-img-text', 'hidden'] });
})();
