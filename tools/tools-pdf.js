const { chromium } = require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+path.resolve('cv/cv.html'));await p.evaluate(()=>document.fonts.ready);
await p.pdf({path:'cv/CV-Dario-Matteucci-bozza.pdf',preferCSSPageSize:true,printBackground:true});
await p.screenshot({path:'cv/cv-preview.png',fullPage:true});await p.goto('file://'+path.resolve('pdf/portfolio.html'));await p.evaluate(()=>document.fonts.ready);
await p.pdf({path:'pdf/Portfolio-Dario-Matteucci-bozza.pdf',preferCSSPageSize:true,printBackground:true});await b.close();})();
