const puppeteer=require('puppeteer-core');(async()=>{const [,,url,out,w,h,full]=process.argv;const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox']});
const p=await b.newPage();await p.setViewport({width:+w||1200,height:+h||900});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log('LOG',m.text()));
await p.goto(url);await new Promise(r=>setTimeout(r,400));await p.screenshot({path:out,fullPage:!!full});await b.close();})();
