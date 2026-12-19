(function(){
'use strict';
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- hero: il nome si scompone, il muro si rompe, sale il DVD, si apre e ci si entra ---- */
var hero=document.getElementById('top'),pin=hero.querySelector('.pin'),stage=document.getElementById('stage'),wall=document.getElementById('wall'),nameEl=document.getElementById('bigname');
var cl=function(x){return Math.min(1,Math.max(0,x))};
var HERO=window.HERO={p:0,gl:false,rect:null,render:null};
var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
var letters=[],tiles=[];
[].forEach.call(nameEl.children,function(sp){var t=sp.textContent;sp.textContent='';t.split('').forEach(function(ch){var i=document.createElement('i');i.textContent=ch;sp.appendChild(i);letters.push({el:i,x:rnd()-.5,y:.45+rnd()*.7,r:(rnd()-.5)*260,d:0})})});
letters.forEach(function(l,i){l.d=i/letters.length*.55});
function buildWall(){
  wall.innerHTML='';tiles=[];
  var W=innerWidth,H=innerHeight,cols=W>820?9:5,rows=W>820?5:8;
  wall.style.gridTemplateColumns='repeat('+cols+',1fr)';wall.style.gridTemplateRows='repeat('+rows+',1fr)';
  for(var r=0;r<rows;r++)for(var c=0;c<cols;c++){
    var d=document.createElement('b'),cx=(c+.5)/cols,cy=(r+.5)/rows,dist=Math.hypot(cx-.5,(cy-.5)*H/W*1.2);
    d.style.setProperty('--v',(.55+rnd()*.45).toFixed(2));wall.appendChild(d);
    tiles.push({el:d,start:.36+dist*.12,dx:(cx-.5)*W*(.5+rnd()*.5)+(rnd()-.5)*80,dy:H*(.55+rnd()*.7),rot:(rnd()-.5)*120});
  }
}
var zc={tx:0,ty:0,S:1};
function measure(){
  var sv=pin.getAttribute('style');pin.style.setProperty('--r',1);pin.style.setProperty('--o',1);pin.style.setProperty('--z',0);stage.style.transform='none';stage.style.transformOrigin='0 0';
  var pr=pin.getBoundingClientRect(),sr=stage.getBoundingClientRect(),d=pin.querySelector('.disc').getBoundingClientRect();
  var dcx=d.left+d.width/2,dcy=d.top+d.height/2;
  zc.tx=pr.left+pr.width/2-dcx;zc.ty=pr.top+pr.height/2-dcy;zc.S=Math.hypot(pr.width,pr.height)*1.15/d.width;
  stage.style.transformOrigin=(dcx-sr.left)+'px '+(dcy-sr.top)+'px';
  pin.style.setProperty('--o',0);var fr=pin.querySelector('.case3d').getBoundingClientRect();HERO.rect={x:fr.left-pr.left,y:fr.top-pr.top,w:fr.width,h:fr.height};
  if(sv===null)pin.removeAttribute('style');else pin.setAttribute('style',sv);
}
function onScroll(){
  var p,s=pin.style;
  if(reduce){p=1}else{p=cl(scrollY/(hero.offsetHeight-innerHeight))}
  var m=reduce?1:cl((p-.5)/.1)*(1-cl((p-.8)/.08)),r=reduce?1:cl((p-.4)/.22),o=reduce?1:cl((p-.6)/.18),z=reduce?0:cl((p-.8)/.19);
  s.setProperty('--r',r.toFixed(3));s.setProperty('--o',o.toFixed(3));s.setProperty('--z',z.toFixed(3));s.setProperty('--m',m.toFixed(3));
  s.setProperty('--h',reduce?0:cl(1-p*10).toFixed(3));s.setProperty('--f',reduce?1:(1-cl((p-.78)/.1)).toFixed(3));
  pin.classList.toggle('m-on',m>.5);HERO.p=p;if(HERO.render)HERO.render();
  if(!reduce){
    var S=cl((p-.1)/.24);
    letters.forEach(function(l){var t=cl((S-l.d)/.45),e=t*t;l.el.style.transform=t?'translate('+(l.x*innerWidth*.9*t).toFixed(1)+'px,'+(l.y*innerHeight*e).toFixed(1)+'px) rotate('+(l.r*t).toFixed(1)+'deg)':'';l.el.style.opacity=t?(1-t*t).toFixed(3):''});
    var any=false;
    tiles.forEach(function(t){var q=cl((p-t.start)/.17),e=q*q;if(q<1)any=true;t.el.style.transform=q?'translate('+(t.dx*q).toFixed(1)+'px,'+(t.dy*e).toFixed(1)+'px) rotate('+(t.rot*q).toFixed(1)+'deg)':'';t.el.style.opacity=q?(1-q*q*q).toFixed(3):''});
    wall.style.visibility=(any&&!HERO.gl)?'visible':'hidden';
    stage.style.transform=z?'translate('+(zc.tx*z).toFixed(1)+'px,'+(zc.ty*z).toFixed(1)+'px) scale('+(1+(zc.S-1)*z*z*z).toFixed(3)+')':'';
  }
}
buildWall();measure();
addEventListener('scroll',onScroll,{passive:true});
addEventListener('resize',function(){seed=7;buildWall();measure();if(HERO.rebuild)HERO.rebuild();onScroll()});onScroll();
document.addEventListener('hero:gl',function(){if(HERO.rebuild)HERO.rebuild();onScroll()});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){measure();onScroll()});

/* ---- menu hamburger ---- */
(function(){
  var bt=document.getElementById('burger'),menu=document.getElementById('menu');if(!bt)return;
  function set(o){bt.setAttribute('aria-expanded',o);bt.setAttribute('aria-label',o?'Chiudi il menu':'Apri il menu');menu.classList.toggle('open',o);document.body.style.overflow=o?'hidden':''}
  bt.addEventListener('click',function(){set(bt.getAttribute('aria-expanded')!=='true')});
  menu.addEventListener('click',function(e){if(e.target.tagName==='A')set(false)});
  addEventListener('keydown',function(e){if(e.key==='Escape')set(false)});
  addEventListener('resize',function(){if(innerWidth>820)set(false)});
})();

/* ---- comparsa delle sezioni ---- */
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});
document.querySelectorAll('.rv').forEach(function(el){io.observe(el)});

/* ---- quaderno: lo scroll gira le pagine (desktop: coppie di pagine; telefono: una pagina alla volta) ---- */
(function(){
  var sec=document.getElementById('quaderno'),book=document.getElementById('book');if(!sec||!book)return;
  var mqd=matchMedia('(min-width:821px) and (min-height:640px) and (prefers-reduced-motion:no-preference)'),mqm=matchMedia('(max-width:820px) and (prefers-reduced-motion:no-preference)');
  var cl=function(x){return Math.min(1,Math.max(0,x))};
  var leaves=[].slice.call(book.querySelectorAll('.leaf'));
  var pages=[leaves[0].querySelector('.front'),leaves[0].querySelector('.back'),leaves[1].querySelector('.front'),leaves[1].querySelector('.back'),leaves[2].querySelector('.front')];
  var mb=document.createElement('div');mb.className='mbook';mb.setAttribute('aria-hidden','false');
  var ml=pages.map(function(pg){var l=document.createElement('div');l.className='ml';var f=pg.cloneNode(true);f.classList.remove('front','back');var k=document.createElement('div');k.className='pg mb';l.appendChild(f);l.appendChild(k);mb.appendChild(l);return l});
  var rg=document.createElement('i');rg.className='rings';mb.appendChild(rg);
  book.parentNode.appendChild(mb);
  function prog(){var len=sec.offsetHeight-innerHeight;return cl(-sec.getBoundingClientRect().top/len)}
  function upd(){
    var y;
    if(mqd.matches){
      y=prog();var f0=cl((y-.08)/.3),f1=cl((y-.52)/.3);
      book.style.setProperty('--f0',f0.toFixed(3));book.style.setProperty('--f1',f1.toFixed(3));
      leaves.forEach(function(l,i){var f=i===0?f0:i===1?f1:0;l.style.zIndex=f>.5?i:leaves.length-i});
    }else if(mqm.matches){
      y=prog();
      ml.forEach(function(l,i){
        if(i===ml.length-1){l.style.zIndex=1;return}
        var f=cl((y-.05-i*.22)/.2);
        l.style.transform='rotateY('+(-180*f).toFixed(1)+'deg)';l.style.opacity=f>.92?(1-(f-.92)/.08).toFixed(2):'1';l.style.zIndex=f>.5?i:ml.length-i;
      });
    }
  }
  addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);upd();
})();

/* ---- transizione tra i casi ---- */
document.documentElement.classList.add('js');
var co=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');co.unobserve(e.target)}})},{threshold:.06});
document.querySelectorAll('.case,#altri').forEach(function(el){co.observe(el)});

/* ---- voce di menu attiva ---- */
var links=[].slice.call(document.querySelectorAll('.nav ul a'));
var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){links.forEach(function(a){a.toggleAttribute('aria-current',a.getAttribute('href')==='#'+(P[e.target.id]||e.target.id==='altri'?'progetti':e.target.id))})}})},{rootMargin:'-45% 0px -50% 0px'});
document.querySelectorAll('main section[id]').forEach(function(s){so.observe(s)});

/* ---- scaffale dei progetti ---- */
var P={
 'viva':{t:'VIVA Frame',y:'2026',img:'img/viva-stanza-foto.webp',tag:'Project work ITS · idea condivisa da due persone',d:'Assistente virtuale con due personaggi 3D in una stanza virtuale: prototipo web funzionante e piano di marketing.',link:'https://vivaframe.dariom4tt.workers.dev/',lt:'Prova VIVA Frame',page:'#viva'},
 'puok':{t:'PUOK oltre Napoli',y:'2026',img:'img/p/puok-01.jpg',tag:'Project work ITS · internazionalizzazione',d:'Il primo mercato estero di un marchio di panini: scelta del paese, menu, test di sei settimane e budget a fasi. Scenari simulati.',page:'#puok'},
 'aegis':{t:'AEGIS',y:'2026',img:'img/p/aegis-logo.jpg',tag:'Progetto ITS · gruppo di 6',d:'Gioielli smart per la sicurezza personale: identità del marchio, packaging, prototipo dell\'app e campagna.',page:'#aegis'},
 'kpart':{t:'K-PART',y:'2026',img:null,tag:'Hackathon IMPACT · gruppo di 8',d:'Magazzino automatico con IA per le squadre di manutenzione: concept, demo interattiva con dati simulati e pitch.',page:'#kpart'},
 'casa-vico':{t:'Casa Vico',y:'2027',img:'img/p/cv-11.jpg',tag:'Progetto ITS · lavoro individuale',d:'Digital marketing per un B&B nel centro di Napoli: dalla Storia Instagram alla verifica della disponibilità.',page:'#casa-vico'},
 'origini':{t:'Origini',y:'2026',img:'img/p/orig-01.jpg',tag:'Progetto ITS · lavoro di coppia',d:'Pasta premium di un pastificio: posizionamento, reel da 25 secondi, cofanetti e piano da 30.000 € in tre mesi.',page:'#origini'},
 'vesu':{t:'Vesù Hostel',y:'2027',img:'img/p/vesu-01.jpg',tag:'Project work ITS · gruppo di 3',d:'Piano social e marketing per un ostello di 72 posti a Napoli: canali, calendario editoriale, KPI e budget.',page:'#vesu'}
};
var order=Object.keys(P),btns=[].slice.call(document.querySelectorAll('#list button')),dvd=document.getElementById('dvd'),pdesc=document.getElementById('pdesc');
function esc(s){return s.replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function select(id,focus){
  var p=P[id],n=order.indexOf(id)+1;
  btns.forEach(function(b){var on=b.dataset.id===id;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;if(on&&focus)b.focus()});
  var art=p.img?'<img src="'+p.img+'" alt="" width="1100" height="619">':'<div class="noimg">IMMAGINE DA AGGIUNGERE</div>';
  dvd.innerHTML='<div class="spine"><span>'+esc(p.t.toUpperCase())+'</span><i>0'+n+'</i></div><div class="art">'+art+'<div class="ct"><small>'+p.y+'</small><b>'+esc(p.t)+'</b></div></div>';
  var a='<button class="btn" type="button" data-open="'+id+'">Apri il progetto</button>';
  if(p.link)a+=' <a class="btn fill" href="'+p.link+'" target="_blank" rel="noopener">'+esc(p.lt)+'</a>';
  pdesc.innerHTML='<p class="mono acc tag">'+esc(p.tag)+'</p><p>'+esc(p.d)+'</p><p style="margin-top:14px">'+a+'</p>';
}
var scene=document.getElementById('progetti'),mq=matchMedia('(min-width:821px) and (min-height:720px) and (prefers-reduced-motion:no-preference)');
function pinned(){return mq.matches}
function goTo(i){var len=scene.offsetHeight-innerHeight,top=scene.getBoundingClientRect().top+scrollY;scrollTo({top:top+len*(i+.5)/order.length,behavior:'smooth'})}
var shown='viva';
function swap(id){
  if(id===shown)return;shown=id;select(id);
  if(dvd.animate)dvd.animate([{opacity:0,transform:'translateY(50px) rotateY(-40deg)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.7,.2,1)'});
}
function onScene(){
  if(!pinned())return;
  var len=scene.offsetHeight-innerHeight,y=-scene.getBoundingClientRect().top;
  var i=Math.min(order.length-1,Math.max(0,Math.floor(cl(y/len)*order.length)));
  scene.style.setProperty('--sp',cl(y/len).toFixed(3));swap(order[i]);
}
addEventListener('scroll',onScene,{passive:true});addEventListener('resize',onScene);
btns.forEach(function(b,i){
  b.addEventListener('click',function(){pinned()?goTo(i):select(b.dataset.id)});
  b.addEventListener('mouseenter',function(){if(!pinned()&&matchMedia('(hover:hover)').matches)select(b.dataset.id)});
  b.addEventListener('keydown',function(e){
    var d=e.key==='ArrowDown'||e.key==='ArrowRight'?1:e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:0;
    if(d){e.preventDefault();var n=(i+d+order.length)%order.length;if(pinned()){goTo(n);btns[n].focus()}else select(order[n],true)}
  });
});
select('viva');
/* ---- scheda progetto: si apre al clic, con immagini, video e materiali ---- */
var CV={'viva':{canva:'https://www.canva.com/d/YTM87ApVPXn3fq2'},'puok':{canva:'https://www.canva.com/d/1tsD6oi7b2L9QgF',tesina:true},'aegis':{canva:'https://www.canva.com/d/3nxxiA3jHdUXFgo'},'kpart':{canva:'https://www.canva.com/d/srnObalFgbMIgNl'},'casa-vico':{canva:'https://www.canva.com/d/eYfro0nElHgMI6Z'},'origini':{canva:'https://www.canva.com/d/9K5fpdeZepNs7xv'},'vesu':{canva:'https://www.canva.com/d/zho4C-_Ii5Du6ha'}};
var cd=document.getElementById('casedlg'),cdb=document.getElementById('cdbody'),cdn=document.getElementById('cdn'),lastBtn=null;
function mat(m){
  var s='<div class="mats"><h3>Materiali</h3><div class="matgrid">';
  s+=m.canva?'<a class="mat" href="'+m.canva+'" target="_blank" rel="noopener"><b>Presentazione</b><span>Apri su Canva ↗</span></a>':'<div class="mat off"><b>Presentazione</b><span>In arrivo</span></div>';
  s+=m.video?'<a class="mat" href="'+m.video+'" target="_blank" rel="noopener"><b>Video</b><span>Guarda ↗</span></a>':'<div class="mat off"><b>Video</b><span>In arrivo</span></div>';
  s+=m.drive?'<a class="mat" href="'+m.drive+'" target="_blank" rel="noopener"><b>Cartella Drive</b><span>Apri ↗</span></a>':'<div class="mat off"><b>Cartella Drive</b><span>In arrivo</span></div>';
  if(m.tesina!==undefined)s+=(typeof m.tesina==='string')?'<a class="mat" href="'+m.tesina+'" target="_blank" rel="noopener"><b>Tesina</b><span>Leggi ↗</span></a>':'<div class="mat off"><b>Tesina</b><span>In arrivo</span></div>';
  return s+'</div></div>';
}
function openCase(id,from){
  var sec=document.getElementById(id);if(!sec||!P[id])return;
  lastBtn=from||null;cdn.textContent=P[id].t;
  cdb.innerHTML=sec.outerHTML.replace(/ id="[^"]*"/,'').replace(/class="sec case"/,'class="sec"').replace(/ rv/g,' rv in')+mat(CV[id]||{});
  cd.scrollTop=0;if(!cd.open)cd.showModal();
  history.replaceState(null,'','#'+id);
}
function closeCase(){cd.close()}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-open]');if(b)openCase(b.dataset.open,b)});
document.getElementById('cdclose').onclick=closeCase;
cd.addEventListener('click',function(e){if(e.target===cd)closeCase()});
cd.addEventListener('close',function(){cdb.innerHTML='';if(location.hash&&P[location.hash.slice(1)])history.replaceState(null,'','#progetti');if(lastBtn)lastBtn.focus()});
function fromHash(){var id=location.hash.slice(1);if(P[id]){var s=document.getElementById('progetti');s.scrollIntoView();select(id);openCase(id)}}
addEventListener('hashchange',fromHash);addEventListener('load',function(){setTimeout(fromHash,50)});

/* ---- video: TV CRT + VHS ---- */
/* Quando un file video sarà disponibile, indicarlo in "src" (e, se si vuole, "url" per il link esterno). */
var V=[
 {title:'Backstage «Forma e Colore»',poster:'img/p/vhs-backstage.jpg',src:null,url:'https://www.youtube.com/watch?v=ZmxdjST2TAc',yt:'ZmxdjST2TAc',alt:'Fotogramma del backstage del servizio «Forma e Colore»'}
];
var cur=0,scr=document.getElementById('scr'),lb=document.getElementById('lb'),nov=document.getElementById('nov'),osd=document.getElementById('osd'),vid=null,inView=false;
function load(i){
  cur=i;var v=V[i];
  document.querySelectorAll('.vhs').forEach(function(b){b.setAttribute('aria-pressed',+b.dataset.v===i)});
  lb.innerHTML=v.poster?'<img id="poster" src="'+v.poster+'" alt="'+esc(v.alt||'')+'" width="1100" height="619">':'';
  vid=null;nov.hidden=!!v.src;osd.textContent=(v.src||v.url||v.yt)?'▶ PLAY':'■ NESSUN SEGNALE';
  nov.textContent=v.url?'▶ GUARDA SU YOUTUBE':'VIDEO IN ARRIVO';nov.hidden=true;
  if(v.src&&inView)preview();
}
var ifr=null;function v0(){return V[cur]}
function ytcmd(f){if(ifr&&ifr.contentWindow)ifr.contentWindow.postMessage(JSON.stringify({event:'command',func:f,args:[]}),'*')}
function preview(){
  var v=V[cur];
  if(v.yt){
    if(!ifr){
      ifr=document.createElement('iframe');
      ifr.src='https://www.youtube-nocookie.com/embed/'+v.yt+'?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1';
      ifr.title=v.title;ifr.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';ifr.allowFullscreen=true;ifr.loading='lazy';
      ifr.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;z-index:3';
      lb.appendChild(ifr);osd.hidden=true;
    } else if(!reduce){ytcmd('playVideo')}
    return;
  }
  if(!v.src||vid)return;
  vid=document.createElement('video');vid.muted=true;vid.loop=true;vid.playsInline=true;vid.setAttribute('aria-hidden','true');vid.poster=v.poster||'';vid.src=v.src;
  lb.appendChild(vid);if(!reduce)vid.play().catch(function(){});
}
document.querySelectorAll('.vhs').forEach(function(b){b.addEventListener('click',function(){load(+b.dataset.v)})});
new IntersectionObserver(function(es){inView=es[0].isIntersecting;if(ifr&&!inView)ytcmd('pauseVideo');if(v0().yt){return}if(vid){inView&&!reduce?vid.play().catch(function(){}):vid.pause()}else if(inView)preview()},{threshold:.4}).observe(scr);
var dlg=document.getElementById('dlg'),dlgbody=document.getElementById('dlgbody');
function play(){
  var v=V[cur];
  if(!v.src&&v.url){window.open(v.url,'_blank','noopener');return}
  if(!v.src){dlgbody.innerHTML='<p class="mono acc">Video in arrivo</p><p style="margin-top:8px">Questo video non è ancora stato caricato nel sito.</p>'}
  else{dlgbody.innerHTML='<video controls autoplay playsinline src="'+v.src+'" poster="'+(v.poster||'')+'"></video>'}
  dlg.showModal();
}
dlg.addEventListener('close',function(){dlgbody.innerHTML=''});
document.getElementById('dlgclose').onclick=function(){dlg.close()};
scr.addEventListener('click',function(){if(V[cur].yt){preview()}else if(!ifr)play()});
scr.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();if(V[cur].yt){preview()}else play()}});
load(0);
})();
