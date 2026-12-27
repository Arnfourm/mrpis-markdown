export const BASE = 'https://arnfourm.github.io/mrpis-markdown/';
export const HOME = BASE + 'README.md';

// Превращает ссылку из Markdown в адрес «сырого» файла на GitHub Pages
export function resolveLink(href, pageUrl) {
  let link = href.startsWith(BASE) ? '/' + href.slice(BASE.length) : href;
  if (link.startsWith('/#/')) link = link.slice(2);
  if (link.startsWith('#/')) link = link.slice(1);
  // «/путь» в docsify считается от корня документации
  const full = link.startsWith('/') && !link.startsWith('//')
    ? new URL(link.slice(1), BASE).href
    : new URL(link, pageUrl).href;

  if (!full.startsWith(BASE)) return { external: true, url: full };

  let url = full.split('#')[0].split('?')[0];
  if (url.endsWith('/')) url += 'README.md';
  else if (!url.split('/').pop().includes('.')) url += '.md';
  return { external: !url.endsWith('.md'), url };
}
