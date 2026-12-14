// Carry only the social channel from a tagged landing page. Never forward
// click IDs, user-entered parameters or the original URL to the App Store.
function setCampaignLinks() {
  const sources = new URLSearchParams(location.search).getAll('utm_source');
  if (sources.length !== 1) return;
  const channel = new Map([
    ['ig', 'instagram'], ['instagram', 'instagram'],
    ['tt', 'tiktok'], ['tiktok', 'tiktok'],
    ['fb', 'facebook'], ['facebook', 'facebook'],
    ['yt', 'youtube'], ['youtube', 'youtube']
  ]).get(sources[0].toLowerCase());
  if (!channel) return;

  for (const link of document.querySelectorAll('a[href="https://apps.apple.com/app/id6760353511"]')) {
    link.href = `https://apps.apple.com/app/apple-store/id6760353511?pt=128493481&ct=cb111_${channel}&mt=8`;
    link.referrerPolicy = 'no-referrer';
  }
  for (const link of document.querySelectorAll('.languages a[hreflang]')) {
    const localized = new URL(link.href);
    if (localized.origin !== location.origin) continue;
    localized.searchParams.set('utm_source', channel);
    link.href = localized.href;
  }
}
setCampaignLinks();

const scene = document.querySelector('.scene');
const preview = scene.querySelector('img');
const options = Array.from(document.querySelectorAll('.swatches button'));
const quiet = window.matchMedia('(prefers-reduced-motion: reduce)');
let selection = 0;
function choose(index) {
  selection = index;
  const choice = options[index];
  for (const option of options) option.setAttribute('aria-pressed', String(option === choice));
  preview.src = choice.dataset.scene;
  preview.alt = choice.title;
  if (quiet.matches) return;
  preview.animate([{transform:'translateY(8px) scale(.95)', opacity:0.6},{transform:'none', opacity:1}], {duration:330,easing:'ease-out'});
  for (let n = 0; n < 15; n++) {
    const petal = document.createElement('i');
    const angle = (n + Math.random()) * Math.PI * 2 / 15;
    petal.style.setProperty('--x', Math.cos(angle) * (scene.offsetWidth * .5) + 'px');
    petal.style.setProperty('--y', Math.sin(angle) * scene.offsetHeight * .42 + 'px');
    petal.style.setProperty('--petal', ['#ffb7cb', '#ffce5f', '#dac4ef'][index]);
    petal.setAttribute('aria-hidden', 'true');
    scene.append(petal);
    setTimeout(() => petal.remove(), 1650);
  }
}
scene.addEventListener('click', () => choose((selection + 1) % options.length));
options.forEach((option, index) => option.addEventListener('click', () => choose(index)));
