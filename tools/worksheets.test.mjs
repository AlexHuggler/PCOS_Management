import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const read = name => readFileSync(new URL('../docs/' + name, import.meta.url), 'utf8');
const manifest = JSON.parse(read('content/blog-manifest.json'));
const site = 'https://cyclebalance.app';
const cycles = '66b39c65-8d76-4560-be5d-0629ce15292a';
const first = 'cf3ce1a3-f110-434c-9e80-c7d4128203a0';
const metabolic = '30e89c12-0dad-45a2-8c22-e0f06b23089c';
const localized = ['en', 'fr', 'ja', 'ko'];
const sheets = ['visit', 'symptoms', 'journal'];
const destinations = new Map([
  ['understanding-irregular-cycles-pcos', [cycles, 'visit']],
  ['missed-periods-with-pcos', [cycles, 'visit']],
  ['pcos-tracker-iphone', [cycles, 'journal']],
  ['how-to-track-pcos-symptoms', [first, 'symptoms']],
  ['lifestyle-for-pcos-sleep-stress-exercise', [first, 'journal']],
  ['pcos-and-insulin-resistance', [metabolic, 'visit']],
  ['privacy-first-health-tracking', [null, 'journal']]
]);

function checkCTA(html, lang, ppid) {
  const matches = [...html.matchAll(/<a [^>]*class="cta-btn"[^>]*>/g)];
  assert.equal(matches.length, 1);
  const tag = matches[0][0];
  const url = new URL(tag.match(/href="([^"]+)"/)[1]);
  const country = { en: 'us', ja: 'jp', ko: 'kr' }[lang] || lang;
  assert.equal(url.origin, 'https://apps.apple.com');
  assert.ok(url.pathname.startsWith('/' + country + '/app/'));
  assert.ok(url.pathname.endsWith('/id6760353511'));
  assert.equal(url.search, ppid && localized.includes(lang) ? '?ppid=' + ppid : '');
  assert.ok(tag.includes('referrerpolicy="no-referrer"'));
}

test('guides pair the question with a translated sheet and only send matching store buttons to custom pages', () => {
  for (const lang of manifest.supportedLocales) {
    const dir = lang === 'en' ? '' : lang + '/';
    for (const article of manifest.articles) {
      const html = read(dir + 'blog/' + article.slug + '.html');
      const [page, sheet] = destinations.get(article.slug)
        || (article.section === 'nutrition' ? [metabolic, 'journal'] : [null, 'visit']);
      checkCTA(html, lang, page);
      assert.ok(html.includes('href="/' + dir + 'tools#' + sheet + '"'));
      assert.ok(html.includes('href="/worksheets/' + lang + '/' + sheet + '.pdf" download='));
      assert.equal((html.match(/ppid=/g) || []).length, localized.includes(lang) && page ? 1 : 0);
      if (page === metabolic) assert.match(html, /class="article-cta">[^]*?Premium[^]*?class="cta-btn"/);
    }
  }
});

test('all tools are discoverable and usable without scripts or an account', () => {
  const map = read('sitemap.xml');
  const routes = manifest.supportedLocales.map(lang => (lang === 'en' ? '' : lang + '/') + 'tools');
  for (const [i, lang] of manifest.supportedLocales.entries()) {
    const dir = lang === 'en' ? '' : lang + '/';
    const html = read(routes[i] + '.html');
    for (const source of ['index.html', 'blog.html']) {
      assert.ok(read(dir + source).includes('href="/' + routes[i] + '"'));
    }
    assert.ok(map.includes('<loc>' + site + '/' + routes[i] + '</loc>'));
    assert.ok(html.includes('rel="canonical" href="' + site + '/' + routes[i] + '"'));
    routes.forEach((route, j) => assert.ok(html.includes('hreflang="' + manifest.supportedLocales[j] + '" href="' + site + '/' + route + '"')));
    assert.doesNotMatch(html, /<form|<textarea|<input|undefined|\[object Object\]|<script src="https?:/);
    assert.equal((html.match(/<pre>[^<]*____/g) || []).length, 3);
    assert.equal((html.match(/<details>/g) || []).length, 3);
    checkCTA(html, lang, first);
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
    assert.equal(schema.hasPart.length, 3);
    for (const key of sheets) {
      const file = 'worksheets/' + lang + '/' + key + '.pdf';
      assert.ok(html.includes('id="' + key + '"'));
      assert.ok(html.includes('href="/' + file + '" download='));
      assert.ok(schema.hasPart.some(doc => doc.isAccessibleForFree && doc.url === site + '/' + file));
      assert.ok(read(file).startsWith('%PDF-'));
    }
  }
});

test('source attribution preserves the selected listing, ignores page overrides and leaves downloads and sources alone', () => {
  const code = read('assets/garden/discovery.js');
  const apple = 'https://apps.apple.com/fr/app/cyclebalance/id6760353511';
  for (const id of [cycles, first, metabolic]) {
    const url = apple + '?ppid=' + id;
    const other = [site + '/worksheets/fr/visit.pdf', apple + '?ppid=unknown',
      url + '&ct=keep', url + '&ppid=' + first, url + '#other',
      apple.replace('apple.com', 'apple.com.example') + '?ppid=' + id,
      site + '/tools?other=keep', site + '/tools-other', apple];
    const links = [url, site + '/fr/tools#visit', ...other];
    const anchors = links.map((href, i) => ({href, getAttribute: () => href, closest: () => i === links.length - 1}));
    runInNewContext(code, {
      document: {querySelectorAll: () => anchors}, URL, URLSearchParams,
      location: {origin: site, search: '?utm_source=chatgpt.com&extra=discard&ppid=override&ct=discard&text=private'}
    });
    assert.equal(anchors[0].href, url + '&pt=128493481&ct=cb_chatgpt_site&mt=8');
    assert.equal(anchors[0].referrerPolicy, 'no-referrer');
    assert.equal(anchors[1].href, site + '/fr/tools?utm_source=chatgpt.com#visit');
    assert.deepEqual(anchors.slice(2).map(a => a.href), other);
  }
});

test('the free-tier FAQ separates the reusable visit sheet from personal PDF exports in each language', () => {
  const copy = JSON.parse(readFileSync(new URL('worksheets.json', import.meta.url), 'utf8'));
  const firstExport = { en: 'first', de: 'ersten', fr: 'premier', it: 'primo', ja: '初めて', ko: '처음', nl: 'eerste' };
  const free = { en: 'free', de: 'kostenlos', fr: 'gratuit', it: 'gratis', ja: '無料', ko: '무료', nl: 'gratis' };
  for (const lang of manifest.supportedLocales) {
    const dir = lang === 'en' ? '' : lang + '/';
    const home = read(dir + 'index.html');
    const tools = read(dir + 'tools.html');
    const target = 'href="/' + dir + 'tools#visit"';
    const answers = [...home.matchAll(/<details>([^]*?)<\/details>/g)]
      .map(m => m[1]).filter(answer => answer.includes(target));
    assert.equal(answers.length, 1, lang);
    const report = copy[lang].report;
    assert.ok(answers[0].split('</p>')[0].includes(free[lang]), lang);
    for (const word of [firstExport[lang], free[lang], 'pdf', 'premium']) {
      assert.ok(report.toLowerCase().includes(word), lang + ' ' + word);
    }
    assert.ok(answers[0].includes('<p>' + report + '</p>'), lang);
    assert.ok(tools.includes('<p>' + report + '</p>'), lang);
    assert.ok(tools.includes('id="visit"'), lang);
  }
});
