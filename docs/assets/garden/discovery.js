// Use an explicit source on the incoming URL only. There is no browser
// storage, referrer inference, analytics request or unique visitor ID.
(() => {
  const sources = new URLSearchParams(location.search).getAll('utm_source');
  if (sources.length !== 1) return;
  const source = sources[0].toLowerCase();
  const campaign = new Map([
    ['chatgpt.com', 'cb_chatgpt_site'],
    ['perplexity.ai', 'cb_perplexity_site'],
    ['copilot.microsoft.com', 'cb_copilot_site'],
    ['gemini.google.com', 'cb_gemini_site'],
    ['claude.ai', 'cb_claude_site']
  ]).get(source);
  if (!campaign) return;

  // Only accept a preselected product page from the site's own rendered link.
  // Never read a product-page ID or campaign code from the incoming URL.
  const productPages = new Set([
    '66b39c65-8d76-4560-be5d-0629ce15292a',
    'cf3ce1a3-f110-434c-9e80-c7d4128203a0',
    '30e89c12-0dad-45a2-8c22-e0f06b23089c'
  ]);
  for (const a of document.querySelectorAll('a[href]')) {
    const raw = a.getAttribute('href');
    if (!raw || raw.startsWith('#') || a.closest?.('sup, .references')) continue;
    const url = new URL(a.href);
    if (url.username || url.password) continue;
    if (url.origin === 'https://apps.apple.com' &&
        /^\/(?:[a-z]{2}\/)?app\/(?:[a-z0-9-]+\/)?id6760353511\/?$/.test(url.pathname)) {
      const id = url.searchParams.get('ppid');
      if (url.hash || (url.search && (!productPages.has(id) || url.search !== '?ppid=' + id))) continue;
      // Keep campaign links independent of language, article and health topic.
      const target = id ? url : new URL('https://apps.apple.com/app/apple-store/id6760353511');
      target.searchParams.set('pt', '128493481');
      target.searchParams.set('ct', campaign);
      target.searchParams.set('mt', '8');
      a.href = target.href;
      a.referrerPolicy = 'no-referrer';
    } else if (!url.search && url.origin === location.origin &&
               /^\/(?:(?:de|fr|it|ja|ko|nl)\/)?(?:blog(?:\/[a-z0-9-]+)?|support|tools)?$/.test(url.pathname)) {
      url.searchParams.set('utm_source', source);
      a.href = url.href;
    }
  }
})();
