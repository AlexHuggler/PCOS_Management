import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
const read = name => readFileSync(new URL('../docs/'+name, import.meta.url), 'utf8');
const code = read('assets/garden/discovery.js');
const site = 'https://cyclebalance.app';
const store = 'https://apps.apple.com';
const links = [store+'/app/id6760353511',store+'/kr/app/cyclebalance/id6760353511',site+'/',site+'/fr/blog',site+'/ja/blog/pcos-tracker-iphone',site+'/support',site+'/v?1234',site+'/privacy',site+'/contact',site+'/tt/',site+'/de/?utm_source=yt',store+'/app/id100',store+'.example.com/app/id6760353511',store+'/app/id6760353511?ct=original','https://outside.example/blog',site+'/blog#notes'];
function run(search) {
  const anchors = links.map((href,i)=>({href,getAttribute:()=>i===links.length-1?'#notes':href}));
  runInNewContext(code,{location:{search,origin:site},URL,URLSearchParams,document:{querySelectorAll:()=>anchors}});
  return anchors;
}
test('only explicitly tagged visitors get one fixed website campaign per source',()=>{
  for (let [source,id] of [['chatgpt.com','chatgpt'],['perplexity.ai','perplexity'],['copilot.microsoft.com','copilot'],['gemini.google.com','gemini'],['claude.ai','claude']]) {
    const a = run('?utm_source='+source.toUpperCase()+'&id=test&text=private&ct=other');
    for(const b of a.slice(0,2)){
      assert.equal(b.href, store+'/app/apple-store/id6760353511?pt=128493481&ct=cb_'+id+'_site&mt=8');
      assert.equal(b.referrerPolicy,'no-referrer');
    }
    assert.deepEqual(a.slice(2).map(x=>x.href),links.slice(2).map((x,i)=>i<4?x+'?utm_source='+source:x));
  }
});
test('organic, social, fake, and duplicate source links stay untouched',()=>{
  for (let query of ['', 'chatgpt','chatgpt.com.example','ig','youtube','constructor','chatgpt.com&utm_source=ig','chatgpt.com%26ct%3Dother']) {
    assert.deepEqual(run('?utm_source='+query).map(x=>x.href),links);
  }
});

const manifest = JSON.parse(read('content/blog-manifest.json'));
test('every language has the same guide routes, examples, citations and current public links', () => {
  const map = read('sitemap.xml');
  const urls = [...map.matchAll(/<loc>(.+?)<\/loc>/g)].map(m=>m[1]);
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(!urls.some(u=>u.includes('?') || /\/(v|tt|ig)\/?$/.test(u)));
  for(const lang of manifest.supportedLocales){
    const prefix=lang==='en'?'':lang+'/';
    const home=read(prefix+'index.html');
    assert.ok(home.includes('href="/'+prefix+'blog/pcos-tracker-iphone"'));
    assert.ok(home.includes('/assets/garden/discovery.js'));
    assert.ok(!home.includes('"softwareVersion": "1.1.1"'));
    const titles=new Set(),answers=new Set();
    for (const a of manifest.articles) {
      const route = prefix+'blog/'+a.slug;
      const html = read(route+'.html');
      const {title,guide:g}=a.localized[lang];
      assert.ok(g.answer && g.sections.length && g.example.rows.length>=2,route);
      assert.ok(!titles.has(title) && !answers.has(g.answer),route);
      titles.add(title); answers.add(g.answer);
      assert.ok(urls.includes(site+'/'+route),route);
      assert.ok(html.includes('rel="canonical" href="'+site+'/'+route+'"'),route);
      assert.ok(html.includes('/assets/garden/discovery.js'),route);
      assert.ok(html.includes('id6760353511'),route);
      assert.equal(html.match(/<h1>/g)?.length,1,route);
      assert.ok(!/undefined|\[object Object\]/.test(html),route);
      for(const l of manifest.supportedLocales){
        assert.ok(html.includes('hreflang="'+l+'" href="'+site+'/'+(l==='en'?'':l+'/')+'blog/'+a.slug+'"'),route);
      }
      for(const r of a.referenceIds) assert.ok(manifest.references[r]?.url.startsWith('https://'),route);
      assert.ok(html.includes('<sup><a href="https://'),route);
    }
  }
});
