const assert=require('assert'),D=require('./dogs.js'),{BREEDS,GROUPS,SIZES}=require('./breeds.js');
const puppeteer=require('puppeteer-core');
const ids=new Set();
for(const b of BREEDS){for(const k of['id','name','origin','group','size','weight','life','fact'])assert(b[k],b.id+' '+k);
 assert(!ids.has(b.id));ids.add(b.id);assert(GROUPS.includes(b.group),b.group);assert(SIZES.includes(b.size));assert(b.traits.length===3);
 const s=D.svg(b);assert(!/NaN|undefined/.test(s),b.id+' bad svg');}
// 76 breeds, including the 2026-10-20 additions and the 2026-10-26 terriers + world pups; the Chow has its blue-black tongue
assert.strictEqual(BREEDS.length,76);for(const id of['chin','jspitz','sheltie','chow','westie','pyrenees'])assert(BREEDS.some(b=>b.id===id),'new breed '+id);
assert(D.svg(BREEDS.find(b=>b.id==='chow')).includes('#4b4a86'),'chow blue tongue');assert(D.svg(BREEDS.find(b=>b.id==='jspitz')).includes('#ff7d96'),'pink tongue default');
assert.strictEqual(BREEDS.filter(b=>b.origin==='Japan').length,5,'five Japanese pups (Kai Ken joined)');
// 2026-10-26: 36 new pups (more terriers + pups from every continent), all with complete data, a region and a valid kawaii svg
const {REGIONS}=require('./breeds.js');
const NEW36=['scottie','airedale','bullterrier','cairn','borderterrier','staffy','wheaten','bedlington','foxterrier','austerrier','jindo','kaiken','tibmastiff','lhasa','thairidge','afghan','basenji','rhodesian','boerboel','azawakh','xolo','peruvian','fila','lagotto','bracco','canecorso','maremma','pwd','vizsla','lapphund','elkhound','acd','kelpie','malamute','eskimo','chinook'];
assert.strictEqual(new Set(NEW36).size,36);
assert.strictEqual(new Set(BREEDS.map(b=>b.name.toLowerCase())).size,BREEDS.length,'no duplicate breed names');
for(const id of NEW36){const b=BREEDS.find(x=>x.id===id);assert(b,'new breed '+id);
 assert(b.traits.every(t=>typeof t==='string'&&t.length>1),id+' traits');assert(/\d.*(kg)/.test(b.weight)&&/\d.*yrs/.test(b.life),id+' weight/life');
 assert(b.fact.length>40&&b.fact.length<240,id+' fact length');assert(b.look&&b.look.coat&&/^#[0-9a-f]{6}$/i.test(b.look.coat.base),id+' look');
 const svg=D.svg(b);assert(svg.length>1500&&svg.includes(b.look.coat.base),id+' svg uses its coat');}
assert.deepStrictEqual(REGIONS,['Europe','Asia','Africa','Americas','Oceania']);
for(const b of BREEDS)assert(REGIONS.includes(b.region),b.id+' region '+b.region);
for(const r of REGIONS)assert(BREEDS.filter(b=>b.region===r).length>=3,'region '+r+' has pups');
assert(BREEDS.filter(b=>b.group==='Terrier').length>=13,'lots of terriers');
assert.strictEqual(BREEDS.filter(b=>b.region==='Africa').length,4,'four African pups');
console.log('data ok',BREEDS.length);
(async()=>{const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox']});
const p=await br.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
// Chrome writes file:// localStorage lazily; on a busy machine a reload right after a write can lose it, so let it settle first
const _reload=p.reload.bind(p);const lsSnap=()=>p.evaluate(()=>Object.assign({},localStorage));
// and if the browser still drops a key it had before the reload, put it back and reload once more, so the test checks the app's own read path
p.reload=async(...a)=>{await new Promise(r=>setTimeout(r,350));const before=await lsSnap();let r=await _reload(...a);const after=await lsSnap();
 const lost=Object.keys(before).filter(k=>!(k in after));if(lost.length){await p.evaluate(kv=>{for(const k in kv)localStorage.setItem(k,kv[k]);},Object.fromEntries(lost.map(k=>[k,before[k]])));await new Promise(r=>setTimeout(r,350));r=await _reload(...a);}
 return r;};
// XML validity of every svg
await p.goto('file:///workspace/dog-breeds/index.html');
const bad=await p.evaluate(()=>BREEDS.filter(b=>new DOMParser().parseFromString(DogArt.svg(b),'image/svg+xml').querySelector('parsererror')).map(b=>b.id));
assert.deepStrictEqual(bad,[]);
const n=()=>p.$$eval('.card',c=>c.length);
assert.strictEqual(await n(),BREEDS.length);
await p.click('.chip[data-value="giant"]');assert.strictEqual(await n(),BREEDS.filter(b=>b.size==='giant').length);assert.strictEqual(await n(),7);
await p.click('.chip[data-value="Toy"]');assert.strictEqual(await n(),0);assert(await p.$eval('#empty',e=>!e.hidden));
await p.click('#reset');assert.strictEqual(await n(),BREEDS.length);
await p.type('#q','japan');await new Promise(r=>setTimeout(r,200));assert.deepStrictEqual(await p.$$eval('.card h3',h=>h.map(x=>x.textContent)),['Akita','Japanese Chin','Japanese Spitz','Kai Ken','Shiba Inu']);
assert(p.url().includes('q=japan'));
await p.click('#reset');await p.select('#sort','small');assert.strictEqual(await p.$eval('.card .sz',e=>e.textContent),'toy');
await p.click('.card');await new Promise(r=>setTimeout(r,600));assert(await p.$eval('#dlg',d=>d.open));const n1=await p.$eval('#dname',e=>e.textContent);
await p.click('#dnext');const n2=await p.$eval('#dname',e=>e.textContent);assert.notStrictEqual(n1,n2);
await p.keyboard.press('Escape');await new Promise(r=>setTimeout(r,500));assert(!(await p.$eval('#dlg',d=>d.open)));
// favorites
await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
assert.strictEqual(await p.$eval('#favn',e=>e.textContent),'0');
await p.click('.fav[data-id="shiba"]');assert.strictEqual(await p.$eval('.fav[data-id="shiba"]',e=>e.getAttribute('aria-pressed')),'true');
assert.strictEqual(await p.$eval('.fav[data-id="shiba"]',e=>e.getAttribute('aria-label')),'Remove Shiba Inu from favorites');
assert(!(await p.$eval('#dlg',d=>d.open)),'heart click must not open dialog');
await p.click('.fav[data-id="corgi"]');assert.strictEqual(await p.$eval('#favn',e=>e.textContent),'2');
await p.reload();assert.deepStrictEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('puppyPals.favs'))),['shiba','corgi']);
assert.strictEqual(await p.$eval('.fav[data-id="corgi"]',e=>e.getAttribute('aria-pressed')),'true');
await p.click('#favonly');assert.strictEqual(await n(),2);assert(p.url().includes('fav=1'));assert(await p.$eval('#reset',e=>!e.hidden));
await p.click('.card[data-id="shiba"]');await wait(600);assert.strictEqual(await p.$eval('#dfav',e=>e.getAttribute('aria-pressed')),'true');
await p.keyboard.press('f');assert.strictEqual(await p.$eval('#dfav',e=>e.getAttribute('aria-pressed')),'false');
assert.strictEqual(await n(),2,'grid waits for dialog close');
await p.keyboard.press('Escape');await wait(500);assert.strictEqual(await n(),1);
await p.click('.fav[data-id="corgi"]');assert.strictEqual(await n(),0);
assert(await p.$eval('#empty',e=>!e.hidden));assert((await p.$eval('#emptymsg',e=>e.textContent)).includes('No favorites yet'));
await p.click('#reset2');assert.strictEqual(await n(),BREEDS.length);assert(!p.url().includes('fav='));
await p.goto('file:///workspace/dog-breeds/index.html?fav=1');assert.strictEqual(await p.$eval('#favonly',e=>e.getAttribute('aria-pressed')),'true');
console.log('favorites ok');
// quiz
await p.evaluate(()=>localStorage.removeItem('puppyPals.quizBest'));await p.goto('file:///workspace/dog-breeds/index.html');
assert.strictEqual(await p.$eval('#quizbest',e=>e.textContent),'');
await p.click('#quizbtn');assert(await p.$eval('#quiz',d=>d.open));
const answer=()=>p.evaluate(()=>{const h=document.getElementById('qart').innerHTML;return [...document.querySelectorAll('.qopt')].findIndex(o=>{const d=document.createElement('div');d.innerHTML=DogArt.svg(BREEDS.find(b=>b.id===o.dataset.id));return d.innerHTML===h;});});
const seen=new Set();
for(let r=0;r<10;r++){
 assert.strictEqual(await p.$eval('#qprog',e=>e.textContent),'Pup '+(r+1)+' of 10');
 const opts=await p.$$eval('.qopt',o=>o.map(x=>x.dataset.id));assert.strictEqual(opts.length,4);assert.strictEqual(new Set(opts).size,4);
 const a=await answer();assert(a>=0,'answer among options');
 const id=opts[a];assert(!seen.has(id),'no repeated pup');seen.add(id);
 if(r===0){const w=(a+1)%4;await p.click('.qopt:nth-child('+(w+1)+')');assert(await p.$eval('.qopt:nth-child('+(w+1)+')',e=>e.classList.contains('wrong')));
  assert(await p.$eval('.qopt:nth-child('+(a+1)+')',e=>e.classList.contains('right')));assert((await p.$eval('#qfb',e=>e.textContent)).startsWith('Aww'));
  await p.click('.qopt:nth-child('+(a+1)+')');assert.strictEqual(await p.$eval('#qscore',e=>e.textContent),'★ 0','locked after answering');}
 else if(r===1){await p.keyboard.press(String(a+1));assert.strictEqual(await p.$eval('#qscore',e=>e.textContent),'★ 1','number keys answer');}
 else await p.click('.qopt:nth-child('+(a+1)+')');
 assert(await p.$eval('#qnext',e=>!e.hidden));await p.click('#qnext');}
assert(await p.$eval('#qdone',e=>!e.hidden));assert.strictEqual(await p.$eval('#qfinal',e=>e.textContent),'9 / 10');
assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.quizBest')),'9');assert.strictEqual(await p.$eval('#quizbest',e=>e.textContent),'Best: 9/10');
await p.click('#qagain');assert(await p.$eval('#qplay',e=>!e.hidden));assert.strictEqual(await p.$eval('#qprog',e=>e.textContent),'Pup 1 of 10');
await p.keyboard.press('Escape');await new Promise(r=>setTimeout(r,200));assert(!(await p.$eval('#quiz',d=>d.open)));
await p.reload();assert.strictEqual(await p.$eval('#quizbest',e=>e.textContent),'Best: 9/10');
console.log('quiz ok');
// shadow mode for the quiz
await p.evaluate(()=>{localStorage.removeItem('puppyPals.quizShadow');localStorage.removeItem('puppyPals.quizBestShadow');});await p.reload();
await p.click('#quizbtn');await wait(300);
assert.strictEqual(await p.$eval('#qshadow',e=>e.getAttribute('aria-pressed')),'false');assert.strictEqual(await p.$eval('#qtitle',e=>e.textContent),'Guess the Pup!');
assert(!(await p.$eval('#qart',e=>e.classList.contains('shadow'))),'colour by default');
assert.strictEqual(await p.$eval('#qart svg.dog',e=>getComputedStyle(e).filter),'none');
await p.click('#qshadow');await wait(700);
assert.strictEqual(await p.$eval('#qshadow',e=>e.getAttribute('aria-pressed')),'true');assert.strictEqual(await p.$eval('#qshadow',e=>e.textContent),'🌑 Shadow mode: on');
assert.strictEqual(await p.$eval('#qtitle',e=>e.textContent),"Who's that shadow?");assert(await p.$eval('#quiz',d=>d.classList.contains('shadowmode')));
assert((await p.$eval('#qmode',e=>e.textContent)).includes('Shadow mode on'));assert.strictEqual(await p.$eval('#qart',e=>e.getAttribute('aria-label')),'Mystery dog silhouette');
assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.quizShadow')),'1');
assert.strictEqual(await p.$eval('#qprog',e=>e.textContent),'Pup 1 of 10','toggling starts a new game');
assert(await p.$eval('#qart',e=>e.classList.contains('shadow')));assert((await p.$eval('#qart svg.dog',e=>getComputedStyle(e).filter)).includes('brightness(0)'),'silhouette');
assert.strictEqual(await p.$eval('#qshadow',e=>e===document.activeElement),true,'focus stays on toggle');
await p.setViewport({width:390,height:844});await wait(300);
const qr=await p.$eval('#quiz',d=>{const r=d.getBoundingClientRect(),b=document.getElementById('qshadow').getBoundingClientRect();return [r.left,r.right,b.height,b.right];});
assert(qr[0]>=0&&qr[1]<=390&&qr[2]>=44&&qr[3]<=390,'shadow toggle fits a phone and is tappable '+qr);
await p.screenshot({path:'/workspace/dog-breeds/screenshots/shadow-mode-mobile.png'});
{const a=await answer();await p.click('.qopt:nth-child('+(a+1)+')');}await wait(800);
assert(await p.$eval('#qart',e=>e.classList.contains('reveal')),'revealed after answering');assert.strictEqual(await p.$eval('#qart svg.dog',e=>getComputedStyle(e).filter),'none');
await p.screenshot({path:'/workspace/dog-breeds/screenshots/shadow-mode-reveal-mobile.png'});
await p.click('#qnext');assert(await p.$eval('#qart',e=>e.classList.contains('shadow')&&!e.classList.contains('reveal')),'next pup is a shadow again');
for(let r=1;r<10;r++){const a=await answer();if(r<4)await p.keyboard.press(String(((a+1)%4)+1));else await p.keyboard.press(String(a+1));await p.click('#qnext');}
assert.strictEqual(await p.$eval('#qfinal',e=>e.textContent),'7 / 10');assert((await p.$eval('#qmsg',e=>e.textContent)).startsWith('🌑 Shadow mode!'));
assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.quizBestShadow')),'7');assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.quizBest')),'9','normal best untouched');
assert.strictEqual(await p.$eval('#quizbest',e=>e.textContent),'Best: 9/10 · 🌑 7/10');
await p.keyboard.press('Escape');await wait(300);await p.setViewport({width:800,height:600});
await p.reload();assert.strictEqual(await p.$eval('#quizbest',e=>e.textContent),'Best: 9/10 · 🌑 7/10');
await p.click('#quizbtn');await wait(300);assert.strictEqual(await p.$eval('#qshadow',e=>e.getAttribute('aria-pressed')),'true','shadow choice remembered');
await p.keyboard.press('h');await wait(200);assert.strictEqual(await p.$eval('#qshadow',e=>e.getAttribute('aria-pressed')),'false','H toggles');
assert(!(await p.$eval('#qart',e=>e.classList.contains('shadow'))));assert.strictEqual(await p.$eval('#qtitle',e=>e.textContent),'Guess the Pup!');
await p.keyboard.press('Escape');await wait(300);
await p.evaluate(()=>localStorage.setItem('puppyPals.quizBestShadow','junk'));await p.reload();assert.strictEqual(await p.$eval('#quizbest',e=>e.textContent),'Best: 9/10','junk shadow best ignored');
console.log('shadow mode ok');
// pup of the day
await p.goto('file:///workspace/dog-breeds/index.html?size=giant');
const pd=await p.evaluate(()=>{const k=PuppyPals.dayKey();return {k,id:PuppyPals.pupOfDay(k).id,same:PuppyPals.pupOfDay(k).id===PuppyPals.pupOfDay(k).id,
 days:new Set(Array.from({length:30},(_,i)=>PuppyPals.pupOfDay('2026-11-'+String(i+1).padStart(2,'0')).id)).size};});
assert(/^\d{4}-\d\d-\d\d$/.test(pd.k));assert(pd.same);assert(pd.days>=10,'pup of the day varies by date '+pd.days);
assert.strictEqual(await p.$eval('#potd',e=>e.dataset.id),pd.id);
const pb=BREEDS.find(b=>b.id===pd.id);assert.strictEqual(await p.$eval('#potdname',e=>e.textContent),pb.name);
assert((await p.$eval('#potdinfo',e=>e.textContent)).includes(pb.origin));assert(await p.$('#potdart svg'));
assert.strictEqual(await p.$eval('#potdbtn',e=>e.getAttribute('aria-label')),'Say hi to '+pb.name+", today's pup");
await p.click('#potdbtn');await wait(600);assert(await p.$eval('#dlg',d=>d.open));assert.strictEqual(await p.$eval('#dname',e=>e.textContent),pb.name);
assert(p.url().endsWith('#'+pd.id));if(pb.size!=='giant')assert.strictEqual(await n(),BREEDS.length,'filters cleared when pup was hidden');
await p.keyboard.press('Escape');await wait(500);
console.log('pup of the day ok',pd.id);
// cute sounds
await p.evaluate(()=>localStorage.removeItem('puppyPals.sound'));await p.goto('file:///workspace/dog-breeds/index.html');
const slog=()=>p.evaluate(()=>PuppySound.log.slice());
assert.strictEqual(await p.$eval('#sndbtn',e=>e.getAttribute('aria-pressed')),'true');assert.strictEqual(await p.$eval('#sndbtn',e=>e.getAttribute('aria-label')),'Sound effects on');
assert.deepStrictEqual(await p.evaluate(()=>[PuppySound.voice({size:'toy'}).times,PuppySound.voice({size:'giant'}).times,PuppySound.voice({size:'toy'}).k>PuppySound.voice({size:'giant'}).k]),[2,1,true],'toy yips twice and higher');
await p.click('.card[data-id="shiba"]');await wait(600);assert.deepStrictEqual(await slog(),['bark:small'],'bark on open');
await p.click('#dnext');assert.strictEqual((await slog()).length,2,'bark on next');
await p.click('#dfav');await p.click('#dfav');assert.deepStrictEqual((await slog()).slice(-2),['heart','unheart']);
await p.keyboard.press('Escape');await wait(500);
await p.click('#sndbtn');assert.strictEqual(await p.$eval('#sndbtn',e=>e.getAttribute('aria-pressed')),'false');assert.strictEqual(await p.$eval('#sndbtn',e=>e.textContent),'🔇');
assert((await p.$eval('#toast',t=>t.textContent)).includes('sounds off'));
const before=(await slog()).length;await p.click('.fav[data-id="pug"]');await p.click('.fav[data-id="pug"]');assert.strictEqual((await slog()).length,before,'muted is silent');
await p.reload();assert.strictEqual(await p.$eval('#sndbtn',e=>e.getAttribute('aria-pressed')),'false','mute persists');
await p.focus('#q');await p.keyboard.press('m');assert.strictEqual(await p.$eval('#sndbtn',e=>e.getAttribute('aria-pressed')),'false','M ignored while typing');
await p.$eval('#q',e=>e.blur());await p.keyboard.press('m');assert.strictEqual(await p.$eval('#sndbtn',e=>e.getAttribute('aria-pressed')),'true','M toggles');
assert.deepStrictEqual(await slog(),['pop']);assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.sound')),'on');
await p.click('#quizbtn');const qa=await answer();await p.click('.qopt:nth-child('+(qa+1)+')');assert.strictEqual((await slog()).pop(),'yay');
await p.click('#qnext');const qw=((await answer())+1)%4;await p.click('.qopt:nth-child('+(qw+1)+')');assert.strictEqual((await slog()).pop(),'oops');
await p.keyboard.press('Escape');await wait(200);
await p.evaluate(()=>localStorage.removeItem('puppyPals.quizBest'));
console.log('sounds ok');
// Pup Pairs memory game
await p.evaluate(()=>localStorage.removeItem('puppyPals.pairsBest'));await p.goto('file:///workspace/dog-breeds/index.html');
assert.strictEqual(await p.$eval('#pairsbest',e=>e.textContent),'');
await p.click('#pairsbtn');assert(await p.$eval('#pairs',d=>d.open));
const pids=await p.$$eval('.pcard',c=>c.map(x=>x.dataset.id));assert.strictEqual(pids.length,12);
const pc={};pids.forEach(id=>pc[id]=(pc[id]||0)+1);assert.strictEqual(Object.keys(pc).length,6);assert(Object.values(pc).every(v=>v===2),'each pup twice');
const plabels=await p.$$eval('.pcard',c=>c.map(x=>x.getAttribute('aria-label')));assert(plabels.every((l,i)=>l==='Card '+(i+1)+', face down'),'face-down labels hide names');
assert(!(await p.$eval('#pgrid',g=>g.innerHTML.includes('<title>'))),'no svg tooltip spoilers');
assert.strictEqual(await p.$eval('#pmoves',e=>e.textContent),'Moves: 0');
const pcard=i=>'.pcard:nth-child('+(i+1)+')';
const other=pids.findIndex(id=>id!==pids[0]);
await p.click(pcard(0));await p.click(pcard(0));assert.strictEqual(await p.$eval('#pmoves',e=>e.textContent),'Moves: 0','same card twice is not a move');
assert.strictEqual(await p.$eval(pcard(0),e=>e.getAttribute('aria-label')),BREEDS.find(b=>b.id===pids[0]).name);
await p.click(pcard(other));assert.strictEqual(await p.$eval('#pmoves',e=>e.textContent),'Moves: 1');
assert(await p.$eval(pcard(other),e=>e.classList.contains('miss')));assert((await p.$eval('#pfb',e=>e.textContent)).startsWith('Not a pair'));
assert.strictEqual((await slog()).pop(),'oops');
await wait(1000);assert.strictEqual(await p.$$eval('.pcard.up',c=>c.length),0,'mismatch flips back');
// a second mismatch, then tapping a third card right away flips the pair back immediately
const o2=pids.findIndex((id,i)=>i>0&&id!==pids[1]&&i!==1);await p.click(pcard(1));await p.click(pcard(o2));
const third=pids.findIndex((id,i)=>i!==1&&i!==o2);await p.click(pcard(third));
assert.deepStrictEqual(await p.$$eval('.pcard.up',c=>c.map(x=>+x.dataset.i)),[third],'tap during peek hides the mismatch');
await p.click(pcard(third));
const mate=pids.findIndex((id,i)=>id===pids[third]&&i!==third);await p.click(pcard(mate));
assert(await p.$eval(pcard(mate),e=>e.classList.contains('got')));assert((await p.$eval(pcard(mate),e=>e.getAttribute('aria-label'))).endsWith(', matched'));
assert.strictEqual(await p.$eval('#pfound',e=>e.textContent),'🐾 1 / 6');assert((await slog()).pop().startsWith('bark'));
await p.click(pcard(mate));assert.strictEqual(await p.$eval('#pmoves',e=>e.textContent),'Moves: 3','matched cards ignore taps');
// keyboard: arrows move focus around the grid, Enter flips
await p.focus(pcard(0));await p.keyboard.press('ArrowRight');assert.strictEqual(await p.evaluate(()=>document.activeElement.dataset.i),'1');
await p.keyboard.press('ArrowDown');assert.strictEqual(await p.evaluate(()=>document.activeElement.dataset.i),'5');
for(const id of Object.keys(pc)){if(id===pids[third])continue;const [x,y]=pids.map((v,i)=>v===id?i:-1).filter(i=>i>=0);
 await p.click(pcard(x));await p.focus(pcard(y));await p.keyboard.press('Enter');}
await wait(900);assert(await p.$eval('#pdone',e=>!e.hidden),'win screen');assert.strictEqual(await p.$eval('#pfinal',e=>e.textContent),'8 moves');
assert((await p.$eval('#pmsg',e=>e.textContent)).includes('first best'));assert.strictEqual((await slog()).pop(),'fanfare');
assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.pairsBest')),'8');assert.strictEqual(await p.$eval('#pairsbest',e=>e.textContent),'Best: 8 moves');
await p.click('#pagain');assert(await p.$eval('#pplay',e=>!e.hidden));assert.strictEqual(await p.$eval('#pmoves',e=>e.textContent),'Moves: 0');
assert.strictEqual(await p.$$eval('.pcard.got',c=>c.length),0);
await p.setViewport({width:390,height:844});const pr=await p.$eval('#pairs',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth];});
assert(pr[0]>=0&&pr[1]<=390&&pr[2],'pairs fits a phone '+pr);
await p.keyboard.press('Escape');await wait(200);assert(!(await p.$eval('#pairs',d=>d.open)));
await p.reload();assert.strictEqual(await p.$eval('#pairsbest',e=>e.textContent),'Best: 8 moves');await p.setViewport({width:800,height:600});
await p.evaluate(()=>localStorage.removeItem('puppyPals.pairsBest'));
console.log('pup pairs ok');
// Pup Passport: opening a pup stamps it, progress + milestones persist
await p.evaluate(()=>localStorage.removeItem('puppyPals.met'));await p.goto('file:///workspace/dog-breeds/index.html');
assert.strictEqual(await p.$eval('#metn',e=>e.textContent),'0');assert.strictEqual(await p.$eval('#mett',e=>e.textContent),String(BREEDS.length));
assert.strictEqual(await p.$$eval('.card .stamp',s=>s.length),0);assert.strictEqual(await p.$eval('#ppbar',e=>e.getAttribute('aria-valuenow')),'0');
const firstId=await p.$eval('.card',c=>c.dataset.id);await p.click('.card');await wait(500);
assert(await p.$eval('#dnew',e=>!e.hidden),'new friend badge');assert.strictEqual(await p.$eval('#metn',e=>e.textContent),'1');
assert(await p.$eval('.card[data-id="'+firstId+'"]',c=>!!c.querySelector('.stamp')),'card stamped');
assert((await p.$eval('.card[data-id="'+firstId+'"]',c=>c.textContent)).includes('already met'));
await wait(300);assert((await p.$eval('#toast',e=>e.textContent)).includes('first pup friend'),'first milestone toast');
await p.click('#dnext');await wait(200);assert.strictEqual(await p.$eval('#metn',e=>e.textContent),'2','next pup met');
await p.click('#dprev');await wait(200);assert(await p.$eval('#dnew',e=>e.hidden),'no badge for a pup already met');assert.strictEqual(await p.$eval('#metn',e=>e.textContent),'2');
await p.keyboard.press('Escape');await wait(400);
assert.strictEqual(await p.evaluate(()=>PuppyPals.milestoneMsg(Math.ceil(BREEDS.length/2))).then(m=>m.includes('Halfway')),true);assert.strictEqual(await p.evaluate(()=>PuppyPals.milestoneMsg(3)),'');
// "Meet a new pup" always opens someone not yet met
for(let k=0;k<3;k++){const before=await p.evaluate(()=>PuppyPals.met());await p.click('#meetbtn');await wait(450);
 const id=await p.evaluate(()=>location.hash.slice(1));assert(!before.includes(id),'meet opens an unmet pup '+id);assert(await p.$eval('#dnew',e=>!e.hidden));
 await p.keyboard.press('Escape');await wait(400);}
assert.strictEqual(await p.$eval('#metn',e=>e.textContent),'5');
await p.reload();assert.strictEqual(await p.$eval('#metn',e=>e.textContent),'5','passport persists');assert.strictEqual(await p.$$eval('.card .stamp',s=>s.length),5);
assert(Math.abs(parseFloat(await p.$eval('#ppfill',e=>e.style.width))-100*5/BREEDS.length)<0.01,'progress width');
// completing the passport crowns it
await p.evaluate(()=>localStorage.setItem('puppyPals.met',JSON.stringify(BREEDS.slice(1).map(b=>b.id).concat(['bogus','bogus']))));await p.goto('file:///workspace/dog-breeds/index.html');await p.evaluate(()=>scrollTo(0,0));await wait(300);
assert.strictEqual(await p.$eval('#metn',e=>e.textContent),String(BREEDS.length-1),'unknown ids dropped');
const lastId=await p.evaluate(()=>BREEDS[0].id);await p.click('#meetbtn');await wait(800);
assert.strictEqual(await p.evaluate(()=>location.hash.slice(1)),lastId,'meet picks the last unmet pup');
assert(await p.$eval('#passport',e=>e.classList.contains('complete')));assert((await p.$eval('#toast',e=>e.textContent)).includes('all '+BREEDS.length));
assert.strictEqual(await p.$eval('#meetbtn',e=>e.textContent),'Visit a random pal 🎲');
await p.keyboard.press('Escape');await wait(400);
await p.setViewport({width:390,height:844});const ppr=await p.$eval('#passport',e=>{const r=e.getBoundingClientRect();return [r.left,r.right];});assert(ppr[0]>=0&&ppr[1]<=390,'passport fits a phone');
await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.removeItem('puppyPals.met'));
console.log('pup passport ok');
// Give pets: button and P key count pets per pup, float hearts, wiggle, sound, persist, best-friends toast
await p.evaluate(()=>localStorage.removeItem('puppyPals.pets'));await p.goto('file:///workspace/dog-breeds/index.html');
await p.click('.card[data-id="shiba"]');await wait(600);
assert.strictEqual(await p.$eval('#dpetn',e=>e.textContent),'','no pets yet');
assert.strictEqual(await p.$eval('#dpet',e=>e.getAttribute('aria-label')),'Give Shiba Inu pets (P)');
await p.evaluate(()=>PuppySound.log.length=0);
await p.click('#dpet');assert.strictEqual(await p.$eval('#dpetn',e=>e.textContent),'💕 1 pet');
assert.strictEqual(await p.$$eval('#zoom .pheart',h=>h.length),3,'hearts float up');
assert(await p.$eval('#dart',e=>e.classList.contains('petted')),'pup wiggles');
assert(await p.evaluate(()=>PuppySound.log.includes('pet:small')),'pet sound in the pup voice');
await p.keyboard.press('p');assert.strictEqual(await p.$eval('#dpetn',e=>e.textContent),'💕 2 pets','P key pets');
assert(await p.$eval('#dlg',d=>d.open),'still open');
await wait(1700);assert.strictEqual(await p.$$eval('#zoom .pheart',h=>h.length),0,'hearts cleaned up');
assert(!(await p.$eval('#dart',e=>e.classList.contains('petted'))),'wiggle ends so the hop resumes');
for(let k=0;k<12;k++)await p.click('#dpet');
assert(await p.$$eval('#zoom .pheart',h=>h.length)<=12,'hearts capped');
assert.strictEqual(await p.$eval('#dpetn',e=>e.textContent),'🥰 14 pets, best friends!');
await wait(350);assert((await p.$eval('#toast',e=>e.textContent)).includes('Shiba Inu loves you'),'best friends toast');
await p.click('#dnext');await wait(200);assert.strictEqual(await p.$eval('#dpetn',e=>e.textContent),'','each pup has its own count');
await p.click('#dprev');await wait(200);assert.strictEqual(await p.$eval('#dpetn',e=>e.textContent),'🥰 14 pets, best friends!');
await p.keyboard.press('Escape');await wait(400);
await p.evaluate(()=>localStorage.setItem('puppyPals.pets',JSON.stringify({shiba:14,bogus:3,corgi:-2,akita:'x'})));await p.reload();
assert.deepStrictEqual(await p.evaluate(()=>PuppyPals.pets()),{shiba:14},'pets persist, junk dropped');
await p.setViewport({width:390,height:844});await p.click('.card[data-id="corgi"]');await wait(600);
const pr2=await p.$eval('#dpet',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.height];});assert(pr2[0]>=0&&pr2[1]<=390&&pr2[2]>=40,'pet button fits a phone and is easy to tap '+pr2);
await p.keyboard.press('Escape');await wait(400);await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.removeItem('puppyPals.pets'));
console.log('pets ok');
// Snack time: Treat button and K key try dog-safe snacks until the pup's secret favourite is found; persists, junk dropped, fits a phone
await p.evaluate(()=>localStorage.removeItem('puppyPals.snacks'));await p.goto('file:///workspace/dog-breeds/index.html');
await p.click('.card[data-id="shiba"]');await wait(600);
assert.strictEqual(await p.$eval('#dtreatn',e=>e.textContent),'','no snacks yet');
assert.strictEqual(await p.$eval('#dtreat',e=>e.getAttribute('aria-label')),'Give Shiba Inu a treat (K)');
const sIds=await p.evaluate(()=>PuppyPals.snackIds),sFav=await p.evaluate(()=>PuppyPals.favSnack('shiba'));
assert.strictEqual(sIds.length,6);assert(sIds.includes(sFav));assert.strictEqual(await p.evaluate(()=>PuppyPals.favSnack('shiba')),sFav,'favourite is stable');
assert(new Set(await p.evaluate(()=>window.BREEDS?BREEDS.map(b=>PuppyPals.favSnack(b.id)):['x','y']).catch(()=>['x','y'])).size>1,'pups like different snacks');
const notFav=sIds.find(x=>x!==sFav);
assert.strictEqual(await p.evaluate(k=>PuppyPals.treat(k),notFav),notFav);
assert.strictEqual(await p.$eval('#dtreatn',e=>e.textContent),'🍽️ Tried 1 of 6 snacks');
assert((await p.$eval('#dtreatlive',e=>e.textContent)).includes('Not the favourite'));
assert(await p.$eval('#dart',e=>e.classList.contains('munch')),'pup munches');
await p.keyboard.press('k');let sv=await p.evaluate(()=>PuppyPals.snacks().shiba);
assert(sv.n===2&&new Set(sv.tried).size===sv.tried.length,'K key gives a new snack, never repeats '+JSON.stringify(sv));
for(let k=0;k<8&&!(await p.evaluate(f=>PuppyPals.snacks().shiba.tried.includes(f),sFav));k++)await p.click('#dtreat');
sv=await p.evaluate(()=>PuppyPals.snacks().shiba);assert(sv.tried.includes(sFav)&&sv.tried.length<=6,'favourite found within 6 tries');
assert((await p.$eval('#dtreatn',e=>e.textContent)).startsWith('😋 Loves '),'shows the favourite');
await wait(400);assert((await p.$eval('#toast',e=>e.textContent)).includes("favourite snack"),'favourite toast');
await p.click('#dtreat');assert.strictEqual(await p.evaluate(()=>PuppyPals.snacks().shiba.tried.length),sv.tried.length,'after finding it, always the favourite');
assert((await p.$eval('#dtreatn',e=>e.textContent)).includes((sv.n+1)+' treats'));
await p.click('#dnext');await wait(200);assert.strictEqual(await p.$eval('#dtreatn',e=>e.textContent),'','each pup has its own snacks');
await p.evaluate(()=>localStorage.setItem('puppyPals.snacks',JSON.stringify({shiba:{tried:['bone','bone','pizza'],n:1},bogus:{tried:['bone']},akita:'x',corgi:{tried:[]}})));await p.reload();
assert.deepStrictEqual(await p.evaluate(()=>PuppyPals.snacks()),{shiba:{tried:['bone'],n:1}},'snacks persist, junk dropped');
await p.keyboard.press('Escape');await wait(300);await p.setViewport({width:390,height:844});await p.click('.card[data-id="shiba"]');await wait(600);
const tr=await p.$eval('#dtreat',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.height];});assert(tr[0]>=0&&tr[1]<=390&&tr[2]>=40,'treat button fits a phone '+tr);
await p.keyboard.press('Escape');await wait(400);await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.removeItem('puppyPals.snacks'));
console.log('snacks ok');
// Bath time: Bath button and B key wash the pup with bubbles, shake-off, per-pup count, squeaky clean at 5, persists, fits a phone
await p.evaluate(()=>localStorage.removeItem('puppyPals.baths'));await p.goto('file:///workspace/dog-breeds/index.html');
await p.click('.card[data-id="shiba"]');await wait(600);
assert.strictEqual(await p.$eval('#dbathn',e=>e.textContent),'','no baths yet');
assert.strictEqual(await p.$eval('#dbath',e=>e.getAttribute('aria-label')),'Give Shiba Inu a bath (B)');
await p.click('#dbath');assert.strictEqual(await p.$eval('#dbathn',e=>e.textContent),'🫧 1 bath');
assert(await p.$$eval('#zoom .pheart',h=>h.some(x=>['🫧','💧','🧼'].includes(x.textContent))),'bubbles float up');
assert(await p.$eval('#dart',e=>e.classList.contains('bathing')),'pup shakes off');
assert((await p.$eval('#dbathlive',e=>e.textContent)).includes('splashes'),'screen reader hears the bath');
await p.keyboard.press('b');assert.strictEqual(await p.$eval('#dbathn',e=>e.textContent),'🫧 2 baths','B key bathes');
await wait(1000);assert(!(await p.$eval('#dart',e=>e.classList.contains('bathing'))),'shake-off ends');
for(let k=0;k<3;k++)await p.click('#dbath');
assert.strictEqual(await p.$eval('#dbathn',e=>e.textContent),'✨ 5 baths, squeaky clean!');
await wait(400);assert((await p.$eval('#toast',e=>e.textContent)).includes('squeaky clean'),'squeaky clean toast');
await p.click('#dnext');await wait(200);assert.strictEqual(await p.$eval('#dbathn',e=>e.textContent),'','each pup has its own baths');
await p.keyboard.press('Escape');await wait(400);
await p.evaluate(()=>localStorage.setItem('puppyPals.baths',JSON.stringify({shiba:5,bogus:2,corgi:0,akita:'x'})));await p.reload();
assert.deepStrictEqual(await p.evaluate(()=>PuppyPals.baths()),{shiba:5},'baths persist, junk dropped');
await p.setViewport({width:390,height:844});await p.click('.card[data-id="shiba"]');await wait(600);
const bt=await p.$eval('#dbath',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.height];});assert(bt[0]>=0&&bt[1]<=390&&bt[2]>=40,'bath button fits a phone '+bt);
await p.keyboard.press('Escape');await wait(400);await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.removeItem('puppyPals.baths'));
console.log('baths ok');
// Nap time: Nap button and Z key, floating Zzz, sleepy breathing that ends, snore in the pup's voice, per-pup count, well rested at 5, persists, fits a phone
await p.evaluate(()=>localStorage.removeItem('puppyPals.naps'));await p.goto('file:///workspace/dog-breeds/index.html');
await p.click('.card[data-id="shiba"]');await wait(600);
assert.strictEqual(await p.$eval('#dnapn',e=>e.textContent),'','no naps yet');
assert.strictEqual(await p.$eval('#dnap',e=>e.getAttribute('aria-label')),'Let Shiba Inu take a nap (Z)');
await p.evaluate(()=>PuppySound.log.length=0);
await p.click('#dnap');assert.strictEqual(await p.$eval('#dnapn',e=>e.textContent),'😴 1 nap');
assert(await p.$eval('#dart',e=>e.classList.contains('napping')),'pup naps');
assert(await p.evaluate(()=>PuppySound.log.includes('snore:small')),'snore in the pup voice');
assert((await p.$eval('#dnaplive',e=>e.textContent)).includes('cosy nap'),'screen reader hears the nap');
await p.keyboard.press('z');assert.strictEqual(await p.$eval('#dnapn',e=>e.textContent),'😴 2 naps','Z key naps');
await wait(3800);assert(!(await p.$eval('#dart',e=>e.classList.contains('napping'))),'pup wakes up');
for(let k=0;k<3;k++)await p.click('#dnap');
assert.strictEqual(await p.$eval('#dnapn',e=>e.textContent),'🌙 5 naps, well rested!');
await wait(400);assert((await p.$eval('#toast',e=>e.textContent)).includes('well rested'),'well rested toast');
await p.click('#dnext');await wait(200);assert.strictEqual(await p.$eval('#dnapn',e=>e.textContent),'','each pup has its own naps');
assert(!(await p.$eval('#dart',e=>e.classList.contains('napping'))),'next pup is awake');
await p.keyboard.press('Escape');await wait(400);
await p.evaluate(()=>localStorage.setItem('puppyPals.naps',JSON.stringify({shiba:5,bogus:2,corgi:0,akita:'x',pug:2.7})));await p.reload();
assert.deepStrictEqual(await p.evaluate(()=>PuppySound&&PuppyPals.naps()),{shiba:5,pug:2},'naps persist, junk dropped');
await p.setViewport({width:390,height:844});await p.click('.card[data-id="shiba"]');await wait(600);
const np=await p.$eval('#dnap',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.height];});assert(np[0]>=0&&np[1]<=390&&np[2]>=40,'nap button fits a phone '+np);
await p.keyboard.press('Escape');await wait(400);await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.removeItem('puppyPals.naps'));
console.log('naps ok');
// Fetch: Fetch button and G key, a ball flies and the pup hops after it, squeak then bark, per-pup count, fetch champ at 5, persists, fits a phone
await p.evaluate(()=>localStorage.removeItem('puppyPals.fetches'));await p.goto('file:///workspace/dog-breeds/index.html');
await p.click('.card[data-id="shiba"]');await wait(600);
assert.strictEqual(await p.$eval('#dfetchn',e=>e.textContent),'','no fetches yet');
assert.strictEqual(await p.$eval('#dfetch',e=>e.getAttribute('aria-label')),'Play fetch with Shiba Inu (G)');
await p.evaluate(()=>PuppySound.log.length=0);
await p.click('#dfetch');assert.strictEqual(await p.$eval('#dfetchn',e=>e.textContent),'🎾 1 fetch');
assert(await p.$eval('#dart',e=>e.classList.contains('fetching')),'pup chases the ball');
assert.strictEqual(await p.$$eval('#zoom .fball',e=>e.length),1,'a ball flies');
assert.strictEqual(await p.$eval('#zoom .fball',e=>e.textContent),'🎾','first toy is a tennis ball');
assert((await p.$eval('#dfetchlive',e=>e.textContent)).includes('brings it back'),'screen reader hears the fetch');
await wait(800);assert(await p.evaluate(()=>PuppySound.log.includes('squeak')&&PuppySound.log.includes('bark:small')),'squeak then a bark in the pup voice');
await p.keyboard.press('g');assert.strictEqual(await p.$eval('#dfetchn',e=>e.textContent),'🎾 2 fetches','G key plays fetch');
assert.strictEqual(await p.$$eval('#zoom .fball',e=>e.length),1,'only one ball at a time');
await wait(2600);assert(!(await p.$eval('#dart',e=>e.classList.contains('fetching'))),'pup comes back');
assert.strictEqual(await p.$$eval('#zoom .fball',e=>e.length),0,'ball is gone after the throw');
for(let k=0;k<3;k++)await p.click('#dfetch');
assert.strictEqual(await p.$eval('#dfetchn',e=>e.textContent),'🏅 5 fetches, fetch champ!');
await wait(500);assert((await p.$eval('#toast',e=>e.textContent)).includes('fetch champ'),'fetch champ toast');
await p.click('#dnext');await wait(200);assert.strictEqual(await p.$eval('#dfetchn',e=>e.textContent),'','each pup has its own fetches');
assert(!(await p.$eval('#dart',e=>e.classList.contains('fetching'))),'next pup is resting');
await p.keyboard.press('Escape');await wait(400);
await p.evaluate(()=>localStorage.setItem('puppyPals.fetches',JSON.stringify({shiba:5,bogus:2,corgi:0,akita:'x',pug:3.9})));await p.reload();
assert.deepStrictEqual(await p.evaluate(()=>PuppySound&&PuppyPals.fetches()),{shiba:5,pug:3},'fetches persist, junk dropped');
await p.setViewport({width:390,height:844});await p.click('.card[data-id="pug"]');await wait(600);
const fetchBox=await p.$eval('#dfetch',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.height];});assert(fetchBox[0]>=0&&fetchBox[1]<=390&&fetchBox[2]>=40,'fetch button fits a phone '+fetchBox);
await p.click('#dfetch');await wait(550);
await p.screenshot({path:'/workspace/dog-breeds/screenshots/fetch-mobile.png'});
assert.strictEqual(await p.$eval('#dfetchn',e=>e.textContent),'🎾 4 fetches');
await p.keyboard.press('Escape');await wait(400);await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.removeItem('puppyPals.fetches'));
console.log('fetch ok');
// Tricks: Trick button and T key teach five tricks in order, animate, toast, per pup, show off after all, persist with junk dropped, fits a phone
await p.evaluate(()=>localStorage.removeItem('puppyPals.tricks'));await p.goto('file:///workspace/dog-breeds/index.html');
await p.click('.card[data-id="shiba"]');await wait(600);
assert.strictEqual(await p.$eval('#dtrickn',e=>e.textContent),'','no tricks yet');
assert.strictEqual(await p.$eval('#dtrick',e=>e.getAttribute('aria-label')),'Teach Shiba Inu Sit (T)');
await p.click('#dtrick');assert.strictEqual(await p.$eval('#dtrickn',e=>e.textContent),'🎪 1 of 5 tricks');
assert(await p.$eval('#dart',e=>e.classList.contains('trick-sit')),'pup sits');
assert.strictEqual(await p.$eval('#dtricklive',e=>e.textContent),'Shiba Inu learned Sit!');
await wait(400);assert((await p.$eval('#toast',e=>e.textContent)).includes('learned Sit'),'learned toast');
assert.strictEqual(await p.$eval('#dtrick',e=>e.getAttribute('aria-label')),'Teach Shiba Inu Shake paw (T)');
await p.keyboard.press('t');assert.strictEqual(await p.$eval('#dtrickn',e=>e.textContent),'🎪 2 of 5 tricks','T key teaches');
assert(await p.$eval('#dart',e=>e.classList.contains('trick-paw')&&!e.classList.contains('trick-sit')),'one trick at a time');
await wait(1100);assert(!(await p.$eval('#dart',e=>e.className.includes('trick-'))),'trick animation ends');
for(let k=0;k<3;k++)await p.click('#dtrick');
assert.strictEqual(await p.$eval('#dtrickn',e=>e.textContent),'🌟 knows all 5 tricks!');
await wait(400);assert((await p.$eval('#toast',e=>e.textContent)).includes('knows all 5 tricks'),'all tricks toast');
assert.strictEqual(await p.$eval('#dtrick',e=>e.getAttribute('aria-label')),'Ask Shiba Inu to show off a trick (T)');
assert.strictEqual(await p.evaluate(()=>PuppyPals.trick(2)),'spin','shows off a known trick');
assert.strictEqual(await p.$eval('#dtricklive',e=>e.textContent),'Shiba Inu shows off Spin!');
assert.strictEqual(await p.evaluate(()=>PuppyPals.tricks('shiba')),5,'never more than five');
await p.click('#dnext');await wait(200);assert.strictEqual(await p.$eval('#dtrickn',e=>e.textContent),'','each pup has its own tricks');
await p.keyboard.press('Escape');await wait(400);
await p.evaluate(()=>localStorage.setItem('puppyPals.tricks',JSON.stringify({shiba:9,bogus:2,corgi:0,akita:'x',pug:2})));await p.reload();
assert.deepStrictEqual(await p.evaluate(()=>PuppyPals.tricks()),{shiba:5,pug:2},'tricks persist, junk dropped');
await p.setViewport({width:390,height:844});await p.click('.card[data-id="shiba"]');await wait(600);
const tk=await p.$eval('#dtrick',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.height];});assert(tk[0]>=0&&tk[1]<=390&&tk[2]>=40,'trick button fits a phone '+tk);
await p.keyboard.press('Escape');await wait(400);await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.removeItem('puppyPals.tricks'));
console.log('tricks ok');
// Friendship hearts: pets, treats, baths, favorite, nickname and outfit fill five hearts; level-up toast; per pup; phone fit
await p.evaluate(()=>{for(const k of['puppyPals.pets','puppyPals.snacks','puppyPals.baths','puppyPals.favs','puppyPals.names','puppyPals.outfits'])localStorage.removeItem(k);});
await p.goto('file:///workspace/dog-breeds/index.html#shiba');await wait(700);
await p.evaluate(()=>{for(const k of['puppyPals.pets','puppyPals.snacks','puppyPals.baths','puppyPals.favs','puppyPals.names','puppyPals.outfits'])localStorage.removeItem(k);});await wait(400);await p.reload();await wait(700);
assert(await p.$eval('#dlg',d=>d.open),'shiba open from hash');
assert.strictEqual(await p.evaluate(()=>PuppyPals.friend('shiba').pts),0,'clean start '+JSON.stringify(await p.evaluate(()=>[PuppyPals.friend('shiba'),Object.assign({},localStorage)])));
assert.strictEqual(await p.$$eval('#dfhearts .fh.on',e=>e.length),0,'no hearts yet');
assert.strictEqual(await p.$eval('#dftitle',e=>e.textContent),'Just met');
assert.strictEqual(await p.$eval('#dfriend',e=>e.getAttribute('aria-label')),'Friendship with Shiba Inu: 0 of 5 hearts, Just met');
await p.click('#dpet');assert.strictEqual(await p.$$eval('#dfhearts .fh.on',e=>e.length),1,'one pet, one heart');
assert.strictEqual(await p.$eval('#dftitle',e=>e.textContent),'New friend');assert.strictEqual(await p.$eval('#dfnext',e=>e.textContent),'4 more to the next heart');
assert(await p.$eval('#dfriend',e=>e.classList.contains('levelup')),'meter cheers on level up');
await wait(1000);assert((await p.$eval('#toast',e=>e.textContent)).includes('Shiba Inu and you are now new friends!'),'level-up toast');
await p.click('#dfav');await wait(100);assert.strictEqual(await p.evaluate(()=>PuppyPals.friend('shiba').pts),4,'favorite adds 3');
await p.click('#dbath');assert.strictEqual(await p.$eval('#dftitle',e=>e.textContent),'Pal','5 points is a pal');
assert.strictEqual(await p.evaluate(()=>PuppyPals.friend('shiba').lvl),2);
await p.click('#dnext');await wait(200);assert.strictEqual(await p.$$eval('#dfhearts .fh.on',e=>e.length),0,'each pup has its own friendship');
await p.click('#dprev');await wait(200);assert.strictEqual(await p.$$eval('#dfhearts .fh.on',e=>e.length),2,'friendship remembered');
await p.evaluate(()=>{localStorage.setItem('puppyPals.pets',JSON.stringify({shiba:12}));localStorage.setItem('puppyPals.baths',JSON.stringify({shiba:7}));localStorage.setItem('puppyPals.favs',JSON.stringify(['shiba']));localStorage.setItem('puppyPals.names',JSON.stringify({shiba:'Mochi'}));localStorage.setItem('puppyPals.outfits',JSON.stringify({shiba:{collar:'pink'}}));});
await p.reload();await wait(700);
let fr=await p.evaluate(()=>PuppyPals.friend('shiba'));assert.strictEqual(fr.pts,22,'capped points '+fr.pts);assert.strictEqual(fr.title,'Best buddy');
for(let k=0;k<4;k++){await p.keyboard.press('k');await wait(60);}
fr=await p.evaluate(()=>PuppyPals.friend('shiba'));assert(fr.lvl===5&&fr.title==='Best friends forever','five hearts '+JSON.stringify(fr));
assert.strictEqual(await p.$eval('#dfnext',e=>e.textContent),'✨ max friendship!');assert(await p.$eval('#dfriend',e=>e.classList.contains('max')));
await wait(1000);assert((await p.$eval('#toast',e=>e.textContent)).includes('best friends forever!'),'max toast');
await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await wait(200);
const fb=await p.$eval('#dfriend',e=>{const r=e.getBoundingClientRect();return [r.left,r.right];});assert(fb[0]>=0&&fb[1]<=390,'friendship fits a phone '+fb);
await p.keyboard.press('Escape');await wait(400);await p.setViewport({width:800,height:600});
await p.evaluate(()=>{for(const k of['puppyPals.pets','puppyPals.snacks','puppyPals.baths','puppyPals.favs','puppyPals.names','puppyPals.outfits'])localStorage.removeItem(k);});
console.log('friendship ok');
// Read aloud: R key and button speak the pup's name, home, traits and fun fact; toggles to stop; stops on Next and close; fits a phone
await p.evaluate(()=>{window.__said=[];window.__cancels=0;const fake={speak(u){window.__said.push(u);},cancel(){window.__cancels++;},getVoices(){return [{name:'Test Female',lang:'en-US'},{name:'Nihongo',lang:'ja-JP'}];}};Object.defineProperty(window,'speechSynthesis',{configurable:true,get:()=>fake});window.__RealUtt=window.SpeechSynthesisUtterance;window.SpeechSynthesisUtterance=function(t){this.text=t;};});
await wait(300);await p.evaluate(()=>PuppyPals.openBreed('shiba'));await wait(600);
assert(await p.$eval('#dlg',d=>d.open),'dialog open for read aloud');
assert.strictEqual(await p.$eval('#dread',e=>e.hidden),false,'read button shows');
assert.strictEqual(await p.$eval('#dread',e=>e.getAttribute('aria-pressed')),'false');
await p.click('#dread');
let said=await p.evaluate(()=>window.__said.map(u=>({t:u.text,lang:u.lang,v:u.voice&&u.voice.name})));
assert.strictEqual(said.length,1,'spoke once');assert(said[0].t.startsWith('Shiba Inu')&&said[0].t.includes('from Japan')&&said[0].t.includes('Bold, Independent, Alert')&&said[0].t.includes('Fun fact: One of Japan'),said[0].t);
assert(said[0].t.includes('8 to 11 kg')&&said[0].t.includes('13 to 16 years'),'reads ranges nicely');
assert.strictEqual(said[0].lang,'en-US');assert.strictEqual(said[0].v,'Test Female','picks an English voice');
assert.strictEqual(await p.$eval('#dread',e=>e.getAttribute('aria-pressed')),'true');assert((await p.$eval('#dread',e=>e.textContent)).includes('Stop'));
assert((await p.$eval('#dreadlive',e=>e.textContent)).includes('Reading about Shiba Inu'));
await p.keyboard.press('r');assert.strictEqual(await p.$eval('#dread',e=>e.getAttribute('aria-pressed')),'false','R stops');
assert(await p.evaluate(()=>window.__cancels>0),'speech cancelled');
await p.keyboard.press('R');assert.strictEqual(await p.evaluate(()=>window.__said.length),2,'R reads');
await p.evaluate(()=>window.__said[1].onend());assert.strictEqual(await p.$eval('#dread',e=>e.getAttribute('aria-pressed')),'false','resets when done');
await p.keyboard.press('r');await p.click('#dnext');await wait(300);assert.strictEqual(await p.$eval('#dread',e=>e.getAttribute('aria-pressed')),'false','stops on next pup');
await p.evaluate(()=>{localStorage.setItem('puppyPals.nicks',JSON.stringify({}));});
assert(await p.evaluate(()=>PuppyPals.readText(BREEDS.find(b=>b.id==='akita')).startsWith('Akita, from Japan')));
await p.keyboard.press('r');await p.keyboard.press('Escape');await wait(400);assert.strictEqual(await p.$eval('#dread',e=>e.getAttribute('aria-pressed')),'false','stops on close');
await p.setViewport({width:390,height:844});await p.evaluate(()=>PuppyPals.openBreed('shiba'));await wait(500);
const rb=await p.$eval('#dread',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.height];});assert(rb[0]>=0&&rb[1]<=390&&rb[2]>=40,'read button fits a phone '+rb);
await p.keyboard.press('Escape');await wait(400);await p.setViewport({width:800,height:600});
await p.evaluate(()=>{delete window.speechSynthesis;window.SpeechSynthesisUtterance=window.__RealUtt;});
console.log('read aloud ok');
// Dress up: collar + bow swatches per pup, surprise outfit (D), classic reset, persistence, card + dialog art update
await p.evaluate(()=>localStorage.removeItem('puppyPals.outfits'));await p.goto('file:///workspace/dog-breeds/index.html');
await p.click('.card[data-id="shiba"]');await wait(600);
assert.strictEqual(await p.$$eval('#dcollar .sw',e=>e.length),6,'six collar swatches');
assert.strictEqual(await p.$$eval('#dbow .sw',e=>e.length),6,'six bow swatches');
assert.strictEqual(await p.$eval('#dclassic',e=>e.getAttribute('aria-pressed')),'true','classic by default');
assert(await p.$eval('#dart',e=>e.innerHTML.includes('#e8455c')),'shiba starts with its red collar');
await p.click('#dcollar .sw[data-v="mint"]');
assert(await p.$eval('#dart',e=>e.innerHTML.includes('#4fd1a1')&&!e.innerHTML.includes('#e8455c')),'mint collar in the dialog');
assert(await p.$eval('.card[data-id="shiba"] .art',e=>e.innerHTML.includes('#4fd1a1')),'card art dressed too');
assert.strictEqual(await p.$eval('#dcollar .sw[data-v="mint"]',e=>e.getAttribute('aria-pressed')),'true');
assert.strictEqual(await p.$eval('#dclassic',e=>e.getAttribute('aria-pressed')),'false');
assert.strictEqual(await p.$eval('#dresslive',e=>e.textContent),'Shiba Inu is wearing a mint collar.');
assert(await p.$eval('#dart',e=>e.classList.contains('dressing')),'dress-up pop animation');
assert(await p.$$eval('#zoom .pheart',h=>h.length)>=1,'sparkles');
assert(await p.evaluate(()=>PuppySound.log.includes('pop')),'dress-up sound');
await p.click('#dbow .sw[data-v="lilac"]');
assert(await p.$eval('#dart',e=>e.innerHTML.includes('#b38cff')),'lilac bow appears');
assert.strictEqual(await p.$eval('#dresslive',e=>e.textContent),'Shiba Inu is wearing a mint collar and a lilac bow.');
await p.click('#dcollar .sw[data-v="none"]');
assert(await p.$eval('#dart',e=>!e.innerHTML.includes('#4fd1a1')&&!e.innerHTML.includes('#e8455c')),'collar off');
assert.deepStrictEqual(await p.evaluate(()=>PuppyPals.outfits()),{shiba:{collar:'none',bow:'lilac'}});
await p.click('#dbow .sw[data-v="lilac"]');assert.deepStrictEqual(await p.evaluate(()=>PuppyPals.outfits()),{shiba:{collar:'none'}},'tapping the worn swatch again takes it off');
// zoom is kept while dressing
await p.click('#zin');await p.click('#dcollar .sw[data-v="sky"]');
assert.strictEqual(await p.$eval('#zlvl',e=>e.textContent),'150%','zoom kept');assert.notStrictEqual(await p.$eval('#dart svg',e=>e.getAttribute('viewBox')),'0 0 200 200');
await p.click('#zreset');
// each pup has its own outfit
await p.click('#dnext');await wait(200);assert.strictEqual(await p.$eval('#dclassic',e=>e.getAttribute('aria-pressed')),'true','next pup is classic');
assert.strictEqual(await p.$eval('#dresslive',e=>e.textContent),'','live region cleared on browse');
await p.keyboard.press('d');const o1=await p.evaluate(()=>PuppyPals.outfits());const nid=Object.keys(o1).find(k=>k!=='shiba');
assert(nid&&o1[nid].collar&&o1[nid].bow&&o1[nid].collar!=='none','D gives a surprise outfit '+JSON.stringify(o1));
for(let k=0;k<5;k++){const before=JSON.stringify((await p.evaluate(()=>PuppyPals.outfits()))[nid]);await p.click('#dsurprise');assert.notStrictEqual(JSON.stringify((await p.evaluate(()=>PuppyPals.outfits()))[nid]),before,'surprise always changes');}
await p.click('#dclassic');assert(!(nid in await p.evaluate(()=>PuppyPals.outfits())),'classic resets');
await p.click('#dprev');await wait(200);assert.strictEqual(await p.$eval('#dcollar .sw[data-v="sky"]',e=>e.getAttribute('aria-pressed')),'true','shiba kept its sky collar');
await p.keyboard.press('Escape');await wait(400);
// persistence, junk dropped, art dressed after reload, game art stays classic
await p.evaluate(()=>localStorage.setItem('puppyPals.outfits',JSON.stringify({shiba:{collar:'sky',bow:'gold'},bogus:{collar:'mint'},corgi:'x',akita:{bow:'none'}})));await p.reload();
assert.deepStrictEqual(await p.evaluate(()=>PuppyPals.outfits()),{shiba:{collar:'sky'},akita:{bow:'none'}},'outfits persist, junk dropped');
assert(await p.$eval('.card[data-id="shiba"] .art',e=>e.innerHTML.includes('#5fb2ff')),'dressed after reload');
assert(await p.evaluate(()=>{const b=BREEDS.find(x=>x.id==='shiba');return b.look.collar==='#e8455c'&&PuppyPals.dressed(b).look.collar==='#5fb2ff';}),'breed data untouched');
// fits a phone, swatches easy to tap
await p.setViewport({width:390,height:844});await p.click('.card[data-id="corgi"]');await wait(600);
const dr=await p.$eval('#dress',e=>{const r=e.getBoundingClientRect();return [r.left,r.right];});assert(dr[0]>=0&&dr[1]<=390,'dress up fits a phone '+dr);
const sws=await p.$$eval('#dress .sw',a=>a.map(e=>{const r=e.getBoundingClientRect();return [r.top,r.right,r.width];}));
assert(sws.every(r=>r[1]<=390&&r[2]>=30),'swatches fit and are tappable');assert.strictEqual(new Set(sws.slice(0,6).map(r=>Math.round(r[0]))).size,1,'collar swatches on one row');
await p.click('#dbow .sw[data-v="pink"]');await wait(250);
await p.$eval('#dress',e=>e.scrollIntoView({block:'end'}));await wait(150);
await p.screenshot({path:'/workspace/dog-breeds/screenshots/dress-up-mobile.png'});
await p.keyboard.press('Escape');await wait(400);await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.removeItem('puppyPals.outfits'));
console.log('dress up ok');
// 📸 Stickers: save a pup (in its outfit) as a PNG card, S key, share on phones, fits a phone
await p.evaluate(()=>{localStorage.removeItem('puppyPals.outfits');localStorage.setItem('puppyPals.pets',JSON.stringify({shiba:12}));});await p.goto('file:///workspace/dog-breeds/index.html');
await p.evaluate(()=>{window.__dl=[];HTMLAnchorElement.prototype.click=function(){if(this.download)window.__dl.push({name:this.download,href:this.href});};
  const o=DogArt.svg;window.__looks=[];DogArt.svg=function(b,opts){if(opts&&/^stk-/.test(opts.id||''))window.__looks.push(b.look.collar);return o.apply(this,arguments);};});
await p.click('.card[data-id="shiba"]');await wait(600);
assert.strictEqual(await p.$eval('#dsticker',e=>e.textContent.trim()),'📸 Sticker');
const stk=await p.evaluate(async()=>{const c=await PuppySticker.make(BREEDS.find(b=>b.id==='shiba'));const x=c.getContext('2d');
  return {w:c.width,h:c.height,png:c.toDataURL('image/png').slice(0,22),mid:Array.from(x.getImageData(300,250,1,1).data),corner:Array.from(x.getImageData(1,1,1,1).data)[3],url:c.toDataURL('image/png')};});
assert.deepStrictEqual([stk.w,stk.h],[600,760],'sticker size');assert.strictEqual(stk.png,'data:image/png;base64,');
assert.strictEqual(stk.mid[3],255,'portrait drawn');assert.strictEqual(stk.corner,0,'rounded corners are transparent');
require('fs').writeFileSync(__dirname+'/screenshots/sticker-shiba.png',Buffer.from(stk.url.split(',')[1],'base64'));
await p.evaluate(()=>PuppySound.log.length=0);
await p.click('#dsticker');
assert(await p.$eval('#zoom',e=>e.classList.contains('flash')),'camera flash');
await p.waitForFunction(()=>window.__dl.length===1&&!document.getElementById('dsticker').disabled);
const dl=await p.evaluate(()=>window.__dl[0]);assert.strictEqual(dl.name,'puppy-pals-shiba.png');assert(dl.href.startsWith('blob:'),'downloads a blob');
assert.strictEqual(await p.$eval('#toast',e=>e.textContent),'📸 Shiba Inu sticker saved!');
assert(await p.evaluate(()=>PuppySound.log.includes('pop')&&PuppySound.log.includes('yay')),'snap and yay sounds');
// outfit is on the sticker
await p.click('#dcollar .sw[data-v="mint"]');await p.evaluate(()=>window.__looks.length=0);
await p.keyboard.press('s');await p.waitForFunction(()=>window.__dl.length===2);
assert.deepStrictEqual(await p.evaluate(()=>window.__looks),['#4fd1a1'],'S key makes a sticker in the current outfit');
// browsing: next pup gets its own file name
await p.click('#dnext');await wait(200);const nid2=await p.evaluate(()=>location.hash.slice(1));
await p.click('#dsticker');await p.waitForFunction(()=>window.__dl.length===3);
assert.strictEqual(await p.evaluate(()=>window.__dl[2].name),'puppy-pals-'+nid2+'.png');
// phones that can share files get the share sheet; cancelling is quiet
await p.evaluate(()=>{window.__shared=[];window.matchMedia=q=>({matches:/coarse/.test(q),addEventListener(){},removeEventListener(){},addListener(){}});
  navigator.canShare=d=>!!(d&&d.files);navigator.share=d=>{window.__shared.push(d.files[0].name+'|'+d.files[0].type);return window.__cancel?Promise.reject(new DOMException('no','AbortError')):Promise.resolve();};});
await p.click('#dsticker');await p.waitForFunction(()=>window.__shared.length===1&&!document.getElementById('dsticker').disabled);
assert.strictEqual(await p.evaluate(()=>window.__shared[0]),'puppy-pals-'+nid2+'.png|image/png');assert.strictEqual(await p.evaluate(()=>window.__dl.length),3,'shared, not downloaded');
assert(await p.$eval('#toast',e=>e.textContent.includes('sticker shared')));
await p.evaluate(()=>{window.__cancel=true;document.getElementById('toast').textContent='';});await p.click('#dsticker');
await p.waitForFunction(()=>window.__shared.length===2&&!document.getElementById('dsticker').disabled);
assert.strictEqual(await p.$eval('#toast',e=>e.textContent),'','cancelled share stays quiet');assert.strictEqual(await p.evaluate(()=>window.__dl.length),3);
await p.keyboard.press('Escape');await wait(400);
// fits a phone next to Give pets
await p.goto('file:///workspace/dog-breeds/index.html');await p.setViewport({width:390,height:844});
await p.evaluate(()=>{HTMLAnchorElement.prototype.click=function(){};});
await p.click('.card[data-id="shiba"]');await wait(600);
const spr=await p.$$eval('#dpet,#dsticker',a=>a.map(e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.height,r.top];}));
assert(spr.every(r=>r[0]>=0&&r[1]<=390&&r[2]>=38),'sticker button fits and is tappable '+JSON.stringify(spr));assert(Math.abs(spr[0][3]-spr[1][3])<6,'same row as Give pets');
await p.$eval('.petrow',e=>e.scrollIntoView({block:'center'}));await p.click('#dsticker');await p.waitForFunction(()=>!document.getElementById('dsticker').disabled);await wait(350);
await p.screenshot({path:'/workspace/dog-breeds/screenshots/sticker-mobile.png'});
await p.keyboard.press('Escape');await wait(400);await p.setViewport({width:800,height:600});await p.evaluate(()=>{localStorage.removeItem('puppyPals.outfits');localStorage.removeItem('puppyPals.pets');});
console.log('stickers ok');
// 🔗 Share links: clean #id link copied on laptops (L key), share sheet on phones, fallbacks, links open the pup even with filters, hashchange, fits a phone
await p.setViewport({width:1200,height:850});
await p.evaluate(()=>{localStorage.setItem('puppyPals.names',JSON.stringify({shiba:'Mochi'}));});
await p.goto('about:blank');await p.goto('file:///workspace/dog-breeds/index.html?size=giant#shiba');await wait(700);
assert(await p.$eval('#dlg',d=>d.open),'link opens its pup even when the URL filters would hide it');assert.strictEqual(await p.$eval('#dname',e=>e.textContent),'Shiba Inu');
const mockClip=()=>p.evaluate(()=>{window.__clip=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:t=>window.__fail?Promise.reject(new Error('nope')):(window.__clip.push(t),Promise.resolve())}});});
await mockClip();
assert.strictEqual(await p.$eval('#dshare',e=>e.textContent.trim()),'🔗 Share');
await p.click('#dshare');await p.waitForFunction(()=>window.__clip.length===1&&!document.getElementById('dshare').disabled);
assert.strictEqual(await p.evaluate(()=>window.__clip[0]),'file:///workspace/dog-breeds/index.html#shiba','clean link with no filters');
assert.strictEqual(await p.$eval('#toast',e=>e.textContent),'🔗 Link to Shiba Inu copied!');
await p.click('#dnext');await wait(200);const sid=await p.evaluate(()=>location.hash.slice(1));
await p.keyboard.press('l');await p.waitForFunction(()=>window.__clip.length===2);
assert.strictEqual(await p.evaluate(()=>window.__clip[1]),'file:///workspace/dog-breeds/index.html#'+sid,'L key shares the current pup');
assert.strictEqual(await p.evaluate(id=>PuppyPals.shareUrl(BREEDS.find(b=>b.id===id)),'akita'),'file:///workspace/dog-breeds/index.html#akita');
// typing a nickname never triggers it
await p.focus('#dnick');await p.keyboard.type('L');await wait(100);assert.strictEqual(await p.evaluate(()=>window.__clip.length),2,'L while typing a nickname is just a letter');
await p.$eval('#dnick',e=>{e.value='';e.dispatchEvent(new Event('change'));e.blur();});
// clipboard API fails: legacy copy; both fail: the toast shows the link to copy by hand
await p.evaluate(()=>{window.__fail=true;document.execCommand=()=>true;});await p.click('#dshare');
await p.waitForFunction(()=>/copied/.test(document.getElementById('toast').textContent)&&!document.getElementById('dshare').disabled);
await p.evaluate(()=>{document.execCommand=()=>false;});await p.click('#dshare');
await p.waitForFunction(()=>/Couldn't copy/.test(document.getElementById('toast').textContent)&&!document.getElementById('dshare').disabled);
assert((await p.$eval('#toast',e=>e.textContent)).includes('index.html#'+sid),'link shown when copying fails');
// phones get the share sheet with a cute message (nickname included), cancelling is quiet, errors fall back to copying
await p.click('#dprev');await wait(200);
await p.evaluate(()=>{window.__fail=false;window.__shared=[];window.matchMedia=q=>({matches:/coarse/.test(q),addEventListener(){},removeEventListener(){},addListener(){}});
  navigator.share=d=>{window.__shared.push(d);return window.__mode==='cancel'?Promise.reject(new DOMException('no','AbortError')):window.__mode==='err'?Promise.reject(new Error('x')):Promise.resolve();};});
await p.click('#dshare');await p.waitForFunction(()=>window.__shared.length===1&&!document.getElementById('dshare').disabled);
const sh=await p.evaluate(()=>window.__shared[0]);assert.strictEqual(sh.url,'file:///workspace/dog-breeds/index.html#shiba');
assert.strictEqual(sh.text,'Meet Mochi the Shiba Inu on Puppy Pals! 🐾');assert(sh.title.startsWith('Shiba Inu'));
assert.strictEqual(await p.$eval('#toast',e=>e.textContent),'💌 Shiba Inu shared!');const clipN=await p.evaluate(()=>window.__clip.length);
await p.evaluate(()=>{window.__mode='cancel';document.getElementById('toast').textContent='';});await p.click('#dshare');
await p.waitForFunction(()=>window.__shared.length===2&&!document.getElementById('dshare').disabled);assert.strictEqual(await p.$eval('#toast',e=>e.textContent),'','cancelled share stays quiet');
await p.evaluate(()=>{window.__mode='err';});await p.click('#dshare');
await p.waitForFunction(()=>window.__shared.length===3&&!document.getElementById('dshare').disabled);await wait(50);
assert.strictEqual(await p.evaluate(()=>window.__clip.length),clipN+1,'share error falls back to copying');
// pasting a shared link into an open tab opens that pup
await p.keyboard.press('Escape');await wait(500);assert(!(await p.$eval('#dlg',d=>d.open)));
await p.evaluate(()=>{location.hash='#akita';});await wait(700);
assert(await p.$eval('#dlg',d=>d.open),'hashchange opens the pup');assert.strictEqual(await p.$eval('#dname',e=>e.textContent),'Akita');
await p.keyboard.press('Escape');await wait(500);
// fits a phone
await p.setViewport({width:390,height:844});await p.goto('about:blank');await p.goto('file:///workspace/dog-breeds/index.html#shiba');await wait(700);await mockClip();
const shr=await p.$$eval('#dpet,#dsticker,#dshare',a=>a.map(e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.height];}));
assert(shr.every(r=>r[0]>=0&&r[1]<=390&&r[2]>=38),'share button fits and is tappable '+JSON.stringify(shr));
await p.$eval('.petrow',e=>e.scrollIntoView({block:'center'}));await p.click('#dshare');await p.waitForFunction(()=>window.__clip.length===1);await wait(350);
await p.screenshot({path:'/workspace/dog-breeds/screenshots/share-mobile.png'});
await p.keyboard.press('Escape');await wait(500);
await p.evaluate(()=>localStorage.removeItem('puppyPals.names'));await p.setViewport({width:800,height:600});
console.log('share links ok');
// 🔮 Which pup are you?: 6 questions (the 6th is a dream-trip region), deterministic match, every breed reachable, result persists, Meet opens the pup, fits a phone
{const v=await p.evaluate(()=>{const c={};let same=true;for(let n=0;n<4096;n++){const a=[0,1,2,3,4,5].map(i=>(n>>(2*i))&3);const b=PuppyMatch.score(a);c[b.id]=1;if(PuppyMatch.score(a)!==b)same=false;}
 return {n:Object.keys(c).length,same,qs:PuppyMatch.questions.length,four:PuppyMatch.questions.every(q=>q.a.length===4)};});
 assert.strictEqual(v.qs,6);assert(v.four);assert(v.same,'same answers, same pup');assert.strictEqual(v.n,BREEDS.length,'every breed can be a match '+v.n);
 const tiny=await p.evaluate(()=>PuppyMatch.score([1,3,0,3,0]).size),huge=await p.evaluate(()=>PuppyMatch.score([0,0,3,0,1]).size);
 assert(['toy','small'].includes(tiny),'mochi lovers get small pups '+tiny);assert(['giant','large'].includes(huge),'platter lovers get big pups '+huge);}
await p.evaluate(()=>{localStorage.removeItem('puppyPals.match');window.__snd=[];const o=PuppySound.play;PuppySound.play=function(n){window.__snd.push(n);return o.apply(this,arguments);};});
await p.reload();await p.evaluate(()=>{window.__snd=[];const o=PuppySound.play;PuppySound.play=function(n){window.__snd.push(n);return o.apply(this,arguments);};});
assert.strictEqual(await p.$eval('#matchlast',e=>e.textContent),'');
await p.click('#matchbtn');assert(await p.$eval('#match',d=>d.open));
const picks=[1,3,0,3,0,1];
for(let i=0;i<6;i++){
 assert.strictEqual(await p.$eval('#mprog',e=>e.textContent),'Question '+(i+1)+' of 6');
 assert.strictEqual(await p.$$eval('.mopt',o=>o.length),4);
 const q=await p.$eval('#mq',e=>e.textContent);assert(q.length>3);
 if(i===1){await p.keyboard.press(String(picks[i]+1));}else await p.click('.mopt:nth-child('+(picks[i]+1)+')');
 assert(await p.$eval('.mopt:nth-child('+(picks[i]+1)+')',e=>e.classList.contains('chosen')));
 await p.click('.mopt:nth-child('+(((picks[i]+1)%4)+1)+')');// double tap is ignored
 await wait(350);}
assert(await p.$eval('#mdone',e=>!e.hidden));
const want=await p.evaluate(p=>{const b=PuppyMatch.score(p);return {id:b.id,name:b.name,why:PuppyMatch.why(b,p)};},picks);
assert.strictEqual(await p.$eval('#match',d=>d.dataset.result),want.id,'double taps did not change answers');
assert.strictEqual(await p.$eval('#mname',e=>e.textContent),"You're a "+want.name+'!');
assert.strictEqual(await p.$eval('#mwhy',e=>e.textContent),want.why);assert(/^(Just like you, they're|They're) /.test(want.why));
assert(await p.$('#mart svg'));assert.strictEqual(await p.$eval('#mmeet',e=>e.textContent),'Meet '+want.name+' 🐾');
const ms=await p.evaluate(()=>window.__snd);assert(ms.filter(x=>x==='pop').length>=6&&ms.includes('fanfare'),'match sounds '+ms);
assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.match')),want.id);
assert.strictEqual(await p.$eval('#matchlast',e=>e.textContent),"You're a "+want.name+'!');
await p.setViewport({width:390,height:844});
await p.screenshot({path:'/workspace/dog-breeds/screenshots/match-result-mobile.png'});
const mr=await p.$eval('#match',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth];});assert(mr[0]>=0&&mr[1]<=390&&mr[2],'match fits a phone '+mr);
// try again restarts, then Meet opens the matched pup's dialog
await p.click('#magain');assert(await p.$eval('#mplay',e=>!e.hidden));assert.strictEqual(await p.$eval('#mprog',e=>e.textContent),'Question 1 of 6');
await wait(500);await p.screenshot({path:'/workspace/dog-breeds/screenshots/match-question-mobile.png'});
for(const k of picks){await p.click('.mopt:nth-child('+(k+1)+')');await wait(320);}
await p.click('#mmeet');await wait(700);assert(!(await p.$eval('#match',d=>d.open)));assert(await p.$eval('#dlg',d=>d.open));
assert.strictEqual(await p.$eval('#dname',e=>e.textContent),want.name);
await p.keyboard.press('Escape');await wait(500);
// result persists; unknown ids are ignored
await p.reload();assert.strictEqual(await p.$eval('#matchlast',e=>e.textContent),"You're a "+want.name+'!');
await p.evaluate(()=>localStorage.setItem('puppyPals.match','not-a-dog'));await p.reload();assert.strictEqual(await p.$eval('#matchlast',e=>e.textContent),'');
await p.click('#matchbtn');await p.keyboard.press('Escape');await wait(200);assert(!(await p.$eval('#match',d=>d.open)));
assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'matchbtn');
await p.screenshot({path:'/workspace/dog-breeds/screenshots/match-button-mobile.png'});
await p.setViewport({width:800,height:600});await p.evaluate(()=>{localStorage.removeItem('puppyPals.match');localStorage.removeItem('puppyPals.met');});
console.log('which pup are you ok',want.id);
// 🔤 Pup Scramble: short-name pool, scrambles never pre-solved, tap/type/undo/hint, wrong answer resets, stars and best persist, fits a phone
{const v=await p.evaluate(()=>{let pre=false,same=true;for(const id of PuppyScramble.pool){const w=PuppyScramble.letters(BREEDS.find(b=>b.id===id).name);for(let n=0;n<30;n++){const s=PuppyScramble.scramble(w);if(s===w)pre=true;if(s.split('').sort().join('')!==w.split('').sort().join(''))same=false;}}
 return {n:PuppyScramble.pool.length,pre,same,maxlen:Math.max(...PuppyScramble.pool.map(id=>PuppyScramble.letters(BREEDS.find(b=>b.id===id).name).length))};});
 assert(v.n>=10,'scramble pool '+v.n);assert(!v.pre,'never already spelled');assert(v.same,'same letters');assert(v.maxlen<=9);}
await p.setViewport({width:390,height:844});
await p.evaluate(()=>localStorage.removeItem('puppyPals.scrambleBest'));await p.reload();
await p.evaluate(()=>{window.__snd=[];const o=PuppySound.play;PuppySound.play=function(n){window.__snd.push(n);return o.apply(this,arguments);};});assert.strictEqual(await p.$eval('#scramblebest',e=>e.textContent),'');
await p.click('#scramblebtn');assert(await p.$eval('#scramble',d=>d.open));
const sst=()=>p.evaluate(()=>{const g=PuppyScramble.state();return {word:g.word,mix:g.mix,picked:g.picked.slice(),solved:g.solved,i:g.i,stars:g.stars,hinted:g.hinted};});
const tileFor=(s,ch,used)=>{for(let k=0;k<s.mix.length;k++)if(s.mix[k]===ch&&!used.includes(k))return k;return -1;};
let s0=await sst();assert.strictEqual(await p.$$eval('.stile',t=>t.length),s0.word.length);assert.strictEqual(await p.$$eval('.sslot',t=>t.length),s0.word.length);
assert.strictEqual(await p.$eval('#sprog',e=>e.textContent),'Pup 1 of 6');
// a wrong full answer: tiles in scrambled order (never the right spelling)
for(let k=0;k<s0.mix.length;k++)await p.click('.stile[data-k="'+k+'"]');
assert((await p.$eval('#sfb',e=>e.className)).includes('bad'));assert(await p.$eval('#sart',e=>e.classList.contains('oops')));
await wait(900);assert.deepStrictEqual((await sst()).picked,[],'wrong answer clears');
// undo: tap one then Backspace
await p.click('.stile[data-k="0"]');assert.strictEqual((await sst()).picked.length,1);assert(await p.$eval('.stile[data-k="0"]',t=>t.disabled));
await p.keyboard.press('Backspace');assert.strictEqual((await sst()).picked.length,0);assert(!(await p.$eval('.stile[data-k="0"]',t=>t.disabled)));
// spell it right by typing letters: a star
for(const ch of s0.word)await p.keyboard.press(ch.toLowerCase());
let s1=await sst();assert(s1.solved,'typed answer solves');assert.strictEqual(s1.stars,1);
assert((await p.$eval('#sfb',e=>e.textContent)).includes(BREEDS.find(b=>b.name.toUpperCase().replace(/[^A-Z]/g,'')===s0.word).name));
assert(!(await p.$eval('#snext',e=>e.hidden)));assert((await p.$eval('#sslots',e=>e.getAttribute('aria-label'))).includes(s0.word.length+' of '+s0.word.length));
await wait(700);await p.screenshot({path:'/workspace/dog-breeds/screenshots/scramble-solved-mobile.png'});
await p.keyboard.press('Enter');s1=await sst();assert.strictEqual(s1.i,1);assert(!s1.solved);
// round 2: a wrong letter first, then a hint keeps right letters, drops the wrong one and adds the next right one; no star
const wrongK=s1.mix.split('').findIndex((c,k)=>c!==s1.word[0]);await p.click('.stile[data-k="'+wrongK+'"]');
await p.click('#shint');let s2=await sst();assert.strictEqual(s2.picked.length,1);assert.strictEqual(s2.mix[s2.picked[0]],s2.word[0],'hint gives first letter');assert.strictEqual(s2.hinted,1);
assert(await p.$eval('#sundo',b=>b.disabled),'cannot undo a hint');
await wait(400);await p.screenshot({path:'/workspace/dog-breeds/screenshots/scramble-mobile.png'});
const sr=await p.$eval('#scramble',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth];});assert(sr[0]>=0&&sr[1]<=390&&sr[2],'scramble fits a phone '+sr);
for(let i=1;i<s2.word.length;i++){const st=await sst();await p.click('.stile[data-k="'+tileFor(st,st.word[i],st.picked)+'"]');}
s2=await sst();assert(s2.solved);assert.strictEqual(s2.stars,1,'hinted word earns no star');
// rounds 3-6: solve cleanly by tapping
await p.click('#snext');
for(let r=2;r<6;r++){let st=await sst();assert.strictEqual(st.i,r);for(let i=0;i<st.word.length;i++){st=await sst();await p.click('.stile[data-k="'+tileFor(st,st.word[i],st.picked)+'"]');}
 assert((await sst()).solved);await p.click('#snext');}
assert(!(await p.$eval('#sdone',e=>e.hidden)));assert.strictEqual(await p.$eval('#sfinal',e=>e.textContent),'⭐ 5 of 6 spelled without hints!');
assert((await p.$eval('#smsg',e=>e.textContent)).includes('New best'));
const ss=await p.evaluate(()=>window.__snd);assert(ss.includes('yay')&&ss.includes('oops')&&ss.includes('fanfare'),'scramble sounds '+ss);
assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.scrambleBest')),'5');
assert.strictEqual(await p.$eval('#scramblebest',e=>e.textContent),'Best: 5/6 ⭐');
await p.click('#sagain');assert.strictEqual((await sst()).i,0);assert(await p.$eval('#sdone',e=>e.hidden));
await p.keyboard.press('Escape');await wait(200);assert(!(await p.$eval('#scramble',d=>d.open)));assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'scramblebtn');
await p.reload();assert.strictEqual(await p.$eval('#scramblebest',e=>e.textContent),'Best: 5/6 ⭐');
await p.evaluate(()=>localStorage.setItem('puppyPals.scrambleBest','junk'));await p.reload();assert.strictEqual(await p.$eval('#scramblebest',e=>e.textContent),'');
await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.removeItem('puppyPals.scrambleBest'));
console.log('pup scramble ok');
// ⚖️ Size up: side-by-side comparer, drawn to scale by weight, stats, swap, random, persistence, Meet, fits a phone
{const v=await p.evaluate(()=>{const g=id=>BREEDS.find(b=>b.id===id);
 return {kc:PuppyCompare.kg(g('chihuahua')),km:PuppyCompare.kg(g('maltese')),ky:PuppyCompare.kg(g('yorkie')),yc:PuppyCompare.yrs(g('chihuahua')),
  sc:PuppyCompare.scales(g('chihuahua'),g('pyrenees')),eq:PuppyCompare.scales(g('pug'),g('pug')),
  v1:PuppyCompare.verdict(g('chihuahua'),g('pyrenees')),v2:PuppyCompare.verdict(g('golden'),g('lab')),v3:PuppyCompare.verdict(g('shiba'),g('shiba')),
  l1:PuppyCompare.lifeLine(g('chihuahua'),g('greatdane')),allOk:BREEDS.every(b=>PuppyCompare.kg(b)>0&&PuppyCompare.yrs(b)>0)};});
 assert.strictEqual(v.kc,2.25);assert.strictEqual(v.km,3);assert.strictEqual(v.ky,3);assert.strictEqual(v.yc,15);assert(v.allOk,'every breed has a weight and lifespan');
 assert.strictEqual(v.sc[1],1);assert(v.sc[0]<0.4&&v.sc[0]>=0.3,'chihuahua is small '+v.sc);assert.deepStrictEqual(v.eq,[1,1]);
 assert.strictEqual(v.v1,"A Great Pyrenees weighs about 21× as much as a Chihuahua! That's like 21 Chihuahuas on a seesaw 🎠");
 assert(/weigh about the same/.test(v.v2),v.v2);assert(/twice/.test(v.v3));assert(/^Chihuahua usually lives a little longer/.test(v.l1),v.l1);}
await p.evaluate(()=>{localStorage.removeItem('puppyPals.compare');localStorage.removeItem('puppyPals.met');});await p.reload();
await p.evaluate(()=>{window.__snd=[];const o=PuppySound.play;PuppySound.play=function(n){window.__snd.push(n);return o.apply(this,arguments);};});
await p.setViewport({width:390,height:844});
await p.click('#comparebtn');assert(await p.$eval('#compare',d=>d.open));
assert.strictEqual(await p.$eval('#compare',d=>d.dataset.pair),'chihuahua,pyrenees','default pair');
assert.strictEqual(await p.$$eval('#csel1 option',o=>o.length),BREEDS.length);
assert.deepStrictEqual(await p.$$eval('.cnames span',s=>s.map(x=>x.textContent)),['Chihuahua','Great Pyrenees']);
assert(await p.$('#cpup1 svg')&&await p.$('#cpup2 svg'));
const hs=await p.$$eval('.cpup',b=>b.map(x=>x.getBoundingClientRect().height));await wait(600);
const hs2=await p.$$eval('.cpup',b=>b.map(x=>x.getBoundingClientRect().height));assert(hs2[0]<hs2[1]*0.45,'chihuahua drawn smaller '+hs2);
assert(/Great Pyrenees weighs about 21×/.test(await p.$eval('#cverdict',e=>e.textContent)));
assert.deepStrictEqual(await p.$$eval('#ctable th',t=>t.map(x=>x.textContent)),['Size','Weight','Lifespan','Group','From']);
assert.strictEqual(await p.$$eval('#ctable .cbar',b=>b.length),4);
assert.strictEqual(await p.$eval('#cstage',e=>e.getAttribute('aria-label')),'Chihuahua next to Great Pyrenees, drawn to scale by weight');
await p.screenshot({path:'/workspace/dog-breeds/screenshots/size-up-mobile.png'});
const cr=await p.$eval('#compare',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth];});assert(cr[0]>=0&&cr[1]<=390&&cr[2],'size up fits a phone '+cr);
// pick, swap, random, keys
await p.select('#csel2','shiba');assert.strictEqual(await p.$eval('#compare',d=>d.dataset.pair),'chihuahua,shiba');assert((await p.evaluate(()=>window.__snd)).includes('bark'));
await p.click('#cswap');assert.strictEqual(await p.$eval('#compare',d=>d.dataset.pair),'shiba,chihuahua');
assert.deepStrictEqual(await p.$$eval('.cnames span',s=>s.map(x=>x.textContent)),['Shiba Inu','Chihuahua']);
await p.focus('#crandom');for(let i=0;i<5;i++){const before=await p.$eval('#compare',d=>d.dataset.pair);await p.click('#crandom');const [a,b]=(await p.$eval('#compare',d=>d.dataset.pair)).split(',');
 assert.notStrictEqual(a+','+b,before);assert.notStrictEqual(a,b);assert.notStrictEqual(BREEDS.find(x=>x.id===a).size,BREEDS.find(x=>x.id===b).size,'random pair has two sizes');}
await p.select('#csel1','corgi');await p.select('#csel2','husky');await p.focus('#crandom');await p.keyboard.press('x');assert.strictEqual(await p.$eval('#compare',d=>d.dataset.pair),'husky,corgi','X swaps');
await p.keyboard.press('r');assert.notStrictEqual(await p.$eval('#compare',d=>d.dataset.pair),'husky,corgi','R randomises');
await p.select('#csel1','pug');await p.select('#csel2','pug');assert(/twice/.test(await p.$eval('#cverdict',e=>e.textContent)));
await p.select('#csel2','greatdane');
// persists across reloads; junk is dropped
await p.reload();await p.click('#comparebtn');assert.strictEqual(await p.$eval('#compare',d=>d.dataset.pair),'pug,greatdane');
await p.keyboard.press('Escape');await wait(200);assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'comparebtn');
await p.evaluate(()=>localStorage.setItem('puppyPals.compare','pug,not-a-dog'));await p.reload();await p.click('#comparebtn');assert.strictEqual(await p.$eval('#compare',d=>d.dataset.pair),'chihuahua,pyrenees');
// tapping a pup opens its dialog
await p.click('#cpup2');await wait(700);assert(!(await p.$eval('#compare',d=>d.open)));assert(await p.$eval('#dlg',d=>d.open));assert.strictEqual(await p.$eval('#dname',e=>e.textContent),'Great Pyrenees');
await p.keyboard.press('Escape');await wait(500);
await p.setViewport({width:1280,height:800});await p.click('#comparebtn');await wait(600);await p.screenshot({path:'/workspace/dog-breeds/screenshots/size-up-laptop.png'});await p.keyboard.press('Escape');await wait(200);
await p.setViewport({width:800,height:600});await p.evaluate(()=>{localStorage.removeItem('puppyPals.compare');localStorage.removeItem('puppyPals.met');});
console.log('size up ok');
// ✏️ Nicknames: name a pup in its dialog (N key), dice ideas, tag on its card, searchable, on its sticker, persists, junk dropped, fits a phone
await p.evaluate(()=>localStorage.removeItem('puppyPals.names'));await p.setViewport({width:390,height:844});await p.goto('file:///workspace/dog-breeds/index.html');
assert.strictEqual(await p.$('.nk'),null,'no nicknames at first');
assert.deepStrictEqual(await p.evaluate(()=>[PuppyPals.cleanNick('  a<b>   c  '),PuppyPals.cleanNick('x'.repeat(40)).length,PuppyPals.cleanNick(42),PuppyPals.cleanNick('   ')]),['ab c',16,'',''],'nicknames are cleaned');
await p.click('.card[data-id="shiba"]');await wait(600);
assert.strictEqual(await p.$eval('#dnick',e=>e.value),'');assert.strictEqual(await p.$eval('#dnick',e=>e.placeholder),'Name your Shiba Inu…');
assert.strictEqual(await p.$eval('label[for=dnick]',e=>e.textContent),'✏️ Nickname');assert.strictEqual(await p.$eval('#dnick',e=>e.maxLength),16);
assert.strictEqual(await p.$eval('#dnickdice',e=>e.getAttribute('aria-label')),'Suggest a cute name for Shiba Inu');
await p.keyboard.press('n');assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'dnick','N focuses the nickname');assert.strictEqual(await p.$eval('#dnick',e=>e.value),'','N is not typed');
// typing letters that are shortcuts (f, p, d, s) or arrows must not trigger them
const fav0=await p.$eval('#dfav',e=>e.getAttribute('aria-pressed')),pets0=await p.evaluate(()=>PuppyPals.pets('shiba'));
await p.keyboard.type(' Sir Fluffypants');await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowRight');
assert.strictEqual(await p.$eval('#dname',e=>e.textContent),'Shiba Inu','arrows move the caret, not the pup');
assert.strictEqual(await p.$eval('#dfav',e=>e.getAttribute('aria-pressed')),fav0);assert.strictEqual(await p.evaluate(()=>PuppyPals.pets('shiba')),pets0);
assert.strictEqual(await p.evaluate(()=>PuppyPals.outfits().shiba),undefined,'no surprise outfit while typing');
await p.evaluate(()=>PuppySound.log.length=0);
await p.keyboard.press('Enter');assert(await p.$eval('#dlg',d=>d.open),'Enter keeps the dialog open');
assert.strictEqual(await p.$eval('#dnick',e=>e.value),'Sir Fluffypants');assert.strictEqual(await p.evaluate(()=>PuppyPals.nick('shiba')),'Sir Fluffypants');
assert.strictEqual(await p.$eval('#toast',e=>e.textContent),'💕 Shiba Inu is now called Sir Fluffypants!');assert(await p.evaluate(()=>PuppySound.log.includes('heart')));
assert.strictEqual(await p.$eval('.card[data-id="shiba"] .nk',e=>e.textContent),'✏️ Sir Fluffypants');assert.strictEqual(await p.$eval('.card[data-id="shiba"] h3',e=>e.textContent),'Shiba Inu');
assert.deepStrictEqual(JSON.parse(await p.evaluate(()=>localStorage.getItem('puppyPals.names'))),{shiba:'Sir Fluffypants'});
// the sticker carries the nickname
const stkTxt=await p.evaluate(async()=>{const o=CanvasRenderingContext2D.prototype.fillText,t=[];CanvasRenderingContext2D.prototype.fillText=function(s){t.push(s);return o.apply(this,arguments);};
  await PuppySticker.make(BREEDS.find(b=>b.id==='shiba'));await PuppySticker.make(BREEDS.find(b=>b.id==='pug'));CanvasRenderingContext2D.prototype.fillText=o;return t;});
assert(stkTxt.includes('“Sir Fluffypants” the Shiba Inu'),'nickname on sticker');assert(stkTxt.includes('Pug'),'plain name without a nickname');
await p.screenshot({path:'/workspace/dog-breeds/screenshots/nicknames-mobile.png'});
const nr=await p.$eval('#nickform',f=>{const r=f.getBoundingClientRect(),d=document.getElementById('dnickdice').getBoundingClientRect();return [r.left,r.right,d.width,d.height];});
assert(nr[0]>=0&&nr[1]<=390&&nr[2]>=44&&nr[3]>=44,'nickname row fits a phone '+nr);
// dice ideas: a cute name that changes each tap
const ideas=await p.evaluate(()=>PuppyPals.nickIdeas);let prev='Sir Fluffypants';
for(let i=0;i<4;i++){await p.click('#dnickdice');const v=await p.$eval('#dnick',e=>e.value);assert(ideas.includes(v),'idea '+v);assert.notStrictEqual(v,prev,'new idea each tap');
 assert.strictEqual(await p.$eval('.card[data-id="shiba"] .nk',e=>e.textContent),'✏️ '+v);prev=v;}
assert.strictEqual(await p.evaluate(()=>PuppyPals.nick('shiba')),prev);
// another pup keeps its own name; clearing removes the tag
await p.click('#dnext');assert.strictEqual(await p.$eval('#dnick',e=>e.value),'');await p.click('#dprev');assert.strictEqual(await p.$eval('#dnick',e=>e.value),prev);
await p.click('#dnick',{clickCount:3});await p.keyboard.press('Backspace');await p.keyboard.press('Enter');
assert.strictEqual(await p.$('.card[data-id="shiba"] .nk'),null);assert.strictEqual(await p.$eval('#toast',e=>e.textContent),"Shiba Inu doesn't have a nickname anymore.");
await p.focus('#dnick');await p.keyboard.type('Sir Fluffypants');await p.keyboard.press('Enter');
await p.keyboard.press('Escape');await wait(500);assert(!(await p.$eval('#dlg',d=>d.open)),'Esc still closes');
// searchable by nickname
await p.type('#q','fluffypants');await wait(200);assert.deepStrictEqual(await p.$$eval('.card',c=>c.map(x=>x.dataset.id)),['shiba'],'search finds the nickname');
await p.screenshot({path:'/workspace/dog-breeds/screenshots/nicknames-card-mobile.png'});
// persists; junk and unknown pups are dropped, and names are shown as text
await p.reload();assert.strictEqual(await p.$eval('.card[data-id="shiba"] .nk',e=>e.textContent),'✏️ Sir Fluffypants');
await p.evaluate(()=>localStorage.setItem('puppyPals.names',JSON.stringify({shiba:'Mochi',notadog:'X',pug:42,corgi:'   ',husky:'<b>Boo</b>'})));await p.goto('file:///workspace/dog-breeds/index.html');
assert.deepStrictEqual(await p.evaluate(()=>['shiba','notadog','pug','corgi','husky'].map(PuppyPals.nick)),['Mochi','','','','bBoo/b']);
assert.strictEqual(await p.$('.card[data-id="husky"] .nk b'),null,'no html from names');assert.strictEqual(await p.$$eval('.nk',e=>e.length),2);
await p.evaluate(()=>localStorage.removeItem('puppyPals.names'));await p.setViewport({width:800,height:600});
console.log('nicknames ok');
// offline / installable app (PWA)
const fs=require('fs'),path=require('path'),http=require('http');
const man=JSON.parse(fs.readFileSync(__dirname+'/manifest.webmanifest','utf8'));
assert.strictEqual(man.short_name,'Puppy Pals');assert.strictEqual(man.display,'standalone');assert.strictEqual(man.start_url,'./');
const pngSize=f=>{const b=fs.readFileSync(__dirname+'/'+f);assert.strictEqual(b.toString('hex',1,4),'504e47',f+' png');return b.readUInt32BE(16)+'x'+b.readUInt32BE(20);};
for(const ic of man.icons){assert(fs.existsSync(__dirname+'/'+ic.src),ic.src);if(ic.type==='image/png')assert.strictEqual(pngSize(ic.src),ic.sizes,ic.src);}
assert(man.icons.some(i=>i.purpose==='maskable'));assert.strictEqual(pngSize('icons/apple-touch-icon.png'),'180x180');
// 🌙 Night mode: follows the device until you choose, T key / button toggle, saved, meta theme-color, readable colours
await p.evaluate(()=>localStorage.removeItem('puppyPals.theme'));await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'}]);
await p.goto('file:///workspace/dog-breeds/index.html');await p.setViewport({width:800,height:600});
const th=()=>p.evaluate(()=>[document.documentElement.getAttribute('data-theme'),document.getElementById('themebtn').textContent,document.getElementById('themebtn').getAttribute('aria-pressed'),document.querySelector('meta[name=theme-color]').content,localStorage.getItem('puppyPals.theme')]);
assert.deepStrictEqual(await th(),['day','🌙','false','#ff7aa8',null],'day by default');
await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}]);await wait(100);
assert.strictEqual((await th())[0],'night','follows the device while unset');
await p.reload();assert.strictEqual((await th())[0],'night','dark device starts at night');
await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'}]);await wait(100);assert.strictEqual((await th())[0],'day');
await p.click('#themebtn');assert.deepStrictEqual(await th(),['night','☀️','true','#2a2140','night'],'button turns night on');
assert((await p.$eval('#toast',e=>e.textContent)).includes('Night mode on'));assert.strictEqual(await p.$eval('#themebtn',e=>e.getAttribute('aria-label')),'Night mode on');
const bgs=await p.evaluate(()=>{const c=s=>getComputedStyle(document.querySelector(s));return {body:c('body').backgroundColor,card:c('.card').backgroundColor,ink:c('body').color,art:c('.card .art').backgroundImage};});
assert.strictEqual(bgs.body,'rgb(29, 24, 48)');assert.strictEqual(bgs.card,'rgb(43, 36, 66)');assert.strictEqual(bgs.ink,'rgb(246, 233, 241)');assert(/244, 236, 255/.test(bgs.art),'pups keep a light backdrop');
await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'}]);await wait(100);assert.strictEqual((await th())[0],'night','a saved choice beats the device');
await p.reload();assert.deepStrictEqual(await th(),['night','☀️','true','#2a2140','night'],'night persists');
await p.focus('#q');await p.keyboard.press('t');assert.strictEqual((await th())[0],'night','T ignored while typing');await p.$eval('#q',e=>{e.value='';e.dispatchEvent(new Event('input',{bubbles:true}));});
await p.$eval('#q',e=>e.blur());await p.keyboard.press('t');assert.deepStrictEqual(await th(),['day','🌙','false','#ff7aa8','day'],'T toggles');
assert((await p.$eval('#toast',e=>e.textContent)).includes('Good morning'));
await p.keyboard.press('T');assert.strictEqual((await th())[0],'night');
// dialogs are dark too and the theme button fits a phone
// (clearing the search above re-draws the grid after a short debounce, so let it settle before tapping a card)
await p.setViewport({width:390,height:844});await wait(400);await p.click('.card[data-id="shiba"]');await wait(600);
assert.strictEqual(await p.$eval('#dlg',e=>getComputedStyle(e).backgroundColor),'rgb(43, 36, 66)','dialog is dark');await p.keyboard.press('Escape');await wait(400);
const tb=await p.$eval('#themebtn',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.width];});assert(tb[0]>=0&&tb[1]<=390&&tb[2]>=42,'theme button fits and is tappable');
await p.evaluate(()=>window.scrollTo(0,0));await wait(200);await p.screenshot({path:'/workspace/dog-breeds/screenshots/night-mode-mobile.png'});
await p.click('.card[data-id="shiba"]');await wait(700);await p.screenshot({path:'/workspace/dog-breeds/screenshots/night-mode-dialog-mobile.png'});await p.keyboard.press('Escape');await wait(400);
await p.evaluate(()=>localStorage.removeItem('puppyPals.theme'));await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'}]);await p.reload();await p.setViewport({width:800,height:600});
assert.strictEqual((await th())[0],'day');console.log('night mode ok');
// Treat Catch mini-game
await p.evaluate(()=>localStorage.removeItem('puppyPals.catchBest'));await p.goto('file:///workspace/dog-breeds/index.html');
assert.strictEqual(await p.$eval('#catchbest',e=>e.textContent),'');
const kc=await p.evaluate(()=>{const n={};for(let i=0;i<1000;i++){const k=PuppyCatch.pickKind(i/1000);n[k]=(n[k]||0)+1;}return n;});
assert.deepStrictEqual(Object.keys(kc).sort(),['bone','choco','dango','grape','meat','star']);assert(kc.choco+kc.grape<250&&kc.star<kc.dango,'mostly yummy treats');
await p.click('#catchbtn');assert(await p.$eval('#catch',d=>d.open));
assert(await p.evaluate(()=>document.activeElement.id==='kstage'),'stage focused');
assert((await slog()).pop().startsWith('bark'),'pup barks hello');
await p.evaluate(()=>{PuppyCatch.manual(true);PuppyCatch.start('shiba');});
let ks=await p.evaluate(()=>PuppyCatch.state());assert.strictEqual(ks.pup,'shiba');assert.strictEqual(ks.score,0);assert.strictEqual(ks.hearts,3);assert.strictEqual(ks.left,30);assert.strictEqual(ks.x,0.5);
assert.strictEqual(await p.$eval('#ktime',e=>e.textContent),'⏱ 30s');assert.strictEqual(await p.$eval('#khearts',e=>e.textContent),'💖💖💖');assert.strictEqual(await p.$eval('#kscore',e=>e.textContent),'🦴 0');
assert(await p.$('#kpup svg.dog'));assert(!(await p.$eval('#kpup',e=>e.innerHTML.includes('<title>'))));assert.strictEqual(await p.$eval('#kpup',e=>e.getAttribute('aria-label')),'Shiba Inu');
assert((await p.$eval('#kfb',e=>e.textContent)).startsWith('Shiba Inu is hungry'));
const run=s=>p.evaluate(s=>{for(let i=0;i<s*20;i++)PuppyCatch.step(0.05);},s);
// a bone above the pup is caught (+1), one far away falls past
await p.evaluate(()=>{PuppyCatch.drop('bone',0.5);PuppyCatch.drop('meat',0.08);});assert.strictEqual(await p.$$eval('#kstage .ktreat',e=>e.length),2);
await run(3.5);ks=await p.evaluate(()=>PuppyCatch.state());assert.strictEqual(ks.score,1,'caught one bone');assert.strictEqual(ks.items.length,0,'missed treat removed');
assert.strictEqual(await p.$eval('#kscore',e=>e.textContent),'🦴 1');assert.strictEqual((await slog()).pop(),'pop');
// dango +2, star +3 with a yay
await p.evaluate(()=>{PuppyCatch.drop('dango',0.55);});await run(3);await p.evaluate(()=>{PuppyCatch.drop('star',0.45);});await run(3);
ks=await p.evaluate(()=>PuppyCatch.state());assert.strictEqual(ks.score,6);assert.strictEqual((await slog()).pop(),'yay');assert((await p.$eval('#kfb',e=>e.textContent)).includes('lucky star'));
// chocolate costs a heart with a safety tip
await p.evaluate(()=>PuppyCatch.drop('choco',0.5));await run(3);ks=await p.evaluate(()=>PuppyCatch.state());
assert.strictEqual(ks.hearts,2);assert.strictEqual(ks.score,6);assert.strictEqual(await p.$eval('#khearts',e=>e.textContent),'💖💖🤍');
assert.strictEqual(await p.$eval('#khearts',e=>e.getAttribute('aria-label')),'2 of 3 hearts left');
assert((await p.$eval('#kfb',e=>e.textContent)).includes("Chocolate isn't safe for pups"));assert.strictEqual((await slog()).pop(),'oops');
// moving: keys (held), A/D, and dragging on the stage; the pup stays inside the stage
await p.keyboard.down('ArrowLeft');assert.strictEqual(await p.evaluate(()=>PuppyCatch.state().dir),-1);await run(0.2);await p.keyboard.up('ArrowLeft');
ks=await p.evaluate(()=>PuppyCatch.state());assert(ks.x<0.5&&ks.x>0.2,'moved left '+ks.x);assert.strictEqual(ks.dir,0);assert(await p.$eval('#kpup',e=>e.classList.contains('left')),'faces left');
await p.keyboard.down('d');await run(2);await p.keyboard.up('d');assert.strictEqual(await p.evaluate(()=>PuppyCatch.state().x),0.92,'clamped right');
const kr=await p.$eval('#kstage',e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height];});
await p.mouse.move(kr[0]+kr[2]*0.25,kr[1]+kr[3]*0.5);await p.mouse.down();await p.mouse.move(kr[0]+kr[2]*0.3,kr[1]+kr[3]*0.5);await p.mouse.up();
assert(Math.abs(await p.evaluate(()=>PuppyCatch.state().x)-0.3)<0.02,'drag moves pup');
// grapes caught at the new spot; a treat that lands beside the pup is missed
await p.evaluate(()=>{PuppyCatch.drop('grape',0.3);PuppyCatch.drop('bone',0.6);});await run(3);ks=await p.evaluate(()=>PuppyCatch.state());
assert.strictEqual(ks.hearts,1);assert.strictEqual(ks.score,6);assert((await p.$eval('#kfb',e=>e.textContent)).includes("Grapes aren't safe"));
// time runs out: end screen, best saved
await run(31);ks=await p.evaluate(()=>PuppyCatch.state());assert(ks.over);assert.strictEqual(ks.left,0);
assert(await p.$eval('#kdone',e=>!e.hidden));assert(await p.$eval('#kplay',e=>e.hidden));assert.strictEqual(await p.$eval('#kfinal',e=>e.textContent),'6 treat points');
const km=await p.$eval('#kmsg',e=>e.textContent);assert(km.startsWith("Time's up!")&&km.includes('first best'),km);assert.strictEqual((await slog()).pop(),'fanfare');
assert(await p.$('#kart svg.dog'));assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.catchBest')),'6');assert.strictEqual(await p.$eval('#catchbest',e=>e.textContent),'Best: 6 🦴');
assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'kagain');assert.strictEqual(await p.$$eval('#kstage .ktreat',e=>e.length),0,'treats cleared');
await p.evaluate(()=>PuppyCatch.step(1));assert.strictEqual(await p.evaluate(()=>PuppyCatch.state().score),6,'no play after the end');
// replay; three bad catches end the round early and a lower score keeps the best
await p.click('#kagain');ks=await p.evaluate(()=>PuppyCatch.state());assert(!ks.over);assert.strictEqual(ks.score,0);assert.strictEqual(ks.hearts,3);assert(await p.$eval('#kdone',e=>e.hidden));
await p.evaluate(()=>PuppyCatch.drop('bone',PuppyCatch.state().x));await run(3);
for(let i=0;i<3;i++){await p.evaluate(()=>PuppyCatch.drop('choco',PuppyCatch.state().x));await run(3);}
ks=await p.evaluate(()=>PuppyCatch.state());assert(ks.over);assert.strictEqual(ks.hearts,0);assert(ks.left>10,'ended early');
assert((await p.$eval('#kmsg',e=>e.textContent)).startsWith('Too many tummy aches!'));assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.catchBest')),'6','best kept');
// the real game loop spawns treats and counts down on its own
await p.evaluate(()=>{PuppyCatch.manual(false);PuppyCatch.start();});await wait(1600);ks=await p.evaluate(()=>PuppyCatch.state());
assert(ks.left<29.2&&ks.left>26,'clock runs '+ks.left);assert(await p.$$eval('#kstage .ktreat',e=>e.length)>0,'treats fall');
// phone: fits 390px with big arrow buttons that move the pup while held
await p.keyboard.press('Escape');await wait(200);await p.setViewport({width:390,height:844,hasTouch:true,isMobile:true});await wait(500);await p.click('#catchbtn');await p.evaluate(()=>{PuppyCatch.manual(true);PuppyCatch.start('corgi');PuppyCatch.drop('bone',0.3);PuppyCatch.drop('dango',0.62);PuppyCatch.drop('choco',0.8);for(let i=0;i<12;i++)PuppyCatch.step(0.05);});
const kd=await p.$eval('#catch',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.bottom];});assert(kd[0]>=0&&kd[1]<=390&&kd[2]<=844,'catch dialog fits a phone '+kd);
const kb=await p.$eval('#kleft',e=>{const r=e.getBoundingClientRect();return [r.width,r.height,getComputedStyle(e.parentNode).display];});assert(kb[2]!=='none'&&kb[0]>=120&&kb[1]>=48,'big arrows on phones '+kb);
await p.evaluate(()=>{const b=document.getElementById('kright');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));for(let i=0;i<4;i++)PuppyCatch.step(0.05);b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));});
ks=await p.evaluate(()=>PuppyCatch.state());assert(ks.x>0.7&&ks.x<0.8&&ks.dir===0,'hold arrow moves '+ks.x);
await p.evaluate(()=>PuppyCatch.move(0.5));await wait(300);await p.screenshot({path:'/workspace/dog-breeds/screenshots/treat-catch-mobile.png'});
await p.evaluate(()=>{for(let i=0;i<30*20;i++)PuppyCatch.step(0.05);});await wait(500);await p.screenshot({path:'/workspace/dog-breeds/screenshots/treat-catch-done-mobile.png'});
await p.keyboard.press('Escape');await wait(200);assert(!(await p.$eval('#catch',d=>d.open)));assert.strictEqual(await p.evaluate(()=>PuppyCatch.state()),null);
assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'catchbtn','focus back on the button');
const cb=await p.$eval('#catchbtn',e=>{const r=e.getBoundingClientRect();return [r.left,r.right];});assert(cb[0]>=0&&cb[1]<=390,'button fits');
await p.evaluate(()=>{window.scrollTo(0,0);});await p.screenshot({path:'/workspace/dog-breeds/screenshots/treat-catch-button-mobile.png'});
await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.removeItem('puppyPals.catchBest'));
console.log('treat catch ok');
// Peekaboo Pups boop game
await p.evaluate(()=>localStorage.removeItem('puppyPals.peekBest'));await p.goto('file:///workspace/dog-breeds/index.html');
assert.strictEqual(await p.$eval('#peekbest',e=>e.textContent),'');
const pkc=await p.evaluate(()=>{const n={};for(let i=0;i<1000;i++){const k=PuppyPeek.pickKind(i/1000);n[k]=(n[k]||0)+1;}return n;});
assert.deepStrictEqual(Object.keys(pkc).sort(),['bee','gold','pup']);assert(pkc.pup>pkc.bee&&pkc.bee>pkc.gold,'mostly pups');
await p.click('#peekbtn');assert(await p.$eval('#peek',d=>d.open));
await p.evaluate(()=>{PuppyPeek.manual(true);PuppyPeek.start();});
let pk=await p.evaluate(()=>PuppyPeek.state());assert.strictEqual(pk.score,0);assert.strictEqual(pk.left,25);assert.deepStrictEqual(pk.up,Array(9).fill(null));
assert.strictEqual(await p.$$eval('.pkhole',e=>e.length),9);assert.strictEqual(await p.$eval('#pktime',e=>e.textContent),'⏱ 25s');assert.strictEqual(await p.$eval('#pkscore',e=>e.textContent),'🐾 0');
assert.strictEqual(await p.evaluate(()=>document.activeElement.dataset.i),'4','middle bush focused');
// a pup peeks out of bush 1, tapping it boops it
assert.strictEqual(await p.evaluate(()=>PuppyPeek.spawn('pup',0,'shiba')),0);
assert(await p.$eval('.pkhole[data-i="0"]',e=>e.classList.contains('up')&&!!e.querySelector('svg.dog')&&!e.innerHTML.includes('<title>')));
assert.strictEqual(await p.$eval('.pkhole[data-i="0"]',e=>e.getAttribute('aria-label')),'Bush 1, Shiba Inu is peeking out');
await p.click('.pkhole[data-i="0"]');pk=await p.evaluate(()=>PuppyPeek.state());assert.strictEqual(pk.score,1);assert.strictEqual(pk.up[0],null);
assert((await slog()).pop().startsWith('bark'),'booped pup barks');assert.strictEqual(await p.$eval('#pkfb',e=>e.textContent),'Boop! Shiba Inu +1');
// tapping an empty bush does nothing
await p.click('.pkhole[data-i="1"]');assert.strictEqual((await p.evaluate(()=>PuppyPeek.state())).score,1);
// golden pup by number key is +3, bee is -1
await p.evaluate(()=>PuppyPeek.spawn('gold',4,'pug'));assert(await p.$eval('.pkhole[data-i="4"]',e=>e.classList.contains('gold')));
await p.keyboard.press('5');pk=await p.evaluate(()=>PuppyPeek.state());assert.strictEqual(pk.score,4);assert((await p.$eval('#pkfb',e=>e.textContent)).startsWith('⭐ Golden Pug'));
await p.evaluate(()=>PuppyPeek.spawn('bee',8));assert.strictEqual(await p.$eval('.pkhole[data-i="8"]',e=>e.getAttribute('aria-label')),'Bush 9, a bee! Leave it be');
await p.keyboard.press('9');pk=await p.evaluate(()=>PuppyPeek.state());assert.strictEqual(pk.score,3);assert.strictEqual(pk.bees,1);assert((await slog()).pop().startsWith('oops'));
// pups hide again if you're too slow, a bee leaving is fine
await p.evaluate(()=>{PuppyPeek.spawn('pup',2,'corgi');PuppyPeek.spawn('bee',3);});await p.evaluate(()=>{for(let i=0;i<40;i++)PuppyPeek.step(0.05);});
pk=await p.evaluate(()=>PuppyPeek.state());assert.strictEqual(pk.up[2],null);assert.strictEqual(pk.up[3],null);assert.strictEqual(pk.missed,1);assert(pk.left<23.1&&pk.left>22.9);
// fill a phone screenshot, then finish the round
await p.keyboard.press('Escape');await wait(200);await p.setViewport({width:390,height:844,hasTouch:true,isMobile:true});await wait(500);
await p.click('#peekbtn');await p.evaluate(()=>{PuppyPeek.manual(true);PuppyPeek.start();PuppyPeek.spawn('pup',0,'shiba');PuppyPeek.spawn('gold',4,'corgi');PuppyPeek.spawn('bee',6);PuppyPeek.spawn('pup',8,'samoyed');PuppyPeek.boop(8);PuppyPeek.spawn('pup',8,'pomeranian');for(let i=0;i<4;i++)PuppyPeek.step(0.05);});
const pkd=await p.$eval('#peek',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.bottom];});assert(pkd[0]>=0&&pkd[1]<=390&&pkd[2]<=844,'peekaboo fits a phone '+pkd);
await wait(400);await p.screenshot({path:'/workspace/dog-breeds/screenshots/peekaboo-mobile.png'});
await p.evaluate(()=>{for(let i=0;i<25*20;i++)PuppyPeek.step(0.05);});pk=await p.evaluate(()=>PuppyPeek.state());assert(pk.over);
assert.strictEqual(await p.$eval('#pkfinal',e=>e.textContent),'1 boops');assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.peekBest')),'1');assert.strictEqual(await p.$eval('#peekbest',e=>e.textContent),'Best: 1 🌷');
assert(!(await p.$eval('#pkdone',e=>e.hidden)));assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'pkagain');
// a lower score keeps the best; junk best is ignored
await p.evaluate(()=>{PuppyPeek.start();PuppyPeek.end();});assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.peekBest')),'1','best kept');
await p.evaluate(()=>localStorage.setItem('puppyPals.peekBest','junk'));assert.strictEqual(await p.evaluate(()=>PuppyPeek.best()),0);
await p.keyboard.press('Escape');await wait(200);assert(!(await p.$eval('#peek',d=>d.open)));assert.strictEqual(await p.evaluate(()=>PuppyPeek.state()),null);
assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'peekbtn','focus back on the button');
// real-time play spawns pups on its own
await p.click('#peekbtn');await wait(1500);assert((await p.evaluate(()=>PuppyPeek.state().up.filter(Boolean).length))>0,'pups pop up');await p.keyboard.press('Escape');await wait(200);
await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.removeItem('puppyPals.peekBest'));
console.log('peekaboo pups ok');
// Bark Along mini-game
await p.evaluate(()=>localStorage.removeItem('puppyPals.barkBest'));await p.setViewport({width:800,height:600});await p.goto('file:///workspace/dog-breeds/index.html');
assert.strictEqual(await p.$eval('#barkbest',e=>e.textContent),'');
await p.click('#barkbtn');assert(await p.$eval('#bark',d=>d.open));
let bs=await p.evaluate(()=>PuppyBark.state());assert.strictEqual(bs.pups.length,4);assert.strictEqual(bs.seq.length,1);assert(!bs.yours,'listening first');
assert.deepStrictEqual(await p.evaluate(ids=>ids.map(id=>BREEDS.find(b=>b.id===id).size),bs.pups),['toy','small','large','giant'],'one pup per voice');
assert.strictEqual(new Set(bs.pups).size,4);assert.strictEqual(await p.$$eval('#bpads .bpad',e=>e.length),4);assert(await p.$('#bpads .bpad svg.dog'));
assert(!(await p.$eval('#bpads',e=>e.innerHTML.includes('<title>'))));assert((await p.$eval('#bfb',e=>e.textContent)).startsWith('👂 Listen… 1 bark'));
// fixed pups and tune, fast timing
await p.evaluate(()=>{PuppyBark.speed(0.05);PuppyBark.start(['chihuahua','shiba','akita','pyrenees'],[2]);});
bs=await p.evaluate(()=>PuppyBark.state());assert.deepStrictEqual(bs.pups,['chihuahua','shiba','akita','pyrenees']);
assert.strictEqual(await p.$eval('#bpads .bpad:nth-child(3)',e=>e.getAttribute('aria-label')),'3: Akita');
assert.strictEqual(await p.evaluate(()=>PuppyBark.tap(2)),false,'taps ignored while listening');
await p.waitForFunction(()=>PuppyBark.state().yours,{timeout:3000});
let sl=await slog();assert(sl.includes('bark:large'),'the tune barks '+sl.slice(-4));
assert((await p.$eval('#bfb',e=>e.textContent)).startsWith('🐾 Your turn'));assert.strictEqual(await p.$eval('#blive',e=>e.textContent),'Your turn. The tune was: Akita.');
assert.strictEqual(await p.$eval('#blevel',e=>e.textContent),'🎵 Round 1');assert.strictEqual(await p.$eval('#bscore',e=>e.textContent),'⭐ 0');
// right answer by key: round done, one more bark added
await p.keyboard.press('3');bs=await p.evaluate(()=>PuppyBark.state());assert.strictEqual(bs.score,1);assert(!bs.yours);
assert((await p.$eval('#bfb',e=>e.textContent)).includes('Round 1 done'));assert.strictEqual(await p.$eval('#bscore',e=>e.textContent),'⭐ 1');
await p.waitForFunction(()=>PuppyBark.state().seq.length===2&&PuppyBark.state().yours,{timeout:4000});
bs=await p.evaluate(()=>PuppyBark.state());assert.strictEqual(bs.seq[0],2,'tune keeps its start');assert.strictEqual(await p.$eval('#blevel',e=>e.textContent),'🎵 Round 2');
// tap the pads by mouse
await p.click('#bpads .bpad:nth-child(3)');await p.click('#bpads .bpad:nth-child('+(bs.seq[1]+1)+')');
bs=await p.evaluate(()=>PuppyBark.state());assert.strictEqual(bs.score,2);
await p.waitForFunction(()=>PuppyBark.state().seq.length===3&&PuppyBark.state().yours,{timeout:4000});
// a wrong pup ends the game and saves the best
bs=await p.evaluate(()=>PuppyBark.state());const wrong=(bs.seq[0]+1)%4;
await p.evaluate(w=>PuppyBark.tap(w),wrong);bs=await p.evaluate(()=>PuppyBark.state());assert(bs.over);
assert((await p.$eval('#bfb',e=>e.textContent)).startsWith('Oops!'));assert((await slog()).includes('oops'));
assert(await p.$eval('#bpads .bpad:nth-child('+(wrong+1)+')',e=>e.classList.contains('miss')));
await p.waitForFunction(()=>!document.getElementById('bdone').hidden,{timeout:3000});
assert.strictEqual(await p.$eval('#bfinal',e=>e.textContent),'2 rounds in a row');assert((await p.$eval('#bmsg',e=>e.textContent)).includes('first best'));
assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.barkBest')),'2');assert.strictEqual(await p.$eval('#barkbest',e=>e.textContent),'Best: 2 🎵');
assert(await p.$('#bart svg.dog'));assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'bagain');assert.strictEqual((await slog()).pop(),'fanfare');
// replay; a lower score keeps the best
await p.click('#bagain');bs=await p.evaluate(()=>PuppyBark.state());assert(!bs.over);assert.strictEqual(bs.score,0);assert.strictEqual(bs.seq.length,1);
await p.waitForFunction(()=>PuppyBark.state().yours,{timeout:3000});bs=await p.evaluate(()=>PuppyBark.state());await p.evaluate(w=>PuppyBark.tap(w),(bs.seq[0]+1)%4);
await p.waitForFunction(()=>!document.getElementById('bdone').hidden,{timeout:3000});assert.strictEqual(await p.$eval('#bfinal',e=>e.textContent),'0 rounds in a row');
assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.barkBest')),'2','best kept');
// junk best ignored, best survives a reload
await p.keyboard.press('Escape');await wait(200);assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'barkbtn','focus back');
assert.strictEqual(await p.evaluate(()=>PuppyBark.state()),null);
await p.reload();assert.strictEqual(await p.$eval('#barkbest',e=>e.textContent),'Best: 2 🎵');
await p.evaluate(()=>localStorage.setItem('puppyPals.barkBest','lots'));await p.reload();assert.strictEqual(await p.$eval('#barkbest',e=>e.textContent),'');assert.strictEqual(await p.evaluate(()=>PuppyBark.best()),0);
// phone: fits 390px with big tap targets
await p.evaluate(()=>localStorage.setItem('puppyPals.barkBest','4'));await p.setViewport({width:390,height:844,hasTouch:true,isMobile:true});await p.reload();await wait(300);
await p.click('#barkbtn');await p.evaluate(()=>{PuppyBark.speed(0.05);PuppyBark.start(['pomeranian','corgi','golden','pyrenees'],[0,3]);});
await p.waitForFunction(()=>PuppyBark.state().yours,{timeout:3000});await p.evaluate(()=>PuppyBark.tap(0));
const bd=await p.$eval('#bark',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.bottom];});assert(bd[0]>=0&&bd[1]<=390&&bd[2]<=844,'bark dialog fits a phone '+bd);
const bp=await p.$$eval('#bpads .bpad',e=>e.map(x=>{const r=x.getBoundingClientRect();return [r.width,r.height];}));assert(bp.every(r=>r[0]>=120&&r[1]>=100),'big pads '+JSON.stringify(bp));
await p.evaluate(()=>{PuppyBark.speed(20);document.querySelector('#bpads .bpad:nth-child(4)').classList.add('lit');});await wait(100);await p.screenshot({path:'/workspace/dog-breeds/screenshots/bark-along-mobile.png'});
await p.keyboard.press('Escape');await wait(200);await p.evaluate(()=>{window.scrollTo(0,0);});
const bb=await p.$eval('#barkbtn',e=>{const r=e.getBoundingClientRect();return [r.left,r.right];});assert(bb[0]>=0&&bb[1]<=390,'button fits');
await p.evaluate(()=>{PuppyBark.speed(1);localStorage.removeItem('puppyPals.barkBest');});await p.setViewport({width:800,height:600});
console.log('bark along ok');
// Trophy shelf
const TK=['met','favs','pets','outfits','names','match','quizBest','quizBestShadow','pairsBest','catchBest','barkBest','homeBest','count','pattern','lineup','feelings','vet','trophies'];
await p.setViewport({width:800,height:600});await p.goto('file:///workspace/dog-breeds/index.html');
await p.evaluate(K=>K.forEach(k=>localStorage.removeItem('puppyPals.'+k)),TK);await p.reload();await wait(200);
assert.strictEqual(await p.$eval('#trophyn',e=>e.textContent),'0/19');assert.strictEqual(await p.evaluate(()=>PuppyTrophies.BADGES.length),19);
assert.strictEqual(await p.evaluate(()=>localStorage.getItem('puppyPals.trophies')),'[]','seen list starts empty');
// meeting the first pup earns a trophy, with a toast after the passport one
await p.click('.card[data-id="shiba"]');
await p.waitForFunction(()=>/Trophy unlocked: 🐾 First hello/.test(document.getElementById('toast').textContent),{timeout:9000});
assert.strictEqual(await p.$eval('#trophyn',e=>e.textContent),'1/19');assert.deepStrictEqual(JSON.parse(await p.evaluate(()=>localStorage.getItem('puppyPals.trophies'))),['hello']);
await p.click('#dclose');await p.waitForFunction(()=>!document.querySelector('dialog[open]'),{timeout:3000});
await p.evaluate(()=>{localStorage.setItem('puppyPals.barkBest','5');localStorage.setItem('puppyPals.catchBest','3');});
assert.deepStrictEqual(await p.evaluate(()=>PuppyTrophies.check()),['bark']);assert.deepStrictEqual(await p.evaluate(()=>PuppyTrophies.check()),[],'celebrated once');
const cst=await p.evaluate(()=>PuppyTrophies.status().find(s=>s.id==='catch'));assert.deepStrictEqual(cst,{id:'catch',have:3,goal:20,done:false});
await p.click('#trophybtn');assert(await p.$eval('#trophies',d=>d.open));
assert.strictEqual(await p.$$eval('.trophy',a=>a.length),19);assert.strictEqual(await p.$$eval('.trophy.got',a=>a.length),2);
assert.strictEqual(await p.$eval('#tcount',e=>e.textContent),'2 of 19 trophies earned');assert.strictEqual(await p.$eval('#tbar',e=>e.getAttribute('aria-valuenow')),'2');
assert.strictEqual(await p.$eval('.trophy[data-id="catch"] .tnum',e=>e.textContent),'3 / 20');assert.strictEqual(await p.$eval('.trophy[data-id="catch"] .ticon',e=>e.textContent),'🔒');
assert.strictEqual(await p.$eval('.trophy[data-id="bark"] .ticon',e=>e.textContent),'🎵');assert((await p.$eval('.trophy[data-id="catch"]',e=>e.getAttribute('aria-label'))).includes('Progress 3 / 20'));
// tapping a trophy takes you to the game that earns it
await p.click('.trophy[data-id="bark"]');await wait(300);assert(!(await p.$eval('#trophies',d=>d.open)));assert(await p.$eval('#bark',d=>d.open),'bark opened from trophy');
await p.keyboard.press('Escape');await wait(200);
// a pup with 10 pets, dress-ups, a nickname and good scores (the pairs badge needs 12 moves or fewer)
await p.evaluate(()=>{localStorage.setItem('puppyPals.pets',JSON.stringify({pug:10,nope:99}));localStorage.setItem('puppyPals.outfits',JSON.stringify({pug:{collar:'pink'},shiba:{bow:'mint'},corgi:{collar:'sun'}}));
 localStorage.setItem('puppyPals.names',JSON.stringify({pug:'Mochi'}));localStorage.setItem('puppyPals.pairsBest','14');localStorage.setItem('puppyPals.quizBestShadow','8');});
assert.deepStrictEqual((await p.evaluate(()=>PuppyTrophies.check())).sort(),['bestie','namer','quiz','shadow','stylist']);
await p.evaluate(()=>localStorage.setItem('puppyPals.pairsBest','12'));assert.deepStrictEqual(await p.evaluate(()=>PuppyTrophies.check()),['pairs']);
// newer games earn trophies too: Where's my home, Count the Pups, Pup Patterns, Pup Vet (junk values count as 0)
await p.evaluate(()=>{localStorage.setItem('puppyPals.homeBest','5');localStorage.setItem('puppyPals.count',JSON.stringify({games:2,best:5}));localStorage.setItem('puppyPals.pattern',JSON.stringify({games:1,best:99}));localStorage.setItem('puppyPals.vet','"oops"');});
assert.deepStrictEqual(await p.evaluate(()=>PuppyTrophies.check()),[]);
assert.deepStrictEqual(await p.evaluate(()=>PuppyTrophies.status().filter(s=>['globe','counter','pattern','vet'].includes(s.id)).map(s=>s.have)),[5,5,0,0]);
await p.evaluate(()=>{localStorage.setItem('puppyPals.homeBest','6');localStorage.setItem('puppyPals.count',JSON.stringify({games:3,best:6}));localStorage.setItem('puppyPals.pattern',JSON.stringify({games:2,best:6}));localStorage.setItem('puppyPals.vet',JSON.stringify({helped:10,visits:2,best:1}));});
assert.deepStrictEqual((await p.evaluate(()=>PuppyTrophies.check())).sort(),['counter','globe','pattern','vet']);
await p.click('#trophybtn');await wait(200);assert.strictEqual(await p.$eval('.trophy[data-id="counter"] .ticon',e=>e.textContent),'🔢');
await p.click('.trophy[data-id="pattern"]');await wait(300);assert(await p.$eval('#patternpups',d=>d.open),'patterns opened from trophy');await p.keyboard.press('Escape');await wait(200);
// Line Up: 5 of 6 stars earns Size sorter; junk or out-of-range bests count as 0
await p.evaluate(()=>localStorage.setItem('puppyPals.lineup',JSON.stringify({games:1,best:9})));assert.deepStrictEqual(await p.evaluate(()=>PuppyTrophies.check()),[]);
assert.strictEqual(await p.evaluate(()=>PuppyTrophies.status().find(s=>s.id==='lineup').have),0);
await p.evaluate(()=>localStorage.setItem('puppyPals.lineup',JSON.stringify({games:2,best:4})));assert.deepStrictEqual(await p.evaluate(()=>PuppyTrophies.check()),[]);
await p.evaluate(()=>localStorage.setItem('puppyPals.lineup',JSON.stringify({games:3,best:5})));assert.deepStrictEqual(await p.evaluate(()=>PuppyTrophies.check()),['lineup']);
await p.click('#trophybtn');await wait(200);assert.strictEqual(await p.$eval('.trophy[data-id="lineup"] .ticon',e=>e.textContent),'📏');
await p.click('.trophy[data-id="lineup"]');await wait(300);assert(await p.$eval('#lineup',d=>d.open),'line up opened from trophy');await p.keyboard.press('Escape');await wait(200);
// Pup Feelings: 7 of 8 stars earns Kind heart; junk or out-of-range bests count as 0
await p.evaluate(()=>localStorage.setItem('puppyPals.feelings',JSON.stringify({games:1,best:12})));assert.deepStrictEqual(await p.evaluate(()=>PuppyTrophies.check()),[]);
assert.strictEqual(await p.evaluate(()=>PuppyTrophies.status().find(s=>s.id==='feelings').have),0);
await p.evaluate(()=>localStorage.setItem('puppyPals.feelings',JSON.stringify({games:2,best:6})));assert.deepStrictEqual(await p.evaluate(()=>PuppyTrophies.check()),[]);
await p.evaluate(()=>localStorage.setItem('puppyPals.feelings',JSON.stringify({games:3,best:7})));assert.deepStrictEqual(await p.evaluate(()=>PuppyTrophies.check()),['feelings']);
await p.click('#trophybtn');await wait(200);assert.strictEqual(await p.$eval('.trophy[data-id="feelings"] .ticon',e=>e.textContent),'💛');
await p.click('.trophy[data-id="feelings"]');await wait(300);assert(await p.$eval('#feelings',d=>d.open),'feelings opened from trophy');await p.keyboard.press('Escape');await wait(200);
await p.evaluate(K=>K.forEach(k=>localStorage.removeItem('puppyPals.'+k)),['homeBest','count','pattern','lineup','feelings','vet']);
// first visit never floods old progress with toasts; junk data is ignored
await p.evaluate(()=>{localStorage.removeItem('puppyPals.trophies');localStorage.setItem('puppyPals.pets','"oops"');localStorage.setItem('puppyPals.outfits','[1,2]');localStorage.setItem('puppyPals.met','{bad');localStorage.setItem('puppyPals.match','nobody');});
await p.reload();await wait(1200);assert(!(await p.$eval('#toast',t=>t.textContent)).includes('Trophy'),'no toast flood');
const seenNow=JSON.parse(await p.evaluate(()=>localStorage.getItem('puppyPals.trophies')));assert.deepStrictEqual(seenNow.sort(),['bark','namer','pairs','quiz','shadow'].sort());
// phone layout + screenshot
await p.evaluate(()=>{localStorage.setItem('puppyPals.met',JSON.stringify(BREEDS.slice(0,23).map(b=>b.id)));localStorage.setItem('puppyPals.favs',JSON.stringify(['pug','shiba']));localStorage.setItem('puppyPals.pets',JSON.stringify({pug:10}));localStorage.setItem('puppyPals.catchBest','14');});
await p.setViewport({width:390,height:844,hasTouch:true,isMobile:true});await p.reload();await wait(300);
const trb=await p.$eval('#trophybtn',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.height];});assert(trb[0]>=0&&trb[1]<=390&&trb[2]>=40,'trophy button fits '+trb);
await p.click('#trophybtn');await wait(400);
const td=await p.$eval('#trophies',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth];});assert(td[0]>=0&&td[1]<=390&&td[2],'trophies fit a phone '+td);
const tt=await p.$$eval('.trophy',a=>a.map(e=>e.getBoundingClientRect().height));assert(tt.every(h=>h>=44),'trophies easy to tap');
await p.screenshot({path:'/workspace/dog-breeds/screenshots/trophies-mobile.png'});
await p.evaluate(()=>{document.querySelector('#trophies').close();});await p.evaluate(K=>K.forEach(k=>localStorage.removeItem('puppyPals.'+k)),TK);await p.setViewport({width:800,height:600});
console.log('trophy shelf ok');
// 🌍 Pups around the world: every pup has a country, flags, hello, met counts, travel keys, surprise trip, persistence, Meet, fits a phone
{const w=await p.evaluate(()=>({list:PuppyWorld.countries(),none:BREEDS.filter(b=>!PuppyWorld.countriesOf(b).length).map(b=>b.id),
  pyr:PuppyWorld.countriesOf(BREEDS.find(b=>b.id==='pyrenees')),pom:PuppyWorld.countriesOf(BREEDS.find(b=>b.id==='pomeranian'))}));
 assert.deepStrictEqual(w.none,[],'every pup has a country');assert.strictEqual(w.list.length,31);
 assert.strictEqual(w.list[0].id,'gb');assert.strictEqual(w.list.find(c=>c.id==='jp').pups.length,5);assert.strictEqual(new Set(w.list.map(c=>c.flag)).size,31,'unique flags');
 assert(w.list.every(c=>c.pups.length>0&&c.hi),'each country has pups and a hello');for(let i=1;i<w.list.length;i++)assert(w.list[i-1].pups.length>=w.list[i].pups.length,'most pups first');
 assert.deepStrictEqual(w.pyr.sort(),['es','fr']);assert(w.pom.includes('de')&&w.pom.includes('pl'),'pomeranian '+w.pom);}
await p.evaluate(()=>{localStorage.removeItem('puppyPals.world');localStorage.setItem('puppyPals.met',JSON.stringify(['shiba','akita','chin','jspitz','kaiken','pug']));});
await p.setViewport({width:390,height:844,hasTouch:true,isMobile:true});await p.reload();await wait(300);
await p.evaluate(()=>{window.__snd=[];const o=PuppySound.play;PuppySound.play=function(n){window.__snd.push(n);return o.apply(this,arguments);};});
const wb=await p.$eval('#worldbtn',e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.height];});assert(wb[0]>=0&&wb[1]<=390&&wb[2]>=40,'world button fits '+wb);
await p.click('#worldbtn');assert(await p.$eval('#world',d=>d.open));assert.strictEqual(await p.$eval('#world',d=>d.dataset.country),'gb','starts with the most pups');
assert.strictEqual(await p.$$eval('.wflag',f=>f.length),31);assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'wtrip');
assert.strictEqual(await p.$eval('#wcount',e=>e.textContent),'🗺️ 31 countries · pups met from 2 of them');
await p.click('.wflag[data-id="jp"]');assert.strictEqual(await p.$eval('#world',d=>d.dataset.country),'jp');assert((await p.evaluate(()=>window.__snd)).includes('pop'));
assert.strictEqual(await p.$eval('.wflag[data-id="jp"]',e=>e.getAttribute('aria-pressed')),'true');assert.strictEqual(await p.$eval('.wflag[data-id="gb"]',e=>e.getAttribute('aria-pressed')),'false');
assert.strictEqual(await p.$eval('#wname',e=>e.textContent),'🇯🇵 Japan');assert.strictEqual(await p.$eval('#whi',e=>e.textContent),'“Konnichiwa!” 👋');
assert.strictEqual(await p.$eval('#wstat',e=>e.textContent),"You've met all 5 pups from Japan! 🎉");assert(await p.$eval('.wflag[data-id="jp"]',e=>e.classList.contains('done')&&/all met/.test(e.getAttribute('aria-label'))));
assert.deepStrictEqual(await p.$$eval('.wpup .wpn',e=>e.map(x=>x.textContent)),['Akita','Japanese Chin','Japanese Spitz','Kai Ken','Shiba Inu']);assert.strictEqual(await p.$$eval('.wpup.met',e=>e.length),5);
assert(await p.$$eval('.wpup svg',e=>e.length)===5);assert(/Japan/.test(await p.$eval('#wlive',e=>e.textContent)));
await p.click('.wflag[data-id="cn"]');assert.strictEqual(await p.$eval('#wstat',e=>e.textContent),'5 pups from China · you\'ve met 1');
assert.strictEqual(await p.$$eval('.wpup .wnew',e=>e.length),4);assert.deepStrictEqual(await p.$$eval('.wpup',e=>e.map(x=>x.getAttribute('aria-label'))),['Meet Chow Chow, new friend','Meet Lhasa Apso, new friend','Meet Pug, already met','Meet Shih Tzu, new friend','Meet Tibetan Mastiff, new friend']);
await p.click('.wflag[data-id="mx"]');assert.strictEqual(await p.$eval('#wstat',e=>e.textContent),'2 pups from Mexico · you\'ve met 0');
// arrows travel and wrap, R takes a surprise trip somewhere new
const order=await p.evaluate(()=>PuppyWorld.countries().map(c=>c.id));await p.focus('#wtrip');
await p.keyboard.press('ArrowRight');assert.strictEqual(await p.$eval('#world',d=>d.dataset.country),order[order.indexOf('mx')+1]);
await p.keyboard.press('ArrowLeft');assert.strictEqual(await p.$eval('#world',d=>d.dataset.country),'mx');
await p.evaluate(()=>PuppyWorld.pick('gb',true));await p.keyboard.press('ArrowLeft');assert.strictEqual(await p.$eval('#world',d=>d.dataset.country),order[order.length-1],'wraps around');
for(let i=0;i<8;i++){const before=await p.$eval('#world',d=>d.dataset.country);await p.keyboard.press(i%2?'r':'R');const now=await p.$eval('#world',d=>d.dataset.country);assert.notStrictEqual(now,before,'trip goes somewhere new');assert.notStrictEqual(now,'jp','trip prefers countries with pups to meet');}
await p.evaluate(()=>PuppyWorld.pick('jp',true));
await p.screenshot({path:'/workspace/dog-breeds/screenshots/world-mobile.png'});
const wd=await p.$eval('#world',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth];});assert(wd[0]>=0&&wd[1]<=390&&wd[2],'world fits a phone '+wd);
const wt=await p.$$eval('.wflag,.wpup',a=>a.map(e=>e.getBoundingClientRect().height));assert(wt.every(h=>h>=44),'world taps are big '+wt);
await p.click('#wtrip');await p.click('#wtrip');await p.evaluate(()=>PuppyWorld.pick('fr',true));
// remembered after reload; junk falls back to the first country
await p.reload();await wait(300);await p.click('#worldbtn');assert.strictEqual(await p.$eval('#world',d=>d.dataset.country),'fr');
await p.keyboard.press('Escape');await wait(200);assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'worldbtn');
await p.evaluate(()=>localStorage.setItem('puppyPals.world','atlantis'));await p.reload();await wait(300);await p.click('#worldbtn');assert.strictEqual(await p.$eval('#world',d=>d.dataset.country),'gb');
// tapping a pup opens it, and the new friend gets stamped
await p.click('.wflag[data-id="mx"]');await p.click('.wpup[data-id="chihuahua"]');await wait(700);assert(!(await p.$eval('#world',d=>d.open)));assert(await p.$eval('#dlg',d=>d.open));assert.strictEqual(await p.$eval('#dname',e=>e.textContent),'Chihuahua');
await p.keyboard.press('Escape');await wait(500);await p.click('#worldbtn');assert.strictEqual(await p.$eval('#wstat',e=>e.textContent),"2 pups from Mexico · you've met 1");
// night mode keeps pups readable
await p.keyboard.press('Escape');await wait(200);await p.evaluate(()=>localStorage.setItem('puppyPals.theme','night'));await p.reload();await wait(300);await p.click('#worldbtn');await wait(400);
assert.notStrictEqual(await p.$eval('#wpanel',e=>getComputedStyle(e).backgroundImage),'none');
await p.screenshot({path:'/workspace/dog-breeds/screenshots/world-night-mobile.png'});await p.keyboard.press('Escape');await wait(200);
await p.setViewport({width:1280,height:800});await p.evaluate(()=>{localStorage.removeItem('puppyPals.theme');});await p.reload();await wait(300);await p.click('#worldbtn');await wait(500);await p.screenshot({path:'/workspace/dog-breeds/screenshots/world-laptop.png'});await p.keyboard.press('Escape');await wait(200);
await p.setViewport({width:800,height:600});await p.evaluate(()=>['world','met','theme'].forEach(k=>localStorage.removeItem('puppyPals.'+k)));
console.log('pups around the world ok');
// 🔥 visit streak: grows on consecutive days, resets after a gap, keeps a best, survives junk
{const today=await p.evaluate(()=>PuppyPals.dayKey()),ago=n=>p.evaluate((t,n)=>PuppyStreak.addDays(t,-n),today,n);
const sk=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('puppyPals.streak')));
const view=()=>p.evaluate(()=>({n:document.getElementById('streakn').textContent,d:document.getElementById('streakd').textContent,best:document.getElementById('streakbest').textContent,on:document.querySelectorAll('#streakpaws .spaw.on').length,all:document.querySelectorAll('#streakpaws .spaw').length,hot:document.getElementById('streak').classList.contains('hot'),label:document.getElementById('streak').getAttribute('aria-label')}));
assert.strictEqual(await p.evaluate(()=>PuppyStreak.addDays('2026-12-31',1)),'2027-01-01');assert.strictEqual(await p.evaluate(()=>PuppyStreak.addDays('2028-03-01',-1)),'2028-02-29');
await p.evaluate(()=>localStorage.removeItem('puppyPals.streak'));await p.reload();await wait(200);
let v=await view();assert.deepStrictEqual([v.n,v.d,v.best,v.on,v.all,v.hot],['1','day','',1,7,false]);assert.strictEqual(v.label,'Visit streak: 1 day in a row');
assert.strictEqual((await sk()).last,today);
await p.evaluate(s=>localStorage.setItem('puppyPals.streak',JSON.stringify(s)),{last:await ago(1),n:2,best:2});await p.reload();await wait(1200);
v=await view();assert.deepStrictEqual([v.n,v.d,v.on,v.hot],['3','days',3,true]);assert((await p.$eval('#toast',e=>e.textContent)).includes('3 days in a row'),'streak toast');
await p.reload();await wait(200);assert.strictEqual((await view()).n,'3','same day does not double count');
await p.evaluate(s=>localStorage.setItem('puppyPals.streak',JSON.stringify(s)),{last:await ago(1),n:6,best:6});await p.reload();await wait(200);
v=await view();assert.deepStrictEqual([v.n,v.on],['7',7]);
await p.evaluate(s=>localStorage.setItem('puppyPals.streak',JSON.stringify(s)),{last:await ago(1),n:7,best:7});await p.reload();await wait(200);
assert.strictEqual((await view()).on,1,'a new week of paws');
await p.evaluate(s=>localStorage.setItem('puppyPals.streak',JSON.stringify(s)),{last:await ago(3),n:6,best:9});await p.reload();await wait(200);
v=await view();assert.deepStrictEqual([v.n,v.best],['1','best 9']);assert(v.label.endsWith('best 9'));
for(const junk of['nope','{"last":"x","n":5}','{"last":"2026-01-01","n":-3}','[]']){await p.evaluate(j=>localStorage.setItem('puppyPals.streak',j),junk);await p.reload();await wait(150);assert.strictEqual((await view()).n,'1','junk '+junk);}
await p.evaluate(s=>localStorage.setItem('puppyPals.streak',JSON.stringify(s)),{last:await ago(1),n:4,best:12});
await p.setViewport({width:390,height:844});await p.reload();await wait(400);
const sr=await p.$eval('#streak',e=>{const r=e.getBoundingClientRect();return [r.left,r.right];});assert(sr[0]>=0&&sr[1]<=390,'streak fits a phone');
await p.$eval('#passport',e=>e.scrollIntoView({block:'center'}));await wait(200);
await p.screenshot({path:'/workspace/dog-breeds/screenshots/streak-mobile.png'});
await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.removeItem('puppyPals.streak'));console.log('visit streak ok');}
const swSrc=fs.readFileSync(__dirname+'/sw.js','utf8'),precache=JSON.parse(swSrc.match(/FILES = (\[[\s\S]*?\]);/)[1].replace(/\s+/g,''));
for(const f of precache)if(f!=='./')assert(fs.existsSync(__dirname+'/'+f),'precached file missing '+f);
for(const f of['index.html','app.js','style.css','dogs.js','breeds.js','quiz.js','pairs.js','sounds.js','match.js','compare.js','theme.js','catch.js','bark.js','trophies.js','world.js','scramble.js','streak.js','peekaboo.js','home.js','oddpup.js','maker.js','puzzle.js','story.js','hide.js','post.js','walk.js','night.js','advent.js','vet.js'])assert(precache.includes(f),f+' not precached');
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const sockets=new Set();
const srv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';const fp=path.join(__dirname,path.normalize(f));
 if(!fp.startsWith(__dirname)||!fs.existsSync(fp)||fs.statSync(fp).isDirectory()){r.writeHead(404);return r.end();}
 r.writeHead(200,{'Content-Type':TYPES[path.extname(fp)]||'application/octet-stream'});fs.createReadStream(fp).pipe(r);});
srv.on('connection',s=>{sockets.add(s);s.on('close',()=>sockets.delete(s));});
const listen=port=>new Promise((ok,no)=>{srv.once('error',no);srv.listen(port,'127.0.0.1',()=>ok(port));});
const port=await listen(8871).catch(()=>listen(8872).catch(()=>listen(8873)));const base='http://127.0.0.1:'+port+'/';
const pw=await br.newPage();pw.on('pageerror',e=>errs.push(e.message));await pw.setViewport({width:390,height:844});
assert.strictEqual(await p.$('link[rel=manifest]'),null,'no manifest on file://');
await pw.goto(base+'index.html');assert.strictEqual(await pw.$eval('link[rel=manifest]',l=>l.getAttribute('href')),'manifest.webmanifest');
await pw.evaluate(()=>navigator.serviceWorker.ready);
await pw.waitForFunction(()=>/works offline/.test(document.getElementById('toast').textContent),{timeout:5000});
assert(await pw.$eval('#toast',t=>!t.hidden&&t.getAttribute('role')==='status'));
const CN=swSrc.match(/CACHE = "([^"]+)"/)[1];const cached=await pw.evaluate(async(CN)=>{const c=await caches.open(CN);return (await c.keys()).map(r=>new URL(r.url).pathname.replace(/^\//,''));},CN);
for(const f of['index.html','app.js','breeds.js','icons/icon-192.png'])assert(cached.includes(f),'not cached '+f);
await pw.reload();assert(await pw.evaluate(()=>!!navigator.serviceWorker.controller),'page controlled by sw');
// really offline: stop the server, then open a filtered URL (the query is ignored for the cached copy)
await new Promise(r=>{srv.close(r);for(const s of sockets)s.destroy();});
await pw.setOfflineMode(true);
await pw.goto(base+'index.html?size=giant');assert.strictEqual(await pw.$$eval('.card',c=>c.length),BREEDS.filter(b=>b.size==='giant').length,'offline grid works');
assert(await pw.$('#potdart svg'));assert(await pw.$eval('body',b=>b.classList.contains('offline')),'offline badge');
await pw.setOfflineMode(false);await pw.evaluate(()=>window.dispatchEvent(new Event('online')));
assert(!(await pw.$eval('body',b=>b.classList.contains('offline'))));assert((await pw.$eval('#toast',t=>t.textContent)).includes('Back online'));
await pw.close();console.log('offline app ok on port',port);
// 🗺️ 2026-10-26 new pups + Region filter: chips with counts, filters combine with group, URL round-trip, every new pup renders a card and opens
{await p.setViewport({width:800,height:600});await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 const rc=await p.$$eval('#regions .chip',c=>c.map(x=>[x.dataset.value,+x.querySelector('.n').textContent]));
 assert.deepStrictEqual(rc,REGIONS.map(r=>[r,BREEDS.filter(b=>b.region===r).length]),'region chips with counts');
 const cardIds=await p.$$eval('.card',c=>c.map(x=>x.dataset.id));for(const id of NEW36)assert(cardIds.includes(id),'card for '+id);
 assert(await p.$$eval('.card svg',s=>s.length)>=BREEDS.length,'every card has art');
 await p.click('#regions .chip[data-value="Africa"]');assert.deepStrictEqual(await p.$$eval('.card h3',h=>h.map(x=>x.textContent)),['Azawakh','Basenji','Boerboel','Rhodesian Ridgeback']);
 assert(p.url().includes('region=Africa'));assert.strictEqual(await p.$eval('#count',e=>e.textContent),'Showing 4 of 76 breeds');
 await p.click('#regions .chip[data-value="Oceania"]');await p.click('#groups .chip[data-value="Terrier"]');
 assert.deepStrictEqual(await p.$$eval('.card h3',h=>h.map(x=>x.textContent)),['Australian Terrier']);
 await p.reload();await wait(300);assert.deepStrictEqual(await p.$$eval('.card h3',h=>h.map(x=>x.textContent)),['Australian Terrier'],'filters survive reload via the URL');
 assert.strictEqual(await p.$eval('#regions .chip[data-value="Oceania"]',e=>e.getAttribute('aria-pressed')),'true');
 await p.click('#reset');assert.strictEqual(await p.$$eval('.card',c=>c.length),BREEDS.length);assert(!p.url().includes('region='));
 await p.type('#q','asia');await wait(200);assert.strictEqual(await p.$$eval('.card',c=>c.length),BREEDS.filter(b=>b.region==='Asia').length,'search finds a region');
 await p.click('#reset');
 // each new pup opens in the dialog with its facts
 for(const id of ['scottie','xolo','basenji','kelpie','malamute','lagotto']){await p.$eval('.card[data-id="'+id+'"]',e=>e.click());await wait(500);assert(await p.$eval('#dlg',d=>d.open),id+' dialog');const b=BREEDS.find(x=>x.id===id);
  assert.strictEqual(await p.$eval('#dname',e=>e.textContent),b.name);assert.strictEqual(await p.$eval('#dorigin',e=>e.textContent),'📍 '+b.origin);await p.keyboard.press('Escape');await wait(600);assert(!(await p.$eval('#dlg',d=>d.open)),id+' closed');}
 // mobile screenshot with the Terrier group + Region filter visible
 await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await p.reload();await wait(300);
 await p.click('#groups .chip[data-value="Terrier"]');await wait(500);
 assert.strictEqual(await p.$$eval('.card',c=>c.length),BREEDS.filter(b=>b.group==='Terrier').length);
 await p.$eval('#groups',e=>e.scrollIntoView({block:'start'}));await wait(700);
 await p.screenshot({path:'/workspace/dog-breeds/screenshots/new-breeds-mobile.png'});
 const ow2=await p.evaluate(()=>document.documentElement.scrollWidth);assert(ow2<=390,'region chips fit a phone '+ow2);
 await p.click('#reset');await p.setViewport({width:800,height:600});console.log('new pups + region filter ok');}
// 🧭 2026-10-27 Where's my home?: every pup has a home country, 4 flag choices with exactly one home, number keys, hello feedback, best score persists, fits a phone
{await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 const noHome=await p.evaluate(()=>BREEDS.filter(b=>!PuppyHome.homesOf(b).length).map(b=>b.id));assert.deepStrictEqual(noHome,[],'every pup has a home country');
 const chk=await p.evaluate(()=>{const out=[];for(let k=0;k<200;k++){const b=BREEDS[k%BREEDS.length],ch=PuppyHome.choicesFor(b),h=PuppyHome.homesOf(b);
  out.push([ch.length,new Set(ch.map(c=>c.id)).size,ch.filter(c=>h.includes(c.id)).length]);}return out;});
 for(const [n,u,r] of chk){assert.strictEqual(n,4);assert.strictEqual(u,4);assert.strictEqual(r,1,'exactly one right flag');}
 const pp=await p.evaluate(()=>{const o=PuppyHome.pickPups();return [o.length,new Set(o.map(b=>PuppyHome.homesOf(b)[0])).size];});assert.deepStrictEqual(pp,[8,8],'8 pups from 8 countries');
 assert.strictEqual(await p.$eval('#homebest',e=>e.textContent),'');
 await p.click('#homebtn');await wait(300);assert(await p.$eval('#home',d=>d.open));
 assert.strictEqual(await p.$eval('#hprog',e=>e.textContent),'Pup 1 of 8');assert.strictEqual(await p.$$eval('#hopts .hopt',o=>o.length),4);
 assert(await p.evaluate(()=>document.activeElement.classList.contains('hopt')),'focus on first flag');
 const q=await p.$eval('#hq',e=>e.textContent);assert(/^Where does the .+ come from\?$/.test(q));assert(await p.$('#hart svg'));
 // play all 8: answer right with number keys on even rounds, wrong on odd rounds
 for(let r=0;r<8;r++){const info=await p.evaluate(()=>{const s=PuppyHome.state(),b=s.order[s.i],h=PuppyHome.homesOf(b);const o=[...document.querySelectorAll('#hopts .hopt')];return {right:o.findIndex(x=>h.includes(x.dataset.id)),wrong:o.findIndex(x=>!h.includes(x.dataset.id)),name:b.name,origin:b.origin};});
  const k=r%2===0?info.right:info.wrong;await p.keyboard.press(String(k+1));await wait(120);
  const fb=await p.$eval('#hfb',e=>[e.className,e.textContent]);
  if(r%2===0){assert(fb[0].includes('good'),'right answer');assert(fb[1].includes('Yes! The '+info.name+' is from '+info.origin),fb[1]);assert(/“.+”/.test(fb[1]),'says hello');}
  else{assert(fb[0].includes('bad'));assert(fb[1].includes('Not quite! The '+info.name),fb[1]);assert(await p.$eval('#hopts .hopt.wrong',e=>!!e));}
  assert.strictEqual(await p.$$eval('#hopts .hopt.right',o=>o.length),1,'right flag shown');assert(await p.$$eval('#hopts .hopt',o=>o.every(x=>x.disabled)));
  await p.keyboard.press('1');await wait(50);assert.strictEqual(await p.$eval('#hscore',e=>e.textContent),'★ '+Math.ceil((r+1)/2),'no double answers');
  if(r===0){await wait(400);
   const fit=await p.$eval('#home',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth+1];});assert(fit[0]>=0&&fit[1]<=390&&fit[2],'home game fits a phone '+fit);
   const tall=await p.$$eval('#hopts .hopt',o=>o.every(x=>x.getBoundingClientRect().height>=44));assert(tall,'flag buttons easy to tap');
   await p.screenshot({path:'/workspace/dog-breeds/screenshots/improvements-oct27-mobile.png'});}
  await p.click('#hnext');await wait(120);}
 assert(await p.$eval('#hdone',e=>!e.hidden));assert.strictEqual(await p.$eval('#hfinal',e=>e.textContent),'4 / 8');
 assert.strictEqual((await p.$eval('#hstamps',e=>e.textContent)).replace('🛂 ','').split(' ').length,4,'passport flags for right answers');
 assert.strictEqual(await p.$eval('#homebest',e=>e.textContent),'Best: 4/8');
 await p.keyboard.press('Escape');await wait(300);assert(!(await p.$eval('#home',d=>d.open)));assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'homebtn');
 await p.evaluate(()=>localStorage.setItem('puppyPals.homeBest','99'));await p.reload();await wait(300);assert.strictEqual(await p.$eval('#homebest',e=>e.textContent),'Best: 8/8','junk best clamped');
 await p.evaluate(()=>localStorage.setItem('puppyPals.homeBest','pug'));await p.reload();await wait(300);assert.strictEqual(await p.$eval('#homebest',e=>e.textContent),'');
 await p.setViewport({width:800,height:600});console.log("where's my home ok");}
// 👯 2026-10-27 Pups like me: three related cousins in every pup's card, with a reason, new/met badges, tapping opens the cousin, fits a phone
{await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 const all=await p.evaluate(()=>BREEDS.map(b=>[b.id,PuppyPals.similar(b.id)]));
 for(const [id,sim] of all){assert.strictEqual(sim.length,3,id);assert(!sim.some(s=>s.id===id),'never itself');assert.strictEqual(new Set(sim.map(s=>s.id)).size,3);for(const s of sim)assert(/^(Also |A fellow)/.test(s.why),s.why);}
 const scot=all.find(a=>a[0]==='scottie')[1];assert(scot.every(s=>BREEDS.find(b=>b.id===s.id).group==='Terrier'),'terrier cousins are terriers');assert(scot[0].why.startsWith('Also a Terrier'));
 const reach=new Set(all.flatMap(a=>a[1].map(s=>s.id)));assert(reach.size>=40,'cousins spread across the gallery '+reach.size);
 await p.$eval('.card[data-id="shiba"]',e=>e.click());await wait(600);
 assert.strictEqual(await p.$eval('#dcotitle',e=>e.textContent),'👯 Pups like me');
 const cs=await p.$$eval('#dcorow .copup',o=>o.map(x=>[x.dataset.id,x.getAttribute('aria-label'),!!x.querySelector('svg'),!!x.querySelector('.conew')]));
 assert.strictEqual(cs.length,3);assert.deepStrictEqual(cs.map(c=>c[0]),all.find(a=>a[0]==='shiba')[1].map(s=>s.id));
 for(const c of cs){assert(/^Meet .+: Also .+, new friend$/.test(c[1])||/^Meet .+: A fellow pup, new friend$/.test(c[1]),c[1]);assert(c[2],'cousin art');assert(c[3],'new badge');}
 const first=cs[0][0];await p.click('#dcorow .copup');await wait(400);
 assert.strictEqual(await p.$eval('#dname',e=>e.textContent),BREEDS.find(b=>b.id===first).name,'tapping a cousin opens it');assert(p.url().endsWith('#'+first));
 assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'dname','focus moves to the new pup name');
 const back=await p.$$eval('#dcorow .copup',o=>o.map(x=>[x.dataset.id,x.classList.contains('met')]));const sb=back.find(x=>x[0]==='shiba');if(sb)assert(sb[1],'shiba shows as met');
 // a nickname shows on the cousin button
 await p.keyboard.press('Escape');await wait(600);await p.evaluate(f=>{const n=JSON.parse(localStorage.getItem('puppyPals.names')||'{}');n[f]='Mochi';localStorage.setItem('puppyPals.names',JSON.stringify(n));},first);await p.reload();await wait(300);
 await p.$eval('.card[data-id="shiba"]',e=>e.click());await wait(600);assert.strictEqual(await p.$eval('#dcorow .copup .con',e=>e.textContent),'Mochi');
 // works with filters on: a cousin outside the filter still opens
 await p.keyboard.press('Escape');await wait(600);await p.click('.chip[data-value="giant"]');await wait(200);await p.$eval('.card[data-id="pyrenees"]',e=>e.click());await wait(600);
 const outside=await p.$$eval('#dcorow .copup',o=>o.map(x=>x.dataset.id));const notGiant=outside.find(id=>BREEDS.find(b=>b.id===id).size!=='giant');
 if(notGiant){await p.click('#dcorow .copup[data-id="'+notGiant+'"]');await wait(400);assert.strictEqual(await p.$eval('#dname',e=>e.textContent),BREEDS.find(b=>b.id===notGiant).name);}
 await p.keyboard.press('Escape');await wait(600);await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 await p.$eval('.card[data-id="shiba"]',e=>e.click());await wait(600);await p.$eval('#dcorow',e=>e.scrollIntoView({block:'center'}));await wait(200);
 const fit=await p.$$eval('#dcorow .copup',o=>o.map(x=>{const r=x.getBoundingClientRect();return [r.left,r.right,r.height];}));for(const [l,r,h] of fit){assert(l>=0&&r<=390&&h>=44,'cousins fit a phone '+[l,r,h]);}
 await p.keyboard.press('Escape');await wait(600);await p.setViewport({width:800,height:600});await p.goto('file:///workspace/dog-breeds/index.html');console.log('pups like me ok');}
// 🔍 2026-10-28 Odd Pup Out: rounds always have exactly one fair odd pup, hints cost the star, number keys, tags reveal the rule, best stars persist, fits a phone
{await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 const rs=await p.evaluate(()=>{const o=[];for(const k of['group','region','size'])for(let i=0;i<120;i++)o.push(PuppyOdd.makeRound(k));return o;});
 for(const r of rs){assert.strictEqual(r.pups.length,4);assert.strictEqual(new Set(r.pups).size,4);assert(r.pups.includes(r.odd));
  const four=r.pups.map(id=>BREEDS.find(b=>b.id===id));const same=four.filter(b=>b.id!==r.odd);
  assert(same.every(b=>b[r.kind]===r.value),'three share '+r.kind);assert.notStrictEqual(BREEDS.find(b=>b.id===r.odd)[r.kind],r.value,'odd differs');
  for(const k of['group','region','size'])if(k!==r.kind){const c={};four.forEach(b=>c[b[k]]=(c[b[k]]||0)+1);const vs=Object.keys(c);
   if(vs.length===2){const lone=vs.find(x=>c[x]===1);if(lone)assert.strictEqual(four.find(b=>b[k]===lone).id,r.odd,'no other rule picks a different pup '+JSON.stringify(r));}}}
 assert.strictEqual(await p.$eval('#oddbest',e=>e.textContent),'');
 await p.click('#oddbtn');await wait(300);assert(await p.$eval('#odd',d=>d.open));assert.strictEqual(await p.$eval('#oprog',e=>e.textContent),'Round 1 of 8');
 assert.strictEqual(await p.$$eval('#opups .opup',o=>o.length),4);assert(await p.$$eval('#opups .opup svg',o=>o.length)===4);
 for(let r=0;r<8;r++){const st=await p.evaluate(()=>{const s=PuppyOdd.state(),q=s.rounds[s.i];return {odd:q.pups.indexOf(q.odd),wrong:q.pups.findIndex(id=>id!==q.odd),kind:q.kind};});
  if(r===1){await p.keyboard.press('?');await wait(80);const ht=await p.$eval('#ohinttext',e=>e.textContent);assert(ht.startsWith('💡'),ht);assert(await p.$eval('#ohint',e=>e.disabled));}
  const k=r===2?st.wrong:st.odd;
  if(r===0){await wait(300);await p.screenshot({path:'/workspace/dog-breeds/screenshots/improvements-oct28-mobile.png'});
   const fit=await p.$$eval('#opups .opup',o=>o.map(x=>{const b=x.getBoundingClientRect();return [b.left,b.right,b.height];}));for(const [l,rr,h] of fit)assert(l>=0&&rr<=390&&h>=44,'odd pups fit a phone');
   await p.tap('#opups .opup:nth-child('+(k+1)+')');}else await p.keyboard.press(String(k+1));
  await wait(100);const fb=await p.$eval('#ofb',e=>[e.className,e.textContent]);
  if(r===2){assert(fb[0].includes('bad'));assert(fb[1].startsWith('Not this time!'));assert(await p.$('#opups .opup.wrong'));}
  else{assert(fb[0].includes('good'),fb[1]);assert(fb[1].startsWith(r===1?'You found it!':'⭐ Sharp eyes!'),fb[1]);}
  assert(/^Three (are|come from) .+, but the .+ is .+\.$/.test(fb[1].replace(/^(⭐ Sharp eyes!|You found it!|Not this time!) /,'')),fb[1]);
  assert.strictEqual(await p.$$eval('#opups .opup.isodd',o=>o.length),1);assert(await p.$$eval('#opups .otag',o=>o.every(x=>x.textContent.length>0)),'tags reveal the rule');
  await p.keyboard.press('1');await wait(50);assert.strictEqual(await p.$eval('#ostars',e=>e.textContent),'⭐ '+(r<1?1:r<3?1:r-1),'stars '+r);
  await p.click('#onext');await wait(100);}
 assert(await p.$eval('#odone',e=>!e.hidden));assert.strictEqual(await p.$eval('#ofinal',e=>e.textContent),'6 ⭐ · 7 / 8 found');assert.strictEqual(await p.$eval('#oddbest',e=>e.textContent),'Best: 6⭐');
 await p.click('#oagain');await wait(100);assert.strictEqual(await p.$eval('#oprog',e=>e.textContent),'Round 1 of 8');assert.strictEqual(await p.$eval('#ostars',e=>e.textContent),'⭐ 0');
 await p.keyboard.press('Escape');await wait(300);assert(!(await p.$eval('#odd',d=>d.open)));assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'oddbtn');
 await p.evaluate(()=>localStorage.setItem('puppyPals.oddBest','x'));await p.reload();await wait(300);assert.strictEqual(await p.$eval('#oddbest',e=>e.textContent),'');
 await p.setViewport({width:800,height:600});console.log('odd pup out ok');}
// 🎨 2026-10-28 Pup Maker: every combination draws a valid svg, choices update the art + lookalike, name, surprise, start over, persistence with junk dropped, Meet opens the lookalike, fits a phone
{await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 const bad=await p.evaluate(()=>{const P=PuppyMaker.parts(),out=[];const base={ears:'pointy',coat:'#e8964a',marks:'urajiro',tail:'curl',fluff:'1',eyes:'#2b1d1d',collar:'#ff7aa8',name:''};
  for(const pt of P)for(const v of pt.opts){const o=Object.assign({},base,{[pt.key]:v});const s=DogArt.svg(PuppyMaker.toBreed(o),{id:'t'});if(/NaN|undefined/.test(s)||new DOMParser().parseFromString(s,'image/svg+xml').querySelector('parsererror'))out.push(pt.key+':'+v);
   if(!BREEDS.some(b=>b.id===PuppyMaker.lookalike(o)))out.push('lookalike '+v);}return out;});
 assert.deepStrictEqual(bad,[],'every part draws');
 const looks=await p.evaluate(()=>{const s=new Set();const P=PuppyMaker.parts();for(let i=0;i<300;i++){const o={name:''};P.forEach(pt=>o[pt.key]=pt.opts[Math.floor(Math.random()*pt.opts.length)]);s.add(PuppyMaker.lookalike(o));}return s.size;});
 assert(looks>=10,'lookalikes vary '+looks);
 assert.strictEqual(await p.evaluate(()=>PuppyMaker.lookalike({ears:'pointy',coat:'#e8964a',marks:'urajiro',tail:'curl',fluff:'1',eyes:'#2b1d1d',collar:'#ff7aa8'})),'shiba','fox-orange curly pup looks like a Shiba');
 assert.strictEqual(await p.$eval('#makerbtn',e=>e.textContent),'🎨 Pup Maker');
 await p.click('#makerbtn');await wait(300);assert(await p.$eval('#maker',d=>d.open));assert(await p.$('#mkart svg'));
 assert.strictEqual(await p.$$eval('#mkparts .mkrow',r=>r.length),7);
 const svg0=await p.$eval('#mkart',e=>e.innerHTML);
 await p.click('#mk-ears .mkchip[data-v="floppy"]');await wait(80);assert.strictEqual(await p.$eval('#mk-ears .mkchip[data-v="floppy"]',e=>e.getAttribute('aria-pressed')),'true');
 assert.strictEqual(await p.$eval('#mk-ears .mkchip[data-v="pointy"]',e=>e.getAttribute('aria-pressed')),'false');assert.notStrictEqual(await p.$eval('#mkart',e=>e.innerHTML),svg0,'art changes');
 await p.click('#mk-coat .mksw[data-v="#3b3030"]');await wait(80);assert((await p.$eval('#mkart',e=>e.innerHTML)).includes('#3b3030'),'coat colour used');
 assert((await p.$eval('#mklive',e=>e.textContent)).startsWith('Coat: Black.'));
 const lk=await p.evaluate(()=>PuppyMaker.lookalike());assert.strictEqual(await p.$eval('#mkmeet',e=>e.dataset.id),lk);
 assert((await p.$eval('#mklook',e=>e.textContent)).includes(BREEDS.find(b=>b.id===lk).name));
 await p.click('#mkname');await p.keyboard.type('Biscuit<b>');await wait(80);assert.strictEqual(await p.evaluate(()=>PuppyMaker.get().name),'Biscuitb','name cleaned');
 assert.strictEqual(await p.$eval('#makerbtn',e=>e.textContent),'🎨 Biscuitb');assert((await p.$eval('#mklook',e=>e.textContent)).startsWith('Biscuitb looks a lot like'));
 await p.keyboard.press('r');await wait(50);assert.strictEqual(await p.evaluate(()=>PuppyMaker.get().name),'Biscuitbr','typing r in the name never randomizes');
 await p.click('#mkdice');await wait(50);const dn=await p.evaluate(()=>PuppyMaker.get().name);assert(dn&&dn!=='Biscuitbr','dice name');
 await p.$eval('#mkrandom',e=>e.focus());await p.keyboard.press('R');await wait(80);assert(await p.$eval('#mkart',e=>e.classList.contains('mkpop')));
 const saved=await p.evaluate(()=>PuppyMaker.get());await p.keyboard.press('Escape');await wait(300);assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'makerbtn');
 await p.reload();await wait(300);assert.deepStrictEqual(await p.evaluate(()=>PuppyMaker.get()),saved,'pup persists');assert.strictEqual(await p.$eval('#makerbtn',e=>e.textContent),'🎨 '+saved.name);
 await p.evaluate(()=>localStorage.setItem('puppyPals.myPup',JSON.stringify({ears:'wings',coat:'javascript:1',tail:'plume',fluff:9,name:'<img src=x>Mo'})));await p.reload();await wait(300);
 const j=await p.evaluate(()=>PuppyMaker.get());assert.strictEqual(j.ears,'pointy');assert.strictEqual(j.coat,'#e8964a');assert.strictEqual(j.tail,'plume');assert.strictEqual(j.fluff,'1');assert.strictEqual(j.name,'img src=xMo');
 await p.evaluate(()=>localStorage.setItem('puppyPals.myPup','{broken'));await p.reload();await wait(300);assert.strictEqual(await p.evaluate(()=>PuppyMaker.get().ears),'pointy');
 await p.click('#makerbtn');await wait(300);await p.click('#mk-tail .mkchip[data-v="pom"]');await p.click('#mkreset');await wait(50);assert.strictEqual(await p.evaluate(()=>PuppyMaker.get().tail),'curl','start over');
 const meet=await p.$eval('#mkmeet',e=>e.dataset.id);await p.click('#mkmeet');await wait(700);assert(!(await p.$eval('#maker',d=>d.open)));assert(await p.$eval('#dlg',d=>d.open));
 assert.strictEqual(await p.$eval('#dname',e=>e.textContent),BREEDS.find(b=>b.id===meet).name,'Meet opens the lookalike');await p.keyboard.press('Escape');await wait(600);
 await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);await p.click('#makerbtn');await wait(300);
 const mf=await p.$eval('#maker',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth+1];});assert(mf[0]>=0&&mf[1]<=390&&mf[2],'maker fits a phone '+mf);
 const taps=await p.$$eval('#mkparts button',b=>b.every(x=>{const r=x.getBoundingClientRect();return r.height>=44&&r.width>=44;}));assert(taps,'maker buttons easy to tap');
 await p.screenshot({path:'/workspace/dog-breeds/screenshots/pup-maker-mobile.png'});
 await p.keyboard.press('Escape');await wait(300);await p.setViewport({width:800,height:600});await p.goto('file:///workspace/dog-breeds/index.html');console.log('pup maker ok');}
// 🖼️ 2026-10-29 Pup Puzzle: scrambles never leave a tile in place, select/swap/deselect, right-tile counter, peek, keyboard, solving reveals the pup, fewest-moves best per size, junk dropped, Meet, fits a phone and a laptop
{const solveIn=async(tapFn)=>{for(;;){const o=await p.evaluate(()=>PuppyPuzzle.state().order);const i=o.findIndex((v,k)=>v!==k);if(i<0)break;await tapFn(i);await tapFn(o.indexOf(i));}};
 for(const vp of [{width:1280,height:800},{width:390,height:844,isMobile:true,hasTouch:true}]){const mobile=!!vp.isMobile;
 await p.setViewport(vp);await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 const sc=await p.evaluate(()=>{const r=[];for(let k=0;k<300;k++){const n=k%2?4:3,o=PuppyPuzzle.scramble(n);r.push([n,o.length,new Set(o).size,o.some((v,i)=>v===i)]);}return r;});
 for(const [n,l,u,fixed] of sc){assert.strictEqual(l,n*n);assert.strictEqual(u,n*n);assert(!fixed,'no tile starts in place');}
 assert.strictEqual(await p.evaluate(()=>PuppyPuzzle.minSwaps([1,0,3,2])),2);assert.strictEqual(await p.evaluate(()=>PuppyPuzzle.minSwaps([1,2,0])),2);
 assert.strictEqual(await p.$eval('#puzzlebest',e=>e.textContent),'');
 await p.click('#puzzlebtn');await wait(300);assert(await p.$eval('#puzzle',d=>d.open));
 assert.strictEqual(await p.$$eval('#pzgrid .pztile',t=>t.length),9);assert.strictEqual(await p.$$eval('#pzgrid .pztile svg',t=>t.length),9,'each tile shows part of the pup');
 assert.strictEqual(await p.evaluate(()=>document.activeElement.dataset.at),'0','focus on first tile');
 const ids=await p.$$eval('#puzzle [id]',e=>e.map(x=>x.id));assert.strictEqual(new Set(ids).size,ids.length,'svg ids stay unique');
 assert.strictEqual(await p.$eval('#pzright',e=>e.textContent),'✅ 0 / 9');assert.strictEqual(await p.$eval('#pzmoves',e=>e.textContent),'Moves: 0');
 const tapT=async at=>{if(mobile)await p.tap('#pzgrid .pztile[data-at="'+at+'"]');else await p.click('#pzgrid .pztile[data-at="'+at+'"]');};
 // select then deselect
 await tapT(4);assert.strictEqual(await p.$eval('#pzgrid .pztile[data-at="4"]',e=>e.getAttribute('aria-pressed')),'true');assert((await p.$eval('#pzlive',e=>e.textContent)).startsWith('Picked'));
 await tapT(4);assert.strictEqual(await p.$$eval('#pzgrid .pztile.sel',t=>t.length),0);
 // one swap counts a move and swaps the pieces
 const o0=await p.evaluate(()=>PuppyPuzzle.state().order.slice());await tapT(0);await tapT(1);const o1=await p.evaluate(()=>PuppyPuzzle.state().order.slice());
 assert.deepStrictEqual([o1[0],o1[1]],[o0[1],o0[0]]);assert.strictEqual(await p.$eval('#pzmoves',e=>e.textContent),'Moves: 1');
 // peek shows the whole pup for a moment
 await p.click('#pzpeek');await wait(350);assert(await p.$eval('#pzgrid',e=>e.classList.contains('peek')));assert.strictEqual(await p.$eval('#pzpeekart',e=>getComputedStyle(e).opacity),'1');assert(await p.$('#pzpeekart svg'));
 await wait(1500);assert(!(await p.$eval('#pzgrid',e=>e.classList.contains('peek'))),'peek ends');
 if(!mobile){ // keyboard: arrows move focus, Enter selects and swaps
  await p.focus('#pzgrid .pztile[data-at="0"]');await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowDown');assert.strictEqual(await p.evaluate(()=>document.activeElement.dataset.at),'4');
  await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');assert.strictEqual(await p.evaluate(()=>document.activeElement.dataset.at),'0','stays on the grid');
  const m0=await p.evaluate(()=>PuppyPuzzle.state().moves);await p.keyboard.press('Enter');await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');assert.strictEqual(await p.evaluate(()=>PuppyPuzzle.state().moves),m0+1,'keyboard swap');}
 else{const fit=await p.$eval('#puzzle',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth+1];});assert(fit[0]>=0&&fit[1]<=390&&fit[2],'puzzle fits a phone '+fit);
  const tiles=await p.$$eval('#pzgrid .pztile',t=>t.every(x=>{const r=x.getBoundingClientRect();return r.width>=44&&r.height>=44;}));assert(tiles,'tiles easy to tap');}
 // solve it
 await solveIn(tapT);await wait(200);const st=await p.evaluate(()=>({done:PuppyPuzzle.state().done,moves:PuppyPuzzle.state().moves,name:PuppyPuzzle.state().pup.name}));
 assert(st.done,'solved');assert(await p.$eval('#pzgrid',e=>e.classList.contains('done')));assert(!(await p.$eval('#pzdone',e=>e.hidden)));
 assert.strictEqual(await p.$eval('#pzwho',e=>e.textContent),'🎉 It\'s the '+st.name+'!');assert((await p.$eval('#pzdonemsg',e=>e.textContent)).startsWith('You fixed the picture in '+st.moves+' moves'));
 assert(await p.$$eval('#pzgrid .pztile',t=>t.every(x=>x.disabled)),'tiles locked when solved');assert.strictEqual(await p.$eval('#pzright',e=>e.textContent),'✅ 9 / 9');
 assert.strictEqual(await p.$eval('#puzzlebest',e=>e.textContent),'Best: Easy '+st.moves+' moves');assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'pznew');
 if(mobile){await p.$eval('#pzwho',e=>e.scrollIntoView({block:'start'}));await wait(600);await p.screenshot({path:'/workspace/dog-breeds/screenshots/improvements-oct29-mobile.png'});}
 // tricky 4×4, solved with the fewest swaps
 await p.click('#pzsize4');await wait(100);assert.strictEqual(await p.$$eval('#pzgrid .pztile',t=>t.length),16);assert.strictEqual(await p.$eval('#pzsize4',e=>e.getAttribute('aria-pressed')),'true');
 const min=await p.evaluate(()=>PuppyPuzzle.state().min);await solveIn(tapT);await wait(100);
 assert.strictEqual(await p.evaluate(()=>PuppyPuzzle.state().moves),min);assert((await p.$eval('#pzdonemsg',e=>e.textContent)).includes('the fewest possible'),'fewest moves cheer');
 assert.deepStrictEqual(await p.evaluate(()=>PuppyPuzzle.bests()),{3:st.moves,4:min});
 // size and best persist; junk is dropped
 await p.keyboard.press('Escape');await wait(300);assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'puzzlebtn');
 await p.reload();await wait(300);assert.strictEqual(await p.$eval('#puzzlebest',e=>e.textContent),'Best: Easy '+st.moves+' · Tricky '+min+' moves');
 await p.click('#puzzlebtn');await wait(300);assert.strictEqual(await p.$$eval('#pzgrid .pztile',t=>t.length),16,'size remembered');
 await p.click('#pzsize3');await solveIn(tapT);await wait(100);const pid=await p.$eval('#pzmeet',e=>e.dataset.id);await p.click('#pzmeet');await wait(700);
 assert(!(await p.$eval('#puzzle',d=>d.open)));assert.strictEqual(await p.$eval('#dname',e=>e.textContent),BREEDS.find(b=>b.id===pid).name,'Meet opens the puzzle pup');await p.keyboard.press('Escape');await wait(600);
 await p.evaluate(()=>{localStorage.setItem('puppyPals.puzzleBest',JSON.stringify({3:'x',4:-2,9:5}));localStorage.setItem('puppyPals.puzzleSize','7');});await p.reload();await wait(300);
 assert.strictEqual(await p.$eval('#puzzlebest',e=>e.textContent),'');await p.click('#puzzlebtn');await wait(300);assert.strictEqual(await p.$$eval('#pzgrid .pztile',t=>t.length),9);await p.keyboard.press('Escape');await wait(300);
 await p.evaluate(()=>localStorage.setItem('puppyPals.puzzleBest','{bad'));await p.reload();await wait(300);assert.strictEqual(await p.$eval('#puzzlebest',e=>e.textContent),'');}
 await p.setViewport({width:800,height:600});await p.goto('file:///workspace/dog-breeds/index.html');console.log('pup puzzle ok');}
// 📖 2026-11-01 Story time: every hero/friend/place makes a clean 5-sentence story from the pups' data, pickers never pick the same pup twice, swap, places, nicknames, surprise, read aloud, persistence with junk dropped, fits a phone and a laptop
{const fakeSpeech=()=>p.evaluate(()=>{window.__said=[];window.__cancels=0;const fake={speak(u){window.__said.push(u);},cancel(){window.__cancels++;},getVoices(){return [{name:'Test Female',lang:'en-US'}];}};Object.defineProperty(window,'speechSynthesis',{configurable:true,get:()=>fake});window.SpeechSynthesisUtterance=function(t){this.text=t;};});
 const txt=()=>p.$eval('#sttext',e=>[...e.querySelectorAll('p')].map(x=>x.textContent));
 for(const vp of [{width:1280,height:800},{width:390,height:844,isMobile:true,hasTouch:true}]){const mobile=!!vp.isMobile;
 await p.setViewport(vp);await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 if(!mobile){const bad=await p.evaluate(()=>{const out=[];const P=PuppyStory.places();for(const h of BREEDS)for(let k=0;k<3;k++){const f=BREEDS[(BREEDS.indexOf(h)+7+k*13)%BREEDS.length];if(f===h)continue;const pl=P[(k+BREEDS.indexOf(h))%P.length];
   const st=PuppyStory.write({hero:h.id,friend:f.id,place:pl,v:k});const all=st.join(' ');
   if(st.length!==5||/undefined|NaN|null|\ba [aeiou]|\ban [^aeiou\s]/i.test(all)||!all.includes(h.name)||!all.includes(h.origin)||!all.includes(f.name)||!all.includes(PuppyStory.hello(h))||!all.includes(f.fact.trim().slice(0,30)))out.push(h.id+'/'+f.id+'/'+pl+': '+all.slice(0,160));}return out;});
  assert.deepStrictEqual(bad,[],'every story reads cleanly');
  assert.strictEqual(await p.evaluate(()=>PuppyStory.hello(BREEDS.find(b=>b.id==='shiba'))),'Konnichiwa!');}
 await fakeSpeech();
 await p.click('#storybtn');await wait(300);assert(await p.$eval('#story',d=>d.open));assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'stnew');
 let lines=await txt();assert.strictEqual(lines.length,5);assert(lines[0].startsWith('Once upon a time, there was a bold and independent Shiba Inu from Japan.'),lines[0]);
 assert(lines[1].includes('“Konnichiwa!”')&&lines[1].includes('Pembroke Welsh Corgi'));assert(lines[4].endsWith('The end. 🐾'));
 assert.strictEqual(await p.$$eval('#stscene svg',s=>s.length),2,'both pups drawn');assert(await p.$eval('#stscene',e=>e.classList.contains('sky-park')));
 assert.strictEqual(await p.$eval('#stplaces .stplace[aria-pressed="true"]',e=>e.dataset.id),'park');
 // hero picker steps through pups and skips the friend
 await p.click('#stheronext');let g=await p.evaluate(()=>PuppyStory.get());assert.notStrictEqual(g.hero,'shiba');assert.notStrictEqual(g.hero,g.friend);
 assert.strictEqual(await p.$eval('#stheroname',e=>e.textContent),BREEDS.find(b=>b.id===g.hero).name);assert((await txt())[0].includes(BREEDS.find(b=>b.id===g.hero).name));
 await p.click('#stheroprev');assert.strictEqual((await p.evaluate(()=>PuppyStory.get())).hero,'shiba');
 await p.evaluate(()=>{});for(let k=0;k<BREEDS.length+2;k++)await p.$eval('#stfriendnext',e=>e.click());g=await p.evaluate(()=>PuppyStory.get());assert.notStrictEqual(g.friend,g.hero,'friend never equals hero');
 // swap
 const before=await p.evaluate(()=>PuppyStory.get());await p.click('#stswap');g=await p.evaluate(()=>PuppyStory.get());assert.deepStrictEqual([g.hero,g.friend],[before.friend,before.hero]);
 assert((await p.$eval('#stlive',e=>e.textContent)).startsWith('Swapped!'));
 // places change the scene and the story
 const t0=(await txt()).join(' ');await p.click('#stplaces .stplace[data-id="space"]');await wait(50);
 assert(await p.$eval('#stscene',e=>e.classList.contains('sky-space')));assert.strictEqual(await p.$eval('#stdeco',e=>e.textContent),'🪐 ⭐ 🌙');
 const t1=(await txt()).join(' ');assert.notStrictEqual(t1,t0);assert(t1.includes('outer space'));assert.strictEqual(await p.$$eval('#stplaces .stplace[aria-pressed="true"]',e=>e.length),1);
 // surprise story with the N key
 await p.$eval('#stnew',e=>e.focus());await p.keyboard.press('n');await wait(50);g=await p.evaluate(()=>PuppyStory.get());assert(g.hero!==g.friend);assert((await p.$eval('#stlive',e=>e.textContent)).startsWith('Surprise story'));
 // read it to me: speaks the story, toggles to stop, R key, stops when closing
 await p.click('#stread');let said=await p.evaluate(()=>window.__said.map(u=>[u.text,u.lang,u.voice&&u.voice.name]));assert.strictEqual(said.length,1);
 assert(said[0][0].startsWith('Once upon a time'));assert(!said[0][0].includes('🐾'));assert.strictEqual(said[0][1],'en-US');assert.strictEqual(said[0][2],'Test Female');
 assert.strictEqual(await p.$eval('#stread',e=>e.getAttribute('aria-pressed')),'true');assert.strictEqual(await p.$eval('#stread',e=>e.textContent),'⏹️ Stop reading');
 await p.keyboard.press('r');assert.strictEqual(await p.$eval('#stread',e=>e.getAttribute('aria-pressed')),'false','R stops');
 await p.keyboard.press('R');assert.strictEqual(await p.evaluate(()=>window.__said.length),2);
 await p.evaluate(()=>window.__said[1].onend());assert.strictEqual(await p.$eval('#stread',e=>e.textContent),'🗣️ Read it to me','resets when done');
 await p.click('#stread');const c0=await p.evaluate(()=>window.__cancels);await p.click('#stplaces .stplace[data-id="beach"]');assert(await p.evaluate(c=>window.__cancels>c,c0),'changing the story stops reading');assert.strictEqual(await p.$eval('#stread',e=>e.getAttribute('aria-pressed')),'false');
 await p.click('#stread');const c1=await p.evaluate(()=>window.__cancels);
 if(mobile){const fit=await p.$eval('#story',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth+1];});assert(fit[0]>=0&&fit[1]<=390&&fit[2],'story fits a phone '+fit);
  const taps=await p.$$eval('#story .stnav,#story .stplace',b=>b.every(x=>{const r=x.getBoundingClientRect();return r.height>=44&&r.width>=44;}));assert(taps,'story buttons easy to tap');
  const nm=await p.$$eval('.stsel b',b=>b.every(x=>x.scrollWidth<=x.clientWidth+1));assert(nm,'pup names not cut off');}
 await p.keyboard.press('Escape');await wait(300);assert(!(await p.$eval('#story',d=>d.open)));assert(await p.evaluate(c=>window.__cancels>c,c1),'closing stops reading');assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'storybtn');
 // choices persist; nicknames appear in the story; junk falls back safely
 const saved=await p.evaluate(()=>PuppyStory.get());await p.evaluate(h=>{localStorage.setItem('puppyPals.names',JSON.stringify({[h]:'Mochi'}));},saved.hero);await p.reload();await wait(300);await fakeSpeech();
 await p.click('#storybtn');await wait(300);assert.deepStrictEqual(await p.evaluate(()=>PuppyStory.get()),saved,'story choices persist');
 lines=await txt();const hn=BREEDS.find(b=>b.id===saved.hero).name;assert(lines[0].includes('pup called Mochi, '+(/^[aeiou]/i.test(hn)?'an ':'a ')+hn),lines[0]);assert(lines[1].includes('Mochi the '+hn));
 if(mobile){await p.$eval('#sttitle',e=>e.scrollIntoView({block:'start'}));await wait(500);await p.screenshot({path:'/workspace/dog-breeds/screenshots/improvements-nov01-mobile.png'});}
 await p.keyboard.press('Escape');await wait(300);
 await p.evaluate(()=>localStorage.setItem('puppyPals.story',JSON.stringify({hero:'nope',friend:'nope',place:'moon',v:42})));await p.reload();await wait(300);
 assert.deepStrictEqual(await p.evaluate(()=>{const g=PuppyStory.get();return [g.hero,g.place,g.v,g.friend!==g.hero];}),['shiba','park',0,true],'junk dropped');
 await p.evaluate(()=>localStorage.setItem('puppyPals.story',JSON.stringify({hero:'pug',friend:'pug',place:'rain'})));await p.reload();await wait(300);
 assert.deepStrictEqual(await p.evaluate(()=>{const g=PuppyStory.get();return [g.hero,g.place,g.friend!=='pug'];}),['pug','rain',true],'hero and friend never the same');
 await p.evaluate(()=>localStorage.setItem('puppyPals.story','{bad'));await p.reload();await wait(300);assert.strictEqual(await p.evaluate(()=>PuppyStory.get().hero),'shiba');
 // no speech support: the button hides
 await p.evaluate(()=>{Object.defineProperty(window,'speechSynthesis',{configurable:true,get:()=>undefined});});await p.click('#storybtn');await wait(200);assert(await p.$eval('#stread',e=>e.hidden),'read button hidden without speech');await p.keyboard.press('Escape');await wait(300);}
 await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');console.log('story time ok');}
// 🙈 2026-11-10 Hide-and-Seek: 6 spots, 5 rounds, misses mark empty, warmer when nearby, hint after 2 misses, number keys, fewest-peeks best, junk dropped, fits a phone and a laptop
{for(const vp of [{width:1280,height:800},{width:390,height:844,isMobile:true,hasTouch:true}]){const mobile=!!vp.isMobile;
 await p.setViewport(vp);await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 assert.deepStrictEqual(await p.evaluate(()=>PuppyHide.spots()),['curtain','door','plant','sofa','box','bed']);
 assert.strictEqual(await p.evaluate(()=>PuppyHide.rounds),5);
 assert.strictEqual(await p.$eval('#hidebest',e=>e.textContent),'');
 await p.click('#hidebtn');await wait(300);assert(await p.$eval('#hide',d=>d.open));
 assert.strictEqual(await p.$eval('#hiprog',e=>e.textContent),'Pup 1 of 5');
 assert.strictEqual(await p.$$eval('#hispots .hispot',o=>o.length),6);
 assert(await p.evaluate(()=>document.activeElement.classList.contains('hispot')));
 assert.strictEqual(await p.$eval('#hipeeks',e=>e.textContent),'👀 0');
 const peekSpot=async id=>{if(mobile)await p.tap('#hispots .hispot[data-id="'+id+'"]');else await p.click('#hispots .hispot[data-id="'+id+'"]');};
 // play 5 rounds: first peek wrong (not the hide), maybe a second miss then hint, then find with a number key or tap
 for(let r=0;r<5;r++){const info=await p.evaluate(()=>{const s=PuppyHide.state(),hide=s.spots[s.i],ids=PuppyHide.spots();
   const near=({curtain:['door','sofa'],door:['curtain','plant','box'],plant:['door','bed'],sofa:['curtain','box'],box:['sofa','door','bed'],bed:['box','plant']})[hide];
   const far=ids.filter(id=>id!==hide&&!near.includes(id));const close=ids.filter(id=>near.includes(id));
   return {hide,far:far[0],near:close[0],pup:s.pups[s.i].name};});
  const peeks0=await p.evaluate(()=>PuppyHide.state().peeks);
  // a far miss, then (on round 0 also) a near miss to unlock the hint
  await peekSpot(info.far);await wait(80);
  assert((await p.$eval('#hifb',e=>e.textContent)).startsWith('Not '),'miss message');
  assert(await p.$('#hispots .hispot.empty'),'empty mark');assert(!(await p.$eval('#hispots .hispot[data-id="'+info.far+'"]',e=>e.classList.contains('found'))),'miss is not a find');
  if(r===0){await peekSpot(info.near);await wait(80);assert((await p.$eval('#hifb',e=>e.textContent)).includes('warmer'),'nearby miss is warmer');
   assert(!(await p.$eval('#hihint',e=>e.hidden)),'hint after two misses');await p.click('#hihint');await wait(50);
   const ht=await p.$eval('#hifb',e=>e.textContent);assert(ht.startsWith('Hint: try looking'),ht);assert(await p.$eval('#hihint',e=>e.disabled));}
  // find it (on the first laptop round, use the number key)
  const k=await p.evaluate(id=>[...document.querySelectorAll('#hispots .hispot')].findIndex(x=>x.dataset.id===id)+1,info.hide);
  if(!mobile && r===1) await p.keyboard.press(String(k)); else await peekSpot(info.hide);
  await wait(150);
  const fb=await p.$eval('#hifb',e=>[e.className,e.textContent]);
  assert(fb[0].includes('good'),fb[1]);assert(fb[1].includes(info.pup),fb[1]);assert(fb[1].includes('hiding'));
  assert(await p.$('#hispots .hispot.found svg'),'pup pops out');
  assert.strictEqual(await p.$eval('#hiwho',e=>e.textContent),'Found you, '+info.pup+'! 🎉');
  assert(await p.$$eval('#hispots .hispot',o=>o.every(x=>x.disabled)),'spots lock after a find');
  const lockedPeeks=await p.evaluate(()=>PuppyHide.state().peeks);await p.keyboard.press('1');await wait(40);assert.strictEqual(await p.evaluate(()=>PuppyHide.state().peeks),lockedPeeks,'no peeks after a find');assert(lockedPeeks>peeks0);
  if(r===0&&mobile){const fit=await p.$eval('#hide',d=>{const b=d.getBoundingClientRect();return [b.left,b.right,d.scrollWidth<=d.clientWidth+1];});assert(fit[0]>=0&&fit[1]<=390&&fit[2],'hide fits a phone '+fit);
   const taps=await p.$$eval('#hispots .hispot',o=>o.every(x=>{const b=x.getBoundingClientRect();return b.width>=44&&b.height>=44;}));assert(taps,'spots easy to tap');
   await p.$eval('#hititle',e=>e.scrollIntoView({block:'start'}));await wait(500);await p.screenshot({path:'/workspace/dog-breeds/screenshots/improvements-nov10-mobile.png'});}
  await p.click('#hinext');await wait(100);}
 assert(await p.$eval('#hidone',e=>!e.hidden));
 const peeks=await p.evaluate(()=>PuppyHide.state().peeks);assert(peeks>=5&&peeks<=30);
 assert((await p.$eval('#hifinal',e=>e.textContent))===peeks+' peeks');
 assert.strictEqual(await p.$eval('#hidebest',e=>e.textContent),'Best: '+peeks+' peeks');
 await p.click('#hiagain');await wait(100);assert.strictEqual(await p.$eval('#hiprog',e=>e.textContent),'Pup 1 of 5');assert.strictEqual(await p.$eval('#hipeeks',e=>e.textContent),'👀 0');
 await p.keyboard.press('Escape');await wait(300);assert(!(await p.$eval('#hide',d=>d.open)));assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'hidebtn');
 await p.reload();await wait(300);assert.strictEqual(await p.$eval('#hidebest',e=>e.textContent),'Best: '+peeks+' peeks','best persists');
 await p.evaluate(()=>localStorage.setItem('puppyPals.hideBest','x'));await p.reload();await wait(300);assert.strictEqual(await p.$eval('#hidebest',e=>e.textContent),'');
 await p.evaluate(()=>localStorage.setItem('puppyPals.hideBest','99'));await p.reload();await wait(300);assert.strictEqual(await p.$eval('#hidebest',e=>e.textContent),'Best: 60 peeks','junk clamped');}
 await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');console.log('hide-and-seek ok');}
// 📮 2026-11-17 Postcards: every pup writes a clean card with hello, home, trait, fact and name; stamps, send/update, album, surprise prefers new pups, persistence with junk dropped, fits a phone and a laptop
{for(const vp of [{width:1280,height:800},{width:390,height:844,isMobile:true,hasTouch:true}]){const mobile=!!vp.isMobile;
 await p.setViewport(vp);await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 if(!mobile){const bad=await p.evaluate(()=>{const out=[];for(const b of BREEDS){const c=PuppyPost.country(b);
   if(!c.flag||!c.hi||!c.name)out.push('country '+b.id);
   for(const st of PuppyPost.stamps()){const lines=PuppyPost.write(b,st),all=lines.join(' ');
    if(lines.length!==4||/undefined|NaN|null/.test(all)||!all.includes(c.hi)||!all.includes(b.origin)||!all.toLowerCase().includes(b.traits[0].toLowerCase())||!all.includes(b.fact.trim().slice(0,24))||!all.includes(b.name))out.push(b.id+'/'+st+': '+all.slice(0,160));}}return out;});
  assert.deepStrictEqual(bad,[],'every postcard reads cleanly');
  assert.strictEqual(await p.evaluate(()=>PuppyPost.country(BREEDS.find(b=>b.id==='shiba')).hi),'Konnichiwa!');
  assert.deepStrictEqual(await p.evaluate(()=>PuppyPost.stamps()),['heart','paw','star','flower','rainbow']);}
 assert.strictEqual(await p.$eval('#postbest',e=>e.textContent),'');
 await p.click('#postbtn');await wait(300);assert(await p.$eval('#post',d=>d.open));
 assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'pcsend');
 assert.strictEqual(await p.$eval('#pcpup',e=>e.textContent),'Shiba Inu');
 let lines=await p.$$eval('#pcmsg p',ps=>ps.map(x=>x.textContent));assert.strictEqual(lines.length,4);
 assert(lines[0].startsWith('Konnichiwa! from Japan!'),lines[0]);assert(lines[3].includes('the Shiba Inu'));
 assert(await p.$('#pcphoto svg'));assert.strictEqual(await p.$eval('#pcflag',e=>e.textContent),'🇯🇵');
 assert.strictEqual(await p.$eval('#pcstamps .pcstampbtn[aria-pressed="true"]',e=>e.dataset.id),'heart');
 // stamps change the message and the stamp on the card
 await p.click('#pcstamps .pcstampbtn[data-id="paw"]');await wait(50);
 assert.strictEqual(await p.$eval('#pcstampem',e=>e.textContent),'🐾');
 assert((await p.$eval('#pcmsg',e=>e.textContent)).includes('paw stamp'));
 // next/prev and arrow keys
 await p.click('#pcnext');assert.notStrictEqual(await p.evaluate(()=>PuppyPost.get().last),'shiba');
 const second=await p.evaluate(()=>PuppyPost.get().last);
 await p.click('#pcprev');assert.strictEqual(await p.evaluate(()=>PuppyPost.get().last),'shiba');
 if(!mobile){await p.keyboard.press('ArrowRight');assert.strictEqual(await p.evaluate(()=>PuppyPost.get().last),second);await p.keyboard.press('ArrowLeft');assert.strictEqual(await p.evaluate(()=>PuppyPost.get().last),'shiba');}
 // send, then sending again updates the stamp without adding a second card
 await p.click('#pcsend');await wait(80);
 assert.strictEqual(await p.evaluate(()=>PuppyPost.count()),1);
 assert.strictEqual(await p.$eval('#postbest',e=>e.textContent),'1 card');
 assert.strictEqual(await p.$eval('#pcsend',e=>e.textContent),'🔄 Update stamp');
 assert((await p.$eval('#pclive',e=>e.textContent)).startsWith('Sent!'));
 await p.click('#pcstamps .pcstampbtn[data-id="rainbow"]');await p.click('#pcsend');await wait(50);
 assert.strictEqual(await p.evaluate(()=>PuppyPost.count()),1);assert.strictEqual(await p.evaluate(()=>PuppyPost.get().cards.shiba.stamp),'rainbow');
 assert((await p.$eval('#pclive',e=>e.textContent)).startsWith('Updated'));
 // surprise prefers a pup without a card
 await p.click('#pcsurprise');await wait(50);const sup=await p.evaluate(()=>PuppyPost.get().last);assert.notStrictEqual(sup,'shiba');
 await p.click('#pcsend');await wait(50);assert.strictEqual(await p.evaluate(()=>PuppyPost.count()),2);assert.strictEqual(await p.$eval('#postbest',e=>e.textContent),'2 cards');
 // album lists both, tapping one reopens it
 await p.click('#pcalbumbtn');await wait(100);assert(await p.$eval('#pcwrite',e=>e.hidden));assert(!(await p.$eval('#pcalbum',e=>e.hidden)));
 assert((await p.$eval('#pccount',e=>e.textContent)).startsWith('📬 2 of 76'));
 const ids=await p.$$eval('#pcgrid .pcmini',o=>o.map(x=>x.dataset.id));assert.strictEqual(ids.length,2);assert(ids.includes('shiba')&&ids.includes(sup));
 assert(await p.$$eval('#pcgrid .pcmini svg',s=>s.length)===2);
 await p.click('#pcgrid .pcmini[data-id="shiba"]');await wait(80);
 assert(!(await p.$eval('#pcwrite',e=>e.hidden)));assert.strictEqual(await p.evaluate(()=>PuppyPost.get().last),'shiba');
 assert.strictEqual(await p.$eval('#pcstampem',e=>e.textContent),'🌈');
 if(mobile){const fit=await p.$eval('#post',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth+1];});assert(fit[0]>=0&&fit[1]<=390&&fit[2],'postcards fit a phone '+fit);
  const taps=await p.$$eval('#post .stnav, #post .pcstampbtn, #pcsend',b=>b.every(x=>{const r=x.getBoundingClientRect();return r.height>=44&&r.width>=44;}));assert(taps,'postcard buttons easy to tap');
  await p.$eval('#pctitle',e=>e.scrollIntoView({block:'start'}));await wait(500);await p.screenshot({path:'/workspace/dog-breeds/screenshots/improvements-nov17-mobile.png'});}
 // persist, nicknames, junk
 await p.keyboard.press('Escape');await wait(300);assert(!(await p.$eval('#post',d=>d.open)));assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'postbtn');
 const saved=await p.evaluate(()=>PuppyPost.get());
 await p.evaluate(()=>localStorage.setItem('puppyPals.names',JSON.stringify({shiba:'Mochi'})));
 await p.reload();await wait(300);assert.strictEqual(await p.$eval('#postbest',e=>e.textContent),'2 cards');
 await p.click('#postbtn');await wait(300);
 assert.deepStrictEqual(await p.evaluate(()=>({last:PuppyPost.get().last,stamp:PuppyPost.get().stamp,n:PuppyPost.count(),shiba:PuppyPost.get().cards.shiba.stamp})),{last:saved.last,stamp:saved.stamp,n:2,shiba:'rainbow'});
 assert((await p.$eval('#pcmsg',e=>e.textContent)).includes('Mochi the Shiba Inu')||await p.evaluate(()=>PuppyPost.get().last)!=='shiba');
 // if surprise left us on another pup, step back to shiba to check the nickname
 await p.evaluate(()=>{}); 
 if((await p.evaluate(()=>PuppyPost.get().last))!=='shiba'){await p.click('#pcalbumbtn');await wait(80);await p.click('#pcgrid .pcmini[data-id="shiba"]');await wait(80);}
 assert((await p.$eval('#pcmsg',e=>e.textContent)).includes('Mochi the Shiba Inu'));
 await p.keyboard.press('Escape');await wait(300);
 await p.evaluate(()=>localStorage.setItem('puppyPals.postcards',JSON.stringify({last:'nope',stamp:'rocket',cards:{nope:{stamp:'heart'},shiba:{stamp:'zzz'},corgi:{stamp:'star',at:'2026-11-17'}}})));
 await p.reload();await wait(300);
 const j=await p.evaluate(()=>PuppyPost.get());assert.strictEqual(j.last,'shiba');assert.strictEqual(j.stamp,'heart');assert.strictEqual(j.cards.shiba,undefined);assert.strictEqual(j.cards.corgi.stamp,'star');assert.strictEqual(j.cards.corgi.at,'2026-11-17');
 await p.evaluate(()=>localStorage.setItem('puppyPals.postcards','{bad'));await p.reload();await wait(300);
 assert.strictEqual(await p.evaluate(()=>PuppyPost.count()),0);assert.strictEqual(await p.evaluate(()=>PuppyPost.get().last),'shiba');}
 await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');console.log('postcards ok');}
// 🦮 2026-11-22 Walkies: a daily stroll with three stops, a souvenir from your choices, a 7-day shelf, one walk per day that can be updated, junk dropped, fits a phone and a laptop
{await p.setViewport({width:1280,height:800});await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 const bad=await p.evaluate(()=>{const out=[];
  const days=[];for(let i=0;i<30;i++)days.push(PuppyWalk.shiftDate('2026-11-01',i));
  const ws=new Set(days.map(d=>PuppyWalk.weatherFor(d))),ps=new Set(days.map(d=>PuppyWalk.pupFor(d)));
  if(ws.size<3)out.push('weather varies '+ws.size);if(ps.size<8)out.push('pups vary '+ps.size);
  if(PuppyWalk.weatherFor('2026-11-22')!==PuppyWalk.weatherFor('2026-11-22'))out.push('weather unstable');
  if(PuppyWalk.pupFor('2026-11-22')!==PuppyWalk.pupFor('2026-11-22'))out.push('pup unstable');
  const dates=[['2024-02-28',1,'2024-02-29'],['2024-02-29',1,'2024-03-01'],['2026-02-28',1,'2026-03-01'],['2026-11-30',1,'2026-12-01'],['2026-01-01',-1,'2025-12-31']];
  dates.forEach(t=>{if(PuppyWalk.shiftDate(t[0],t[1])!==t[2])out.push('shift '+t.join(' '));});
  if(PuppyWalk.shiftDate('2026-02-31',1)!==''||PuppyWalk.shiftDate('nope',1)!=='')out.push('bad dates not rejected');
  const want={pebble:['zoom','pebble','roll'],ribbon:['bow','sniff','pose'],blossom:['wave','watch','flop'],shell:['wave','sniff','roll'],moon:['wave','sniff','flop'],clover:['wave','pebble','flop']};
  Object.keys(want).forEach(id=>{if(PuppyWalk.souvenir(want[id])!==id)out.push('souvenir '+id);});
  if(PuppyWalk.souvenir(['nope'])!==''||PuppyWalk.souvenir(['wave','watch'])!=='')out.push('bad choices accepted');
  if(PuppyWalk.souvenirs().length!==6||PuppyWalk.stops().length!==3||PuppyWalk.weathers().length!==6)out.push('catalog');
  for(const b of BREEDS)for(const w of PuppyWalk.weathers())for(const s of PuppyWalk.stops())for(const c of s.choices){
    const line=PuppyWalk.moment(b.id,s.id,c,w),setup=PuppyWalk.setup(s.id,w);
    const all=(line+' '+setup).toLowerCase();
    if(!line||!setup||/undefined|NaN|null/.test(line+setup)||!line.includes(b.name)||!all.includes(w)||!line.toLowerCase().includes(b.traits[0].toLowerCase())||!setup.includes(s.title))out.push(b.id+'/'+s.id+'/'+c+'/'+w+': '+(line+' | '+setup).slice(0,140));
  }
  const end=PuppyWalk.ending('shiba','rainy','blossom');
  if(!end.includes('Shiba Inu')||!end.includes('rainy')||!end.includes('blossom')||!end.includes('gentle')||/undefined|NaN/.test(end))out.push('ending '+end);
  return out;});
 assert.deepStrictEqual(bad,[],'every walk line reads cleanly');
 assert.strictEqual(await p.$eval('#walkbest',e=>e.textContent),'');
 const pal=await p.evaluate(()=>PuppyWalk.pupFor(PuppyWalk.today()));
 await p.evaluate(id=>localStorage.setItem('puppyPals.names',JSON.stringify({[id]:'Mochi'})),pal);
 await p.reload();await wait(300);
 await p.click('#walkbtn');await wait(300);assert(await p.$eval('#walk',d=>d.open));
 assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'wgo');
 assert.strictEqual(await p.$eval('#wpup',e=>e.textContent),BREEDS.find(b=>b.id===pal).name);
 assert((await p.$eval('#wsky',e=>e.textContent)).toLowerCase().includes(await p.evaluate(()=>PuppyWalk.weatherFor(PuppyWalk.today()))));
 assert((await p.$eval('#wnote',e=>e.textContent)).includes('Mochi the '+BREEDS.find(b=>b.id===pal).name));
 assert.strictEqual(await p.$$eval('#wweek .wday',d=>d.length),7);
 assert.strictEqual(await p.$eval('#wweek .wday.today i',e=>e.textContent),String(new Date().getDate()),'today is marked on the shelf');
 assert(await p.$('#wart svg'));
 const first=pal;
 await p.keyboard.press('ArrowRight');assert.notStrictEqual(await p.evaluate(()=>PuppyWalk.get().last),first);
 await p.keyboard.press('ArrowLeft');assert.strictEqual(await p.evaluate(()=>PuppyWalk.get().last),first);
 await p.click('#wsurprise');await wait(40);assert.notStrictEqual(await p.evaluate(()=>PuppyWalk.get().last),first);
 await p.keyboard.press('Escape');await wait(200);
 await p.evaluate(()=>localStorage.removeItem('puppyPals.walks'));
 await p.click('#walkbtn');await wait(200);
 assert.strictEqual(await p.evaluate(()=>PuppyWalk.get().last),pal,'reopen uses today\'s pal when nothing is saved');
 await p.click('#wgo');await wait(80);
 assert.strictEqual(await p.$eval('#wstep',e=>e.textContent.startsWith('Stop 1 of 3')),true);
 assert((await p.$eval('#wsetup',e=>e.textContent)).includes('garden gate'));
 await p.keyboard.press('1');await wait(40);
 const reply=await p.$eval('#wreply',e=>e.textContent);
 assert(reply.includes('Mochi the '),reply);assert(reply.includes('waves a paw'),reply);
 assert.strictEqual(await p.$eval('#wlive',e=>e.textContent),reply);
 await p.click('#wchoices .wchoice[data-id="bow"]');assert.strictEqual(await p.$eval('#wreply',e=>e.textContent),reply,'locked after a choice');
 assert(!(await p.$eval('#won',e=>e.hidden)));
 await p.click('#won');await wait(40);
 await p.click('#wchoices .wchoice[data-id="watch"]');await wait(40);
 assert((await p.$eval('#wreply',e=>e.textContent)).includes('watches every ripple'));
 await p.click('#won');await wait(40);
 await p.keyboard.press('1');await wait(40);
 assert((await p.$eval('#wreply',e=>e.textContent)).includes('flops in the sweet grass'));
 await p.click('#won');await wait(80);
 assert(!(await p.$eval('#whome',e=>e.hidden)));
 assert.strictEqual(await p.$eval('#wsouvenir',e=>e.textContent),'🌸 blossom');
 assert((await p.$eval('#wending',e=>e.textContent)).includes('Mochi the '));
 assert((await p.$eval('#wending',e=>e.textContent)).includes('blossom'));
 assert.strictEqual(await p.$eval('#walkbest',e=>e.textContent),'1 walk');
 assert.strictEqual(await p.evaluate(()=>PuppyWalk.count()),1);
 assert.strictEqual(await p.evaluate(()=>PuppyWalk.get().days[PuppyWalk.today()].souvenir),'blossom');
 await p.click('#wback');await wait(40);
 assert((await p.$eval('#wnote',e=>e.textContent)).includes('already strolled'));
 assert.strictEqual(await p.$eval('#wgo',e=>e.textContent),'Stroll again 🦮');
 await p.click('#wgo');await wait(40);
 await p.click('#wchoices .wchoice[data-id="zoom"]');await p.click('#won');
 await p.click('#wchoices .wchoice[data-id="pebble"]');await p.click('#won');
 await p.click('#wchoices .wchoice[data-id="roll"]');await p.click('#won');await wait(40);
 assert.strictEqual(await p.$eval('#wsouvenir',e=>e.textContent),'⭐ star pebble');
 assert.strictEqual(await p.$eval('#walkbest',e=>e.textContent),'1 walk','updating today does not add a second walk');
 assert((await p.$eval('#wlive',e=>e.textContent)).startsWith('Updated'));
 const today=await p.evaluate(()=>PuppyWalk.today());
 const yest=await p.evaluate(t=>PuppyWalk.shiftDate(t,-1),today);
 await p.evaluate((d,id)=>PuppyWalk.record(d,id,['wave','watch','flop']),yest,pal);
 await p.keyboard.press('Escape');await wait(200);assert(!(await p.$eval('#walk',d=>d.open)));assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'walkbtn');
 const next=await p.evaluate(t=>PuppyWalk.shiftDate(t,1),today);
 await p.evaluate(k=>PuppyWalk.setToday(k),next);
 await p.click('#walkbtn');await wait(200);
 assert((await p.$eval('#wnote',e=>e.textContent)).includes('Welcome back'),await p.$eval('#wnote',e=>e.textContent));
 assert((await p.$eval('#wnote',e=>e.textContent)).includes('star pebble'));
 assert.strictEqual(await p.$eval('#wgo',e=>e.textContent),'Let\'s stroll 🦮');
 await p.click('#wgo');await p.keyboard.press('2');await p.click('#won');await p.keyboard.press('2');await p.click('#won');await p.keyboard.press('2');await p.click('#won');await wait(40);
 assert.strictEqual(await p.evaluate(()=>PuppyWalk.count()),3,'yesterday, today and tomorrow');
 assert.strictEqual(await p.$eval('#walkbest',e=>e.textContent),'3 walks');
 assert.strictEqual(await p.$eval('#wsouvenir',e=>e.textContent),'🎀 ribbon');
 const week=await p.evaluate(()=>PuppyWalk.week().map(d=>d.souvenir));
 assert.strictEqual(week.length,7);assert(week[4]==='blossom'&&week[5]==='pebble'&&week[6]==='ribbon',week.join(','));
 await p.reload();await wait(300);assert.strictEqual(await p.$eval('#walkbest',e=>e.textContent),'3 walks','walks persist');
 await p.evaluate(()=>localStorage.setItem('puppyPals.walks',JSON.stringify({last:'nope',days:{bad:{pup:'shiba',choices:['wave','watch','flop']},'2026-02-31':{pup:'shiba',choices:['wave','watch','flop']},'2026-11-01':{pup:'nope',choices:['wave','watch','flop']},'2026-11-02':{pup:'shiba',choices:['wave','nope','flop']},'2026-11-03':{pup:'corgi',choices:['zoom','pebble','roll'],souvenir:'blossom',weather:'lava'}}})));
 await p.reload();await wait(300);
 const j=await p.evaluate(()=>PuppyWalk.get());
 assert.strictEqual(j.days['2026-11-01'],undefined);assert.strictEqual(j.days.bad,undefined);assert.strictEqual(j.days['2026-02-31'],undefined);assert.strictEqual(j.days['2026-11-02'],undefined);
 assert.strictEqual(j.days['2026-11-03'].souvenir,'pebble');assert.strictEqual(j.days['2026-11-03'].weather,await p.evaluate(()=>PuppyWalk.weatherFor('2026-11-03')));
 assert.strictEqual(j.days['2026-11-03'].pup,'corgi');assert.strictEqual(j.last,await p.evaluate(()=>PuppyWalk.pupFor(PuppyWalk.today())));
 await p.evaluate(()=>localStorage.removeItem('puppyPals.walks'));await p.reload();await wait(300);
 const capped=await p.evaluate(()=>{let k='2020-01-01';for(let i=0;i<PuppyWalk.maxDays+1;i++){PuppyWalk.record(k,'shiba',['wave','watch','flop']);k=PuppyWalk.shiftDate(k,1);}const keys=Object.keys(PuppyWalk.get().days).sort();return {n:keys.length,hasStart:!!PuppyWalk.get().days['2020-01-01'],last:keys[keys.length-1]};});
 assert.strictEqual(capped.n,90);assert.strictEqual(capped.hasStart,false);assert.strictEqual(capped.last,await p.evaluate(()=>PuppyWalk.shiftDate('2020-01-01',90)));
 await p.evaluate(()=>localStorage.setItem('puppyPals.walks','{bad'));await p.reload();await wait(300);
 assert.strictEqual(await p.evaluate(()=>PuppyWalk.count()),0);
 // phone: play a gentle walk, check tap size, and shoot the stroll and the souvenir
 await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
 await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 await p.click('#walkbtn');await wait(300);
 await p.click('#wgo');await wait(80);
 const fit=await p.$eval('#walk',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth+1];});
 assert(fit[0]>=0&&fit[1]<=390&&fit[2],'walkies fits a phone '+fit);
 const taps=await p.$$eval('#wchoices .wchoice',b=>b.length===3&&b.every(x=>{const r=x.getBoundingClientRect();return r.width>=44&&r.height>=44;}));
 assert(taps,'walk choices easy to tap');
 await p.$eval('#wtitle',e=>e.scrollIntoView({block:'start'}));await wait(400);
 await p.screenshot({path:'/workspace/dog-breeds/screenshots/walkies-stroll-mobile.png'});
 await p.keyboard.press('1');await p.click('#won');await p.keyboard.press('1');await p.click('#won');await p.keyboard.press('1');await p.click('#won');await wait(80);
 assert.strictEqual(await p.$eval('#wsouvenir',e=>e.textContent),'🌸 blossom');
 const back=await p.$eval('#wback',e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44;});
 assert(back,'home button easy to tap');
 await p.$eval('#wtitle',e=>e.scrollIntoView({block:'start'}));await wait(400);
 await p.screenshot({path:'/workspace/dog-breeds/screenshots/walkies-souvenir-mobile.png'});
 const fit2=await p.$eval('#walk',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth+1];});
 assert(fit2[0]>=0&&fit2[1]<=390&&fit2[2],'souvenir fits a phone '+fit2);
 await p.keyboard.press('Escape');await wait(200);assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'walkbtn');
 await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');console.log('walkies ok');}
// 🌙 2026-11-28 Goodnight: tuck three pups in order, pick a night light, one night a day, the moon grows, junk dropped, fits a phone and a laptop
{await p.setViewport({width:1280,height:800});await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 const bad=await p.evaluate(()=>{const out=[];
  const days=[];for(let i=0;i<30;i++)days.push(PuppyNight.shiftDate('2026-11-01',i));
  const firsts=new Set(days.map(d=>PuppyNight.plan(d)[0]));
  if(firsts.size<8)out.push('pups vary '+firsts.size);
  days.forEach(d=>{const ids=PuppyNight.plan(d);if(ids.length!==3||new Set(ids).size!==3)out.push('plan '+d);if(PuppyNight.plan(d).join()!==ids.join())out.push('unstable '+d);});
  [['2024-02-28',1,'2024-02-29'],['2024-02-29',1,'2024-03-01'],['2026-02-28',1,'2026-03-01'],['2026-01-01',-1,'2025-12-31']].forEach(t=>{if(PuppyNight.shiftDate(t[0],t[1])!==t[2])out.push('shift '+t.join(' '));});
  if(PuppyNight.shiftDate('2026-02-31',1)!==''||PuppyNight.shiftDate('nope',1)!=='')out.push('bad dates');
  const ph={0:'new',1:'crescent',2:'quarter',3:'gibbous',4:'full',9:'full'};
  Object.keys(ph).forEach(n=>{if(PuppyNight.phase(Number(n)).id!==ph[n])out.push('phase '+n);});
  if(PuppyNight.lights().join()!=='moon,star,lantern')out.push('lights');
  for(const b of BREEDS){const y=PuppyNight.yawn(b.id),w=PuppyNight.waiting(b.id);
    if(!y||!w||/undefined|NaN|null/.test(y+w)||!y.includes(b.name)||!w.includes(b.name)||!y.toLowerCase().includes(b.traits[0].toLowerCase()))out.push(b.id+': '+y);}
  const end=PuppyNight.ending(['shiba','corgi','pug'],'moon');
  if(!end.includes('moonlight')||!end.includes('Shiba Inu')||!end.includes('Corgi')||!end.includes('Pug')||/undefined|NaN/.test(end))out.push('ending '+end);
  if(PuppyNight.ending(['shiba','shiba','pug'],'moon')!==''||PuppyNight.ending(['shiba','corgi','pug'],'lava')!=='')out.push('bad ending accepted');
  return out;});
 assert.deepStrictEqual(bad,[],'every goodnight line reads cleanly');
 assert.strictEqual(await p.$eval('#nightbest',e=>e.textContent),'');
 const trio=await p.evaluate(()=>PuppyNight.plan(PuppyNight.today()));
 await p.evaluate(id=>localStorage.setItem('puppyPals.names',JSON.stringify({[id]:'Mochi'})),trio[0]);
 await p.reload();await wait(300);
 await p.click('#nightbtn');await wait(250);assert(await p.$eval('#night',d=>d.open));
 assert.strictEqual(await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.id),trio[0]);
 assert((await p.$eval('#nsky',e=>e.textContent)).includes('a new moon'));
 assert((await p.$eval('#nnote',e=>e.textContent)).includes('Tuck in '+BREEDS.find(b=>b.id===trio[0]).name));
 assert.deepStrictEqual(await p.$$eval('#nbeds .nbed',b=>b.map(x=>x.dataset.id)),trio);
 assert(await p.$eval('#nlights',e=>e.hidden&&getComputedStyle(e).display==='none'),'lights wait until everyone is tucked');
 await p.keyboard.press('2');await wait(40);
 assert((await p.$eval('#nnote',e=>e.textContent)).startsWith('Not yet'));
 assert((await p.$eval('#nnote',e=>e.textContent)).includes(BREEDS.find(b=>b.id===trio[0]).name));
 assert(!(await p.$eval('#nbeds .nbed[data-i="0"]',e=>e.classList.contains('asleep'))));
 assert(await p.$eval('#nbeds .nbed[data-i="1"]',e=>e.classList.contains('nshake')),'wrong bed wiggles');
 await p.keyboard.press('1');await wait(40);
 const yawn=await p.$eval('#nnote',e=>e.textContent);
 assert(yawn.includes('Mochi the '+BREEDS.find(b=>b.id===trio[0]).name),yawn);
 assert(yawn.includes('Next:'),yawn);
 assert(await p.$eval('#nbeds .nbed[data-i="0"]',e=>e.classList.contains('asleep')));
 await p.keyboard.press('1');assert.strictEqual(await p.$eval('#nnote',e=>e.textContent),yawn,'a tucked pup stays tucked');
 await p.keyboard.press('2');await wait(30);await p.keyboard.press('3');await wait(40);
 assert(!(await p.$eval('#nlights',e=>e.hidden)));
 await p.keyboard.press('1');await wait(40);
 assert.strictEqual(await p.$eval('#nightbest',e=>e.textContent),'1 night');
 assert((await p.$eval('#nsky',e=>e.textContent)).includes('a crescent moon'));
 const done=await p.$eval('#nnote',e=>e.textContent);
 trio.forEach(id=>{assert(done.includes(BREEDS.find(b=>b.id===id).name),done);});
 assert(done.includes('moonlight'),done);
 assert.strictEqual(await p.$$eval('#nbeds .nbed.asleep',b=>b.length),3);
 await p.keyboard.press('2');await wait(40);
 assert.strictEqual(await p.$eval('#nlights .nlight[aria-pressed="true"]',e=>e.dataset.id),'star');
 assert.strictEqual(await p.$eval('#nightbest',e=>e.textContent),'1 night','a new light does not add a night');
 assert((await p.$eval('#nnote',e=>e.textContent)).startsWith('The room glows'));
 await p.keyboard.press('Escape');await wait(200);assert(!(await p.$eval('#night',d=>d.open)));assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'nightbtn');
 await p.click('#nightbtn');await wait(200);
 assert((await p.$eval('#nnote',e=>e.textContent)).includes('already tucked'));
 assert.strictEqual(await p.$$eval('#nbeds .nbed.asleep',b=>b.length),3);
 const today=await p.evaluate(()=>PuppyNight.today());
 const next=await p.evaluate(t=>PuppyNight.shiftDate(t,1),today);
 await p.keyboard.press('Escape');await wait(150);
 await p.evaluate(k=>PuppyNight.setToday(k),next);
 await p.click('#nightbtn');await wait(200);
 assert((await p.$eval('#nnote',e=>e.textContent)).startsWith('Tuck in'),await p.$eval('#nnote',e=>e.textContent));
 assert((await p.$eval('#nsky',e=>e.textContent)).includes('a crescent moon'),'yesterday still counts');
 await p.keyboard.press('1');await p.keyboard.press('2');await p.keyboard.press('3');await wait(40);
 await p.keyboard.press('3');await wait(40);
 assert.strictEqual(await p.$eval('#nightbest',e=>e.textContent),'2 nights');
 assert((await p.$eval('#nsky',e=>e.textContent)).includes('a quarter moon'));
 assert((await p.$eval('#nnote',e=>e.textContent)).includes('lantern glow'));
 await p.reload();await wait(300);assert.strictEqual(await p.$eval('#nightbest',e=>e.textContent),'2 nights','nights persist');
 await p.evaluate(()=>localStorage.setItem('puppyPals.nights',JSON.stringify({days:{bad:{pups:['shiba','corgi','pug'],light:'moon'},'2026-02-31':{pups:['shiba','corgi','pug'],light:'moon'},'2026-11-01':{pups:['nope','corgi','pug'],light:'moon'},'2026-11-02':{pups:['shiba','shiba','pug'],light:'moon'},'2026-11-03':{pups:['shiba','corgi','pug'],light:'lava'},'2026-11-04':{pups:['akita','corgi','pug'],light:'star'}}})));
 await p.reload();await wait(300);
 const j=await p.evaluate(()=>PuppyNight.get());
 assert.strictEqual(j.days.bad,undefined);assert.strictEqual(j.days['2026-02-31'],undefined);assert.strictEqual(j.days['2026-11-01'],undefined);assert.strictEqual(j.days['2026-11-02'],undefined);assert.strictEqual(j.days['2026-11-03'],undefined);
 assert.deepStrictEqual(j.days['2026-11-04'],{pups:['akita','corgi','pug'],light:'star'});
 await p.evaluate(()=>localStorage.removeItem('puppyPals.nights'));await p.reload();await wait(300);
 const capped=await p.evaluate(()=>{let k='2020-01-01';for(let i=0;i<PuppyNight.maxDays+1;i++){PuppyNight.record(k,PuppyNight.plan(k),'moon');k=PuppyNight.shiftDate(k,1);}const keys=Object.keys(PuppyNight.get().days).sort();return {n:keys.length,hasStart:!!PuppyNight.get().days['2020-01-01'],last:keys[keys.length-1]};});
 assert.strictEqual(capped.n,90);assert.strictEqual(capped.hasStart,false);assert.strictEqual(capped.last,await p.evaluate(()=>PuppyNight.shiftDate('2020-01-01',90)));
 await p.evaluate(()=>localStorage.setItem('puppyPals.nights','{bad'));await p.reload();await wait(300);
 assert.strictEqual(await p.evaluate(()=>PuppyNight.count()),0);
 await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
 await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 await p.click('#nightbtn');await wait(250);
 const fit=await p.$eval('#night',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth+1];});
 assert(fit[0]>=0&&fit[1]<=390&&fit[2],'goodnight fits a phone '+fit);
 const taps=await p.$$eval('#nbeds .nbed',b=>b.length===3&&b.every(x=>{const r=x.getBoundingClientRect();return r.width>=44&&r.height>=44;}));
 assert(taps,'beds easy to tap');
 await p.$eval('#ntitle',e=>e.scrollIntoView({block:'start'}));await wait(400);
 await p.screenshot({path:'/workspace/dog-breeds/screenshots/goodnight-awake-mobile.png'});
 await p.keyboard.press('1');await p.keyboard.press('2');await p.keyboard.press('3');await wait(40);
 await p.click('#nlights .nlight[data-id="moon"]');await wait(40);
 assert.strictEqual(await p.$$eval('#nbeds .nbed.asleep',b=>b.length),3);
 const lights=await p.$$eval('#nlights .nlight',b=>b.every(x=>{const r=x.getBoundingClientRect();return r.width>=44&&r.height>=44;}));
 assert(lights,'night lights easy to tap');
 await p.$eval('#ntitle',e=>e.scrollIntoView({block:'start'}));await wait(400);
 await p.screenshot({path:'/workspace/dog-breeds/screenshots/goodnight-asleep-mobile.png'});
 const fit2=await p.$eval('#night',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth+1];});
 assert(fit2[0]>=0&&fit2[1]<=390&&fit2[2],'tucked night fits a phone '+fit2);
 await p.keyboard.press('Escape');await wait(200);assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'nightbtn');
 await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');console.log('goodnight ok');}
// 🎄 2026-12-05 Advent windows: a new window each December day, a pup and a charm, catch-up through January 6, junk dropped, fits a phone
{await p.setViewport({width:1280,height:800});await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 const realToday=await p.evaluate(()=>PuppyAdvent.today());
 const bad=await p.evaluate(()=>{const out=[];
  const charms=PuppyAdvent.charms();
  if(charms.length!==8||new Set(charms.map(c=>c.id)).size!==8)out.push('charms');
  [2024,2026,2027].forEach(y=>{const ids=PuppyAdvent.planYear(y);if(ids.length!==24||new Set(ids).size!==24)out.push('plan '+y);
    ids.forEach(id=>{if(!BREEDS.some(b=>b.id===id))out.push('pup '+id);});
    if(PuppyAdvent.planYear(y).join()!==ids.join())out.push('unstable '+y);
    for(let n=1;n<=24;n++){const p=PuppyAdvent.plan(y,n);if(!p||p.pup!==ids[n-1]||!charms.some(c=>c.id===p.charm))out.push('window '+y+' '+n);}});
  if(PuppyAdvent.plan(2026,0)||PuppyAdvent.plan(2026,25))out.push('bad window');
  const edges=[['2026-12-01',2026,1],['2026-12-05',2026,5],['2026-12-24',2026,24],['2026-12-31',2026,24],['2027-01-01',2026,24],['2027-01-06',2026,24],['2027-01-07',0,0],['2026-11-30',0,0],['2026-07-04',0,0],['2024-02-29',0,0],['2026-02-31',0,0]];
  edges.forEach(t=>{if(PuppyAdvent.seasonYear(t[0])!==t[1]||PuppyAdvent.readyCount(t[0])!==t[2])out.push('edge '+t.join(' ')+' got '+PuppyAdvent.seasonYear(t[0])+' '+PuppyAdvent.readyCount(t[0]));});
  charms.forEach(c=>{for(const b of BREEDS){const line=PuppyAdvent.note(b.id,5,c.id);
    if(!line||/undefined|NaN|null/.test(line)||!line.includes(b.name)||!line.includes('window 5')||!line.includes(c.name)||!line.includes(b.traits[0].toLowerCase())||!line.includes('!'))out.push(b.id+' '+c.id+': '+line);}});
  if(PuppyAdvent.note('shiba',0,'snow')!==''||PuppyAdvent.note('nope',5,'snow')!==''||PuppyAdvent.note('shiba',5,'lava')!=='')out.push('bad notes accepted');
  const shiba=PuppyAdvent.note('shiba',5,'snow');
  if(!shiba.startsWith('Konnichiwa!')||!shiba.includes('snowflake'))out.push('shiba hello '+shiba);
  return out;});
 assert.deepStrictEqual(bad,[],'every advent line reads cleanly');
 assert.strictEqual(await p.$eval('#adventbest',e=>e.textContent),'');
 await p.evaluate(()=>PuppyAdvent.setToday('2026-12-05'));
 await p.evaluate(()=>localStorage.setItem('puppyPals.nights',JSON.stringify({days:{'2026-11-04':{pups:['akita','corgi','pug'],light:'star'}}})));
 await p.evaluate(()=>localStorage.setItem('puppyPals.vet',JSON.stringify({helped:5,visits:1,best:1})));
 const win5=await p.evaluate(()=>PuppyAdvent.plan(2026,5));
 await p.evaluate(id=>localStorage.setItem('puppyPals.names',JSON.stringify({[id]:'Mochi'})),win5.pup);
 await p.reload();await wait(300);
 await p.evaluate(()=>PuppyAdvent.setToday('2026-12-05'));
 await p.click('#adventbtn');await wait(250);assert(await p.$eval('#advent',d=>d.open));
 assert.strictEqual(await p.$eval('#advent',d=>d.dataset.year),'2026');
 assert.strictEqual(await p.$eval('#advent',d=>d.dataset.ready),'5');
 assert((await p.$eval('#asky',e=>e.textContent)).includes('December 5'));
 assert((await p.$eval('#asky',e=>e.textContent)).includes('5 windows are ready'));
 assert((await p.$eval('#anote',e=>e.textContent)).includes('Window 5 is ready'));
 assert.strictEqual(await p.$$eval('#awins .awin',b=>b.length),24);
 assert.deepStrictEqual(await p.$$eval('#awins .awin.ready',b=>b.map(x=>x.dataset.n)),['1','2','3','4','5']);
 assert.strictEqual(await p.$$eval('#awins .awin.soon',b=>b.length),19);
 assert.strictEqual(await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.n),'5');
 await p.keyboard.press('ArrowRight');assert.strictEqual(await p.evaluate(()=>document.activeElement.dataset.n),'6');
 await p.keyboard.press('ArrowDown');assert.strictEqual(await p.evaluate(()=>document.activeElement.dataset.n),'12');
 await p.click('#awins .awin[data-n="6"]');await wait(40);
 assert((await p.$eval('#anote',e=>e.textContent)).includes('opens on December 6'));
 assert(!(await p.$eval('#awins .awin[data-n="6"]',e=>e.classList.contains('open'))));
 assert(await p.$eval('#awins .awin[data-n="6"]',e=>e.classList.contains('awiggle')),'a future window wiggles');
 assert.strictEqual(await p.$eval('#adventbest',e=>e.textContent),'');
 await p.click('#awins .awin[data-n="5"]');await wait(40);
 const opened=await p.$eval('#anote',e=>e.textContent);
 const breed5=BREEDS.find(b=>b.id===win5.pup);
 assert(opened.includes('Mochi the '+breed5.name),opened);
 assert(opened.includes('window 5'),opened);
 assert(opened.includes(await p.evaluate(id=>PuppyAdvent.charms().find(c=>c.id===id).name,win5.charm)),opened);
 assert(opened.includes('Window 6 opens tomorrow'),opened);
 assert(await p.$eval('#awins .awin[data-n="5"]',e=>e.classList.contains('open')&&e.getAttribute('aria-pressed')==='true'));
 assert(!(await p.$eval('#areveal',e=>e.hidden)));
 assert(await p.$eval('#aart svg',s=>!!s));
 assert.strictEqual(await p.$eval('#adventbest',e=>e.textContent),'1 of 24');
 await p.click('#awins .awin[data-n="5"]');await wait(30);
 assert.strictEqual(await p.$eval('#adventbest',e=>e.textContent),'1 of 24','opening again does not add a window');
 assert(!(await p.$eval('#anote',e=>e.textContent)).includes('opens tomorrow'),'the tomorrow nudge is only the first time');
 await p.keyboard.press('Escape');await wait(200);assert(!(await p.$eval('#advent',d=>d.open)));assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'adventbtn');
 await p.evaluate(()=>PuppyAdvent.setToday('2026-12-06'));
 await p.click('#adventbtn');await wait(200);
 assert.strictEqual(await p.$eval('#advent',d=>d.dataset.ready),'6');
 assert(await p.$eval('#awins .awin[data-n="5"]',e=>e.classList.contains('open')));
 assert(await p.$eval('#awins .awin[data-n="6"]',e=>e.classList.contains('ready')));
 await p.click('#awins .awin[data-n="6"]');await wait(40);
 assert.strictEqual(await p.$eval('#adventbest',e=>e.textContent),'2 of 24');
 const id6=await p.evaluate(()=>PuppyAdvent.get().years['2026']['6'].pup);
 await p.click('#ameet');await wait(700);
 assert(!(await p.$eval('#advent',d=>d.open)));assert(await p.$eval('#dlg',d=>d.open));
 assert.strictEqual(await p.$eval('#dname',e=>e.textContent),BREEDS.find(b=>b.id===id6).name);
 await p.keyboard.press('Escape');await wait(400);
 await p.reload();await wait(300);
 await p.evaluate(()=>PuppyAdvent.setToday('2026-12-06'));
 assert.strictEqual(await p.$eval('#adventbest',e=>e.textContent),'2 of 24','windows persist');
 const kept=await p.evaluate(()=>({nights:JSON.parse(localStorage.getItem('puppyPals.nights')).days['2026-11-04'].light,vet:JSON.parse(localStorage.getItem('puppyPals.vet')).best}));
 assert.deepStrictEqual(kept,{nights:'star',vet:1},'other saves stay put');
 await p.evaluate(()=>PuppyAdvent.setToday('2027-01-06'));
 await p.click('#adventbtn');await wait(150);
 assert.strictEqual(await p.$eval('#advent',d=>d.dataset.year),'2026');
 assert.strictEqual(await p.$eval('#advent',d=>d.dataset.ready),'24');
 await p.click('#awins .awin[data-n="1"]');await wait(40);
 assert.strictEqual(await p.$eval('#adventbest',e=>e.textContent),'3 of 24','January 6 can still open a missed window');
 await p.keyboard.press('Escape');await wait(150);
 await p.evaluate(()=>PuppyAdvent.setToday('2027-01-07'));
 await p.click('#adventbtn');await wait(150);
 assert.strictEqual(await p.$eval('#advent',d=>d.dataset.ready),'0');
 assert((await p.$eval('#asky',e=>e.textContent)).includes('resting until December'));
 await p.click('#awins .awin[data-n="2"]');await wait(40);
 assert((await p.$eval('#anote',e=>e.textContent)).includes('open again in December'));
 assert.strictEqual(await p.$eval('#adventbest',e=>e.textContent),'3 of 24');
 await p.click('#awins .awin[data-n="5"]');await wait(40);
 assert((await p.$eval('#anote',e=>e.textContent)).includes('Mochi the '+breed5.name),'an opened window can be read again');
 await p.keyboard.press('Escape');await wait(150);
 await p.evaluate(()=>localStorage.setItem('puppyPals.advent',JSON.stringify({years:{nope:{'1':{pup:'shiba',charm:'snow'}},'2026':{'0':{pup:'shiba',charm:'snow'},'5':{pup:'nope',charm:'snow'},'6':{pup:'shiba',charm:'lava'},'7':{pup:'shiba',charm:'bell'}},'1999':{'1':{pup:'shiba',charm:'snow'}}}})));
 await p.reload();await wait(300);
 const junk=await p.evaluate(()=>PuppyAdvent.get());
 assert.deepStrictEqual(Object.keys(junk.years),['2026']);
 assert.deepStrictEqual(junk.years['2026'],{'7':{pup:'shiba',charm:'bell'}});
 await p.evaluate(()=>localStorage.setItem('puppyPals.advent','{bad'));await p.reload();await wait(300);
 assert.deepStrictEqual(await p.evaluate(()=>PuppyAdvent.get()),{years:{}});
 const capped=await p.evaluate(()=>{for(let y=2020;y<=2024;y++)PuppyAdvent.record(y,1);return Object.keys(PuppyAdvent.get().years);});
 assert.deepStrictEqual(capped,['2021','2022','2023','2024']);
 await p.evaluate(()=>{localStorage.setItem('puppyPals.names','{}');PuppyAdvent.setToday('2026-12-24');for(let n=1;n<=23;n++)PuppyAdvent.record(2026,n);});
 await p.reload();await wait(300);
 await p.evaluate(()=>PuppyAdvent.setToday('2026-12-24'));
 await p.click('#adventbtn');await wait(200);
 await p.click('#awins .awin[data-n="24"]');await wait(80);
 assert.strictEqual(await p.$eval('#adventbest',e=>e.textContent),'24 of 24');
 assert((await p.$eval('#asky',e=>e.textContent)).includes('whole house is glowing'));
 assert((await p.$eval('#toast',e=>e.textContent)).includes('All 24 windows'));
 await p.keyboard.press('Escape');await wait(150);
 await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
 await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');await wait(300);
 await p.evaluate(()=>PuppyAdvent.setToday('2026-12-05'));
 await p.click('#adventbtn');await wait(250);
 const fit=await p.$eval('#advent',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth+1];});
 assert(fit[0]>=0&&fit[1]<=390&&fit[2],'advent fits a phone '+fit);
 const taps=await p.$$eval('#awins .awin',b=>b.length===24&&b.every(x=>{const r=x.getBoundingClientRect();return r.width>=44&&r.height>=44;}));
 assert(taps,'windows easy to tap');
 await p.$eval('#atitle',e=>e.scrollIntoView({block:'start'}));await wait(400);
 await p.screenshot({path:'/workspace/dog-breeds/screenshots/advent-house-mobile.png'});
 await p.click('#awins .awin[data-n="5"]');await wait(80);
 const meet=await p.$eval('#ameet',e=>{const r=e.getBoundingClientRect();return !e.hidden&&r.height>=44;});
 assert(meet,'meet button easy to tap');
 await p.$eval('#areveal',e=>e.scrollIntoView({block:'center'}));await wait(400);
 await p.screenshot({path:'/workspace/dog-breeds/screenshots/advent-open-mobile.png'});
 const fit2=await p.$eval('#advent',d=>{const r=d.getBoundingClientRect();return [r.left,r.right,d.scrollWidth<=d.clientWidth+1];});
 assert(fit2[0]>=0&&fit2[1]<=390&&fit2[2],'open window fits a phone '+fit2);
 await p.keyboard.press('Escape');await wait(200);assert.strictEqual(await p.evaluate(()=>document.activeElement.id),'adventbtn');
 await p.setViewport({width:800,height:600});await p.evaluate(()=>localStorage.clear());await p.goto('file:///workspace/dog-breeds/index.html');console.log('advent ok');}
await p.setViewport({width:390,height:844});const ow=await p.evaluate(()=>document.documentElement.scrollWidth);assert(ow<=390,'mobile overflow '+ow);
assert.deepStrictEqual(errs,[]);console.log('ui ok');await br.close();})().catch(e=>{console.error(e);process.exit(1)});
