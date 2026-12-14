import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL('../docs/' + file, import.meta.url), 'utf8');
const origin = 'https://cyclebalance.app';
const normal = 'https://apps.apple.com/app/id6760353511';
const campaign = name => 'https://apps.apple.com/app/apple-store/id6760353511?pt=128493481&ct=cb111_' + name + '&mt=8';
const home = read('assets/garden/home.js');
const channels = { ig: 'instagram', tt: 'tiktok', fb: 'facebook', yt: 'youtube' };

function loadHome(search) {
  const buttons = [{href: normal}, {href: normal}];
  const languages = [{href: origin + '/fr/'}, {href: 'https://example.org/'}];
  const document = {
    querySelector: () => ({ querySelector() {}, addEventListener() {} }),
    querySelectorAll(selector) {
      if (selector === 'a[href="' + normal + '"]') return buttons;
      if (selector === '.languages a[hreflang]') return languages;
      return [];
    }
  };
  runInNewContext(home, { document, location: {search, origin}, URL, URLSearchParams, window: {matchMedia: () => ({matches:true})} });
  return {buttons, languages};
}

test('both download buttons are available on all seven landing pages', () => {
  for (const prefix of ['', 'de/', 'fr/', 'it/', 'ja/', 'ko/', 'nl/']) {
    const html = read(prefix + 'index.html');
    assert.equal(html.split('href="' + normal + '"').length - 1, 2, prefix);
    assert.match(html, /src="\/assets\/garden\/home\.js"/);
    assert.match(html, /class="languages"/);
  }
});

test('preserve only the approved channel on both buttons and language switches', () => {
  for (const [short, channel] of Object.entries(channels)) {
    for (const source of [short, channel, channel.toUpperCase()]) {
      const {buttons, languages} = loadHome('?utm_source=' + source + '&utm_medium=social&extra=discard&ct=discard');
      for (const button of buttons) {
        assert.equal(button.href, campaign(channel));
        assert.equal(button.referrerPolicy, 'no-referrer');
      }
      assert.equal(languages[0].href, origin + '/fr/?utm_source=' + channel);
      assert.equal(languages[1].href, 'https://example.org/');
    }
  }
});

test('leave organic, unknown, ambiguous or malformed traffic alone', () => {
  for (const query of ['', '?utm_source=', '?utm_source=unknown', '?utm_source=ig&utm_source=fb', '?utm_source=constructor', '?utm_source=ig%26ct%3Dother', '?ct=cb111_youtube']) {
    const {buttons, languages} = loadHome(query);
    for (const button of buttons) assert.equal(button.href, normal);
    assert.equal(languages[0].href, origin + '/fr/');
  }
});

test('the two short addresses and their fallback buttons point to the same tagged Apple URL', () => {
  for (const short of ['ig', 'tt']) {
    const html = read(short + '/index.html').replaceAll('&amp;', '&');
    assert.ok(html.includes('content="0; url=' + campaign(channels[short]) + '"'));
    assert.ok(html.includes('href="' + campaign(channels[short]) + '"'));
    assert.ok(html.includes('name="referrer" content="no-referrer"'));
  }
});
