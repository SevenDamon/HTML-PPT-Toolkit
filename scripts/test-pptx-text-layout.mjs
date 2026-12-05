import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import {mkdtemp, readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';

// Runs this checkout's exporter; an optional Full bundle supplies only Chromium.
const root = path.resolve(import.meta.dirname, '..');
const runtime = process.argv[2] ? path.resolve(process.argv[2]) : root;
const engine = path.join(root, 'vendor/export-engine');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(runtime, 'runtime/browsers');
const {chromium} = await import(pathToFileURL(path.join(engine, 'node_modules/playwright-core/index.mjs')));
const {getExportBrowserPath} = await import(pathToFileURL(path.join(engine, 'scripts/chrome-path.mjs')));
const {exportEditablePptxFromPage} = await import(pathToFileURL(path.join(engine, 'packages/html-deck-to-pptx/src/editable.mjs')));
const require = createRequire(path.join(engine, 'package.json'));
const JSZip = require('jszip');
const temp = await mkdtemp(path.join(os.tmpdir(), 'hppt-text-layout-'));
const browser = await chromium.launch({headless: true, executablePath: getExportBrowserPath()});
try {
  const page = await browser.newPage({viewport: {width: 1920, height: 1080}});
  for (const scale of [1, 0.75]) {
    await page.setContent(`<!doctype html><html><head><style>
      body{margin:0}#deck{position:relative;width:1920px;height:1080px;transform:scale(${scale});transform-origin:0 0}
      .slide{position:absolute;inset:0;background:white}*{box-sizing:border-box}
      h1{position:absolute;left:100px;top:50px;margin:0;font:72px/1.2 'Microsoft YaHei';white-space:pre-line}
      p,button,td{margin:0;font:24px/36px 'Microsoft YaHei';color:#173047}
      #padded{position:absolute;left:100px;top:350px;width:800px;border-left:8px solid red;padding:20px 32px;background:#eee}
      #rich{position:absolute;left:100px;top:470px;width:800px;border:4px solid teal;padding:16px 28px;background:#eee}
      #center{position:absolute;left:100px;top:620px;width:700px;border:2px solid teal;padding:12px 40px;text-align:center}
      #pre{position:absolute;left:1100px;top:400px;width:600px;white-space:pre-line}
      #wrap{position:absolute;left:1100px;top:650px;width:350px;padding:16px 24px;border-left:6px solid orange}
      #break{position:absolute;left:100px;top:840px;width:800px}
      #colored{position:absolute;left:1000px;top:50px;width:800px;white-space:pre-line}
    </style></head><body><main id="deck"><section class="slide active">
      <h1>Heading <strong>AI</strong>\nSecond line</h1>
      <p id="padded">Padded text</p>
      <p id="rich">Rich paragraph with <span>uniform inline text</span> and padding.</p>
      <button id="center">Centered button</button>
      <p id="pre">\nIntentional blank line</p>
      <p id="wrap">Wrapped paragraph with padding should keep its inner left edge on every line.</p>
      <p id="break">Before explicit break<br>After explicit break</p>
      <p id="colored">First row\nSecond <strong style="color:#ff6600">Orange</strong></p>
    </section></main><script>window.go=()=>{};window.__getVisibleSlides=()=>[document.querySelector('.slide')];</script></body></html>`);
    await page.evaluate(() => document.fonts.ready);
    const file = path.join(temp, `text-${scale}.pptx`);
    await exportEditablePptxFromPage(page, {outFile: file});
    const zip = await JSZip.loadAsync(await readFile(file));
    const xml = await zip.file('ppt/slides/slide1.xml').async('string');
    const objects = [...xml.matchAll(/<p:sp>.*?<\/p:sp>/gs)].map(match => match[0]);
    function textObject(text) {
      const object = objects.find(object => [...object.matchAll(/<a:t>(.*?)<\/a:t>/gs)].map(m => m[1]).join('').trim() === text.trim());
      assert.ok(object, 'Missing editable text: ' + text);
      const [, x, y] = object.match(/<a:off x="(\d+)" y="(\d+)"/);
      const [, w, h] = object.match(/<a:ext cx="(\d+)" cy="(\d+)"/);
      return {xml: object, x: Number(x) / 7620, y: Number(y) / 7620, w: Number(w) / 7620, h: Number(h) / 7620};
    }
    const second = textObject('Second line');
    const paragraphs = [...second.xml.matchAll(/<a:p>(.*?)<\/a:p>/gs)];
    assert.equal(paragraphs.length, 1, 'Range-positioned second line got a duplicate blank paragraph');
    const expectedY = await page.evaluate(() => {
      const h = document.querySelector('h1'), range = document.createRange();
      range.selectNodeContents(h.lastChild);
      return range.getBoundingClientRect().top / (document.querySelector('#deck').getBoundingClientRect().width / 1920);
    });
    // The exporter applies a small font-specific baseline adjustment, not a full line.
    assert.ok(Math.abs(second.y - expectedY) < 8, 'Second line moved vertically');
    assert.ok(Math.abs(textObject('Padded text').x - 140) < 0.5, 'Single-line paragraph lost border/padding');
    const rich = textObject('Rich paragraph with uniform inline text and padding.');
    assert.ok(Math.abs(rich.x - 132) < 0.5, 'Rich paragraph lost padding');
    assert.ok(rich.w < 741, 'Rich paragraph used outer width instead of content width');
    const center = textObject('Centered button');
    assert.ok(Math.abs(center.x + center.w / 2 - 450) < 0.5, 'Centered text moved off center');
    const pre = textObject('Intentional blank line');
    assert.ok([...pre.xml.matchAll(/<a:p>(.*?)<\/a:p>/gs)].length >= 2, 'Intentional preformatted blank line was removed');
    assert.ok(textObject('After explicit break').y - textObject('Before explicit break').y > 30, 'Explicit br was flattened');
    assert.ok(textObject('Second').y - textObject('First row').y > 30, 'Pre-line rich text was flattened');
    const orange = textObject('Orange');
    assert.match(orange.xml, /srgbClr val="FF6600"/i, 'Inline emphasis color was lost');
    assert.match(orange.xml, /b="1"/, 'Inline emphasis weight was lost');
    const wrapped = objects.filter(object => object.includes('<a:t>Wrapped') || object.includes('<a:t>keep its'));
    assert.ok(wrapped.length, 'Wrapped paragraph was not captured');
    for (const object of wrapped) {
      const x = Number(object.match(/<a:off x="(\d+)"/)[1]) / 7620;
      assert.ok(Math.abs(x - 1130) < 0.5, 'Wrapped line lost padding');
    }
    console.log(`Text geometry passed: scale ${scale}, editable text, padding, rich text, wrapping and blank-line handling`);
  }
  console.log(JSON.stringify({ok: true, artifacts: temp}, null, 2));
} finally { await browser.close(); }
