// Serves /home/user/estorkia-v2 over http (request routing), checks every page at 1440 and 390, and shoots them.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = '/home/user/estorkia-v2';
const OUT = '/tmp/claude-0/-home-user/0429c1db-3b88-5640-9608-da77765eac39/scratchpad/v2build/shots';
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain', '.jpg': 'image/jpeg' };
const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
const only = process.argv[2] ? process.argv[2].split(',') : null;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const report = [];
  for (const [w, h, n] of [[1440, 900, 'd'], [390, 844, 'm']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await ctx.route('http://estorkia.test/**', (route) => {
      const u = new URL(route.request().url()); let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      if (route.request().method() !== 'GET') return route.fulfill({ status: 404, body: '' });
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'missing' });
      route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' });
    });
    for (const pg of pages) {
      if (only && !only.includes(pg)) continue;
      const p = await ctx.newPage(); const errs = [];
      p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errs.push(m.text()); });
      await p.goto('http://estorkia.test/' + pg, { waitUntil: 'load' }); await p.waitForTimeout(700);
      const info = await p.evaluate(() => {
        const links = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => !/^(https?:|mailto:|#)/.test(h));
        const imgs = [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length;
        const small = [...document.querySelectorAll('a, button, input, select, summary')].filter((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width && r.height && r.height < 40 && cs.display !== 'inline' && !el.closest('p, .crumbs, .footer-bottom'); }).map((el) => (el.textContent || el.name || el.tagName).trim().slice(0, 30));
        let ld = 0; document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => { JSON.parse(s.textContent); ld++; });
        return { title: document.title, desc: document.querySelector('meta[name=description]')?.content.length, h1: document.querySelectorAll('h1').length, overflow: document.documentElement.scrollWidth - innerWidth, links, imgs, small, ld, height: document.documentElement.scrollHeight };
      });
      const missing = info.links.map((l) => l.split('#')[0]).filter((l) => l && !fs.existsSync(path.join(ROOT, l)));
      report.push({ n, pg, errs, h1: info.h1, desc: info.desc, overflow: info.overflow, missing: [...new Set(missing)], noAlt: info.imgs, small: info.small.slice(0, 6), ld: info.ld, height: info.height });
      await p.screenshot({ path: `${OUT}/${n}-${pg.replace('.html', '')}.png`, fullPage: true });
      await p.close();
    }
    await ctx.close();
  }
  for (const r of report) console.log(JSON.stringify(r));
  await b.close();
})();
