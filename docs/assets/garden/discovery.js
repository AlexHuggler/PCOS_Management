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

  for (const a of document.querySelectorAll('a[href]')) {
    const raw = a.getAttribute('href');
    if (!raw || raw.startsWith('#')) continue;
    const url = new URL(a.href);
    if (url.search || url.username || url.password) continue;
    if (url.origin === 'https://apps.apple.com' &&
        /^\/(?:[a-z]{2}\/)?app\/(?:[a-z0-9-]+\/)?id6760353511\/?$/.test(url.pathname)) {
      // Keep campaign links independent of language, article and health topic.
      a.href = 'https://apps.apple.com/app/apple-store/id6760353511?pt=128493481&ct=' + campaign + '&mt=8';
      a.referrerPolicy = 'no-referrer';
    } else if (url.origin === location.origin &&
               /^\/(?:(?:de|fr|it|ja|ko|nl)\/)?(?:blog(?:\/[a-z0-9-]+)?|support)?$/.test(url.pathname)) {
      url.searchParams.set('utm_source', source);
      a.href = url.href;
    }
  }
})();
