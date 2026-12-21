import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const port = Number(process.env.PROFILE_PREVIEW_PORT ?? 4173);
const readme = new URL('../README.md', import.meta.url);
const cards = new URL('./cards/', import.meta.url);

function preview(markup) {
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GitHub profile preview</title>
<style>
  :root { color-scheme: light dark; font: 14px system-ui, sans-serif; }
  :root[data-theme=light] { color-scheme: light; }
  :root[data-theme=dark] { color-scheme: dark; }
  body { margin: 0 auto; padding: 0 16px 36px; max-width: 896px; background: light-dark(#fff, #0d1117); }
  header { display: flex; gap: 12px; justify-content: space-between; align-items: center; margin: 14px 0; }
  h1 { font-size: 16px; margin: 0; }
  button { font: inherit; padding: 5px 12px; border: 1px solid light-dark(#d1d9e0, #3d444d);
    background: light-dark(#f6f8fa, #212830); color: inherit; border-radius: 6px; cursor: pointer; }
  button[aria-pressed=true] { border-color: light-dark(#0969da, #4493f8); }
  main { border: 1px solid light-dark(#d1d9e0, #3d444d); border-radius: 6px; padding: 24px; }
  p { margin: 0 0 13px; line-height: 0; }
  p:last-child { margin-bottom: 0; }
  img { max-width: 100%; height: auto; vertical-align: top; }
  a { text-decoration: none; }
  a:focus-visible { outline-offset: 3px; }
  @media (max-width: 480px) { body { padding-inline: 8px; } main { padding: 8px; } }
</style>
<header>
  <h1>GitHub profile preview</h1>
  <div aria-label="Color theme">
    <button type="button" data-theme-value="light" aria-pressed="false">Light</button>
    <button type="button" data-theme-value="dark" aria-pressed="false">Dark</button>
  </div>
</header>
<main>${markup}</main>
<script>
  const buttons = [...document.querySelectorAll('[data-theme-value]')];
  const system = matchMedia('(prefers-color-scheme: dark)');
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.themeValue === theme));
    for (const source of document.querySelectorAll('picture source')) {
      if (source.getAttribute('srcset').endsWith('-mobile.svg')) continue;
      source.media = source.getAttribute('srcset').endsWith('-' + theme + '.svg') ? 'all' : 'not all';
    }
  }
  for (const button of buttons) button.addEventListener('click', () => setTheme(button.dataset.themeValue));
  setTheme(system.matches ? 'dark' : 'light');
</script>
</html>`;
}

const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  try {
    if (path === '/') {
      response.setHeader('Content-Type', 'text/html; charset=utf-8');
      response.end(preview(await readFile(readme, 'utf8')));
    } else if (/^\/profile\/cards\/[a-z0-9-]+\.svg$/.test(path)) {
      const svg = await readFile(new URL(path.split('/').at(-1), cards));
      response.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      response.end(svg);
    } else {
      response.writeHead(404).end();
    }
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(error);
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`GitHub profile preview: http://127.0.0.1:${server.address().port}`);
});
