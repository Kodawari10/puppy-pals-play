const assert=require('assert');const puppeteer=require('puppeteer-core');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const vb=p=>p.$eval('#dart svg',s=>s.getAttribute('viewBox'));
(async()=>{const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox']});
const errs=[];
// ---- desktop ----
let p=await br.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.setViewport({width:1280,height:800});await p.goto('file:///workspace/dog-breeds/index.html');await sleep(800);
await p.click('.card[data-id="shiba"]');await sleep(150);
const mid=await p.evaluate(()=>{const f=document.querySelector('.fly');if(!f)return null;const m=new DOMMatrix(getComputedStyle(f).transform);return {sx:m.a,flies:!!f};});
assert(mid&&mid.flies&&mid.sx<1,'FLIP clone mid-flight scaled down '+JSON.stringify(mid));
await sleep(450);assert(!(await p.$('.fly')),'clone removed');assert(await p.$eval('#dlg',d=>d.open));
assert.strictEqual(await vb(p),'0 0 200 200');
await p.click('#zin');await sleep(300);assert.strictEqual(await p.$eval('#zlvl',e=>e.textContent),'150%');
await p.click('#zreset');await sleep(300);assert.strictEqual(await vb(p),'0 0 200 200');
const r=await p.$eval('#zoom',e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width}});
// wheel zoom on face
await p.mouse.move(r.x+r.w*0.5,r.y+r.w*0.42);for(let i=0;i<6;i++){await p.mouse.wheel({deltaY:-120});await sleep(30);}
const lvl=parseInt(await p.$eval('#zlvl',e=>e.textContent));assert(lvl>200,'wheel zoom '+lvl);
// drag pan
const before=await vb(p);await p.mouse.down();await p.mouse.move(r.x+r.w*0.3,r.y+r.w*0.3,{steps:5});await p.mouse.up();
assert.notStrictEqual(await vb(p),before,'pan changed viewBox');
// dblclick resets then zooms in
await p.mouse.click(r.x+r.w*0.5,r.y+r.w*0.5,{clickCount:2});await sleep(300);assert.strictEqual(await vb(p),'0 0 200 200');
await p.mouse.click(r.x+r.w*0.5,r.y+r.w*0.42,{clickCount:2});await sleep(300);assert.strictEqual(await p.$eval('#zlvl',e=>e.textContent),'250%');
await p.click('#zin');await sleep(300);
assert(await p.$eval('#zoom',e=>e.classList.contains('zoomed')));
await p.screenshot({path:'/workspace/dog-breeds/screenshots/zoomed.png'});
// close shrinks back to card
await p.keyboard.press('Escape');await sleep(120);assert(await p.$('.fly'),'close flight');await sleep(400);
assert(!(await p.$eval('#dlg',d=>d.open)));assert(!(await p.$('.fly')));
// nav resets zoom
await p.click('.card[data-id="husky"]');await sleep(600);await p.click('#zin');await sleep(300);await p.click('#dnext');await sleep(50);assert.strictEqual(await vb(p),'0 0 200 200');
// reduced motion: no clone
await p.keyboard.press('Escape');await sleep(500);
await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await p.reload();await sleep(300);
await p.click('.card');await sleep(20);assert(!(await p.$('.fly')),'no flight with reduced motion');assert(await p.$eval('#dlg',d=>d.open));
await p.keyboard.press('Escape');await sleep(50);assert(!(await p.$eval('#dlg',d=>d.open)));
await p.close();
// ---- mobile (touch) ----
p=await br.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.emulate({viewport:{width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile'});
await p.goto('file:///workspace/dog-breeds/index.html');await sleep(800);
await p.tap('.card[data-id="corgi"]');await sleep(600);assert(await p.$eval('#dlg',d=>d.open));
const m=await p.$eval('#zoom',e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width}});
const cdp=await p.target().createCDPSession();
const touch=async(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((q,i)=>({x:q[0],y:q[1],id:i}))});
// double tap
const cx=m.x+m.w*0.35,cy=m.y+m.w*0.45;
for(let k=0;k<2;k++){await touch('touchStart',[[cx,cy]]);await touch('touchEnd',[]);await sleep(90);}
await sleep(300);assert.strictEqual(await p.$eval('#zlvl',e=>e.textContent),'250%','double tap');
await p.$eval('#zreset',b=>b.click());await sleep(300);
// pinch out
const c0=[m.x+m.w*0.5,m.y+m.w*0.5];
await touch('touchStart',[[c0[0]-20,c0[1]],[c0[0]+20,c0[1]]]);
for(let s=1;s<=5;s++){await touch("touchMove",[[c0[0]-20-s*10,c0[1]],[c0[0]+20+s*10,c0[1]]]);await sleep(16);}
await touch('touchEnd',[]);await sleep(100);
const pl=parseInt(await p.$eval('#zlvl',e=>e.textContent));assert(pl>=250,'pinch zoom '+pl);
// one-finger pan
const v0=await vb(p);await touch('touchStart',[[c0[0],c0[1]]]);for(let s=1;s<=5;s++){await touch('touchMove',[[c0[0]+s*6,c0[1]+s*10]]);await sleep(16);}await touch('touchEnd',[]);
assert.notStrictEqual(await vb(p),v0,'touch pan');
await p.screenshot({path:'/workspace/dog-breeds/screenshots/zoomed-mobile.png'});
// swipe left/right (not zoomed) meets the next/previous pup; zoomed-in drags and up/down swipes don't
const nm=()=>p.$eval('#dname',e=>e.textContent);
const swipe=async(dx,dy)=>{await touch('touchStart',[[c0[0],c0[1]]]);for(let s=1;s<=6;s++){await touch('touchMove',[[c0[0]+dx*s/6,c0[1]+dy*s/6]]);await sleep(16);}await touch('touchEnd',[]);await sleep(120);};
const zoomedName=await nm();await swipe(-120,0);assert.strictEqual(await nm(),zoomedName,'zoomed-in drag pans, no swipe');
await p.$eval('#zreset',b=>b.click());await sleep(300);
const s0=await nm();await swipe(-120,10);const s1=await nm();assert.notStrictEqual(s1,s0,'swipe left = next pup');
assert(await p.$eval('#zoom',e=>e.classList.contains('swipe-next')),'slide-in animation');
await sleep(400);assert(!(await p.$eval('#zoom',e=>e.classList.contains('swipe-next'))),'animation class cleared');
await swipe(120,-10);assert.strictEqual(await nm(),s0,'swipe right = previous pup');
await swipe(10,140);assert.strictEqual(await nm(),s0,'vertical swipe ignored');
await swipe(30,0);assert.strictEqual(await nm(),s0,'short swipe ignored');
assert.strictEqual(await vb(p),'0 0 200 200','swipes never zoom');
assert.deepStrictEqual(errs,[]);console.log('zoom tests ok, pinch',pl+'%');await br.close();})().catch(e=>{console.error(e);process.exit(1)});
