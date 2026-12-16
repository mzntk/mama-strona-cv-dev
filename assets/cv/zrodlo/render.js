// Generuje ../Karina-Zontek-CV.pdf z cv.html (Playwright + Chromium).
// Uruchom w tym katalogu: node render.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const html = fs.readFileSync(path.join(__dirname, 'cv.html'), 'utf8');
  const tmp = path.join(__dirname, '.cv-build.html');
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + tmp, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: path.join(__dirname, '..', 'Karina-Zontek-CV.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await browser.close();
  fs.unlinkSync(tmp);
})();
