import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const root=path.resolve(import.meta.dirname,'..'),portable=path.resolve(process.argv[2]);
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(portable,'runtime/browsers');
const {chromium}=await import(pathToFileURL(path.join(root,'vendor/export-engine/node_modules/playwright-core/index.mjs')));
const {getExportBrowserPath}=await import(pathToFileURL(path.join(root,'vendor/export-engine/scripts/chrome-path.mjs')));
const temp=await mkdtemp(path.join(os.tmpdir(),'hppt-navigation-')),file=path.join(temp,'fixture.html');
await writeFile(file,`<!doctype html><html><head><link rel="stylesheet" href="${pathToFileURL(path.join(root,'editor/html-ppt-editor.css'))}"><style>.slide{display:none}.active{display:block}[data-step]{opacity:0;visibility:hidden;transition:opacity .3s}.shown{opacity:1;visibility:visible}</style></head><body><main id="deck"><section class="slide active" id="p0">Start</section><section class="slide" id="p1"><p data-step data-step-order="1">A</p><p data-step data-step-order="2">B</p><p data-step data-step-order="3">C</p></section><section class="slide" id="p2">End</section></main><button data-action="next">Next</button><button data-action="prev">Prev</button><script>var slides=[...document.querySelectorAll('.slide')],index=0,nativeKeys=0;window.go=i=>{index=Math.max(0,Math.min(2,i));slides.forEach((s,n)=>s.classList.toggle('active',n===index));document.querySelectorAll('[data-step]').forEach(n=>n.classList.remove('shown'))};window.__getVisibleSlides=()=>slides;document.addEventListener('keydown',e=>{nativeKeys++;if(document.documentElement.classList.contains('hppt-editing'))return;if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key))go(index-1);else if(['ArrowRight','ArrowDown','PageDown','Enter',' '].includes(e.key))go(index+1)},true);</script><script src="${pathToFileURL(path.join(root,'editor/html-ppt-editor.js'))}"></script></body></html>`);
const browser=await chromium.launch({headless:true,executablePath:getExportBrowserPath()}),page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
const count=()=>page.locator('#p1 [data-step].shown').count();
const at=async id=>assert.equal(await page.locator('.slide.active').getAttribute('id'),id);
try{
 await page.goto(pathToFileURL(file).href);await page.waitForFunction(()=>window.__htmlPptEditor);
 await page.keyboard.press('ArrowRight');await at('p1');assert.equal(await count(),0);
 for(const key of ['ArrowRight','ArrowDown','PageDown'])await page.keyboard.press(key);assert.equal(await count(),3);await at('p1');
 for(const [i,key] of ['ArrowLeft','ArrowUp','PageUp'].entries()){await page.keyboard.press(key);assert.equal(await count(),2-i);await at('p1')}
 await page.keyboard.press('ArrowLeft');await at('p0');
 await page.keyboard.press('ArrowRight');for(let i=0;i<4;i++)await page.keyboard.press('ArrowDown');await at('p2');
 await page.keyboard.press('ArrowLeft');await at('p1');assert.equal(await count(),3);await page.keyboard.press('ArrowUp');assert.equal(await count(),2);
 // A held-key repeat must not consume multiple steps.
 await page.keyboard.down('ArrowUp');await page.keyboard.down('ArrowUp');await page.keyboard.up('ArrowUp');assert.equal(await count(),1);
 await page.keyboard.press('ArrowLeft');assert.equal(await count(),0);
 // Existing simultaneous groups also form a single reversible step.
 await page.evaluate(()=>{document.querySelectorAll('#p1 [data-step]').forEach((n,i)=>{if(i<2)n.dataset.hpptRevealGroup='pair'});__htmlPptEditor.refresh()});
 await page.keyboard.press('ArrowRight');assert.equal(await count(),2);await page.keyboard.press('ArrowDown');assert.equal(await count(),3);
 await page.keyboard.press('ArrowUp');assert.equal(await count(),2);await page.keyboard.press('ArrowLeft');assert.equal(await count(),0);await at('p1');
 await page.locator('[data-action="next"]').click();assert.equal(await count(),2);await page.locator('[data-action="prev"]').click();assert.equal(await count(),0);
 await page.locator('.hppt-toggle').click();await page.locator('.hppt-toggle').click();
 await page.keyboard.press('ArrowDown');assert.equal(await count(),2);await page.keyboard.press('ArrowUp');assert.equal(await count(),0);
 assert.equal(await page.evaluate(()=>nativeKeys),0,'Host capture listener consumed a second navigation action');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,unmodifiedSteps:true,fourArrows:true,pageUpDown:true,rapidBackward:true,repeatGuard:true,boundary:true,previousPageLastStep:true,simultaneousGroup:true,buttons:true,noHostDoubleHandling:true}));
 // Restored page management must not broadcast structural changes on every key.
 await page.evaluate(()=>{
   document.addEventListener('hppt:pages-changed',e=>{if(e.detail?.slides?.length){const id=slides[index]?.id;slides=e.detail.slides;go(Math.max(0,slides.findIndex(s=>s.id===id)))}});
   go(0);const s=__htmlPptEditor.snapshot();s.pages.managed=true;__htmlPptEditor.applyState(s);
 });
 await page.keyboard.press('ArrowRight');await at('p1');
 await page.keyboard.press('ArrowDown');assert.equal(await count(),2);await page.keyboard.press('ArrowUp');assert.equal(await count(),0);
 await page.keyboard.press('ArrowLeft');await at('p0');
 console.log('Restored managed-page navigation with host page-change listener passed');
}finally{await browser.close()}
