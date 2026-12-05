import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const file=path.resolve(process.argv[2]),portable=path.resolve(process.argv[3]),root=path.resolve(import.meta.dirname,'..');
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(portable,'runtime/browsers');
const {chromium}=await import(pathToFileURL(path.join(root,'vendor/export-engine/node_modules/playwright-core/index.mjs')));
const {getExportBrowserPath}=await import(pathToFileURL(path.join(root,'vendor/export-engine/scripts/chrome-path.mjs')));
const browser=await chromium.launch({headless:true,executablePath:getExportBrowserPath()}),page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const state=()=>page.evaluate(()=>{const a=__htmlPptEditor.slides.find(s=>s.classList.contains('active'));return {id:a.id,shown:[...a.querySelectorAll('[data-step]')].map(n=>!n.classList.contains('ppt-step-hidden')&&!n.classList.contains('hppt-step-hidden')),host:window.getCurrentPage?.()}});
try{
 await page.goto(pathToFileURL(file).href);await page.waitForFunction(()=>window.__htmlPptEditor);await page.waitForTimeout(300);
 await page.evaluate(()=>{go(0);const s=__htmlPptEditor.snapshot();s.pages.managed=true;__htmlPptEditor.applyState(s)});
 const trace=[await state()];
 for(let i=0;i<500;i++){await page.keyboard.press(i%2?'ArrowDown':'ArrowRight');const current=await state();if(JSON.stringify(current)===JSON.stringify(trace.at(-1)))break;trace.push(current);if(i===499)throw Error('Forward navigation failed to reach boundary')}
 const last=await page.evaluate(()=>__htmlPptEditor.slides.at(-1).id);assert.equal(trace.at(-1).id,last);assert(trace.length>30,'Stopped before animating all pages');
 for(let i=trace.length-2;i>=0;i--){await page.keyboard.press(i%2?'ArrowUp':'ArrowLeft');assert.deepEqual(await state(),trace[i],'Backward skipped or reset a step at trace '+i)}
 assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,managedDraftRestored:true,pages:await page.evaluate(()=>__htmlPptEditor.slides.length),forwardStates:trace.length,reverseStates:trace.length-1,hostIndexConsistent:true,errors}));
}finally{await browser.close()}
