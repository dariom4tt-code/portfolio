(function(){
'use strict';
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- hero: il case si apre con lo scroll ---- */
var hero=document.getElementById('top');
var cl=function(x){return Math.min(1,Math.max(0,x))};
function onScroll(){
  var pin=hero.querySelector('.pin'),p;
  if(reduce){p=1}else{var h=hero.offsetHeight-innerHeight;p=cl(scrollY/h)}
  var r=cl((p-.18)/.34),o=cl((p-.56)/.3),c=cl((p-.86)/.12);
  pin.style.setProperty('--p',p.toFixed(3));pin.style.setProperty('--r',r.toFixed(3));pin.style.setProperty('--o',o.toFixed(3));pin.style.setProperty('--c',c.toFixed(3));
  pin.style.setProperty('--h',cl(1-p*6).toFixed(3));
}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);onScroll();

/* ---- comparsa delle sezioni ---- */
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});
document.querySelectorAll('.rv').forEach(function(el){io.observe(el)});

/* ---- quaderno: lo scroll gira le pagine ---- */
(function(){
  var sec=document.getElementById('quaderno'),book=document.getElementById('book');if(!sec||!book)return;
  var mqb=matchMedia('(min-width:821px) and (min-height:640px) and (prefers-reduced-motion:no-preference)'),leaves=[].slice.call(book.querySelectorAll('.leaf'));
  var cl=function(x){return Math.min(1,Math.max(0,x))};
  function upd(){
    if(!mqb.matches)return;
    var len=sec.offsetHeight-innerHeight,y=cl(-sec.getBoundingClientRect().top/len);
    var f0=cl((y-.08)/.3),f1=cl((y-.52)/.3);
    book.style.setProperty('--f0',f0.toFixed(3));book.style.setProperty('--f1',f1.toFixed(3));
    leaves.forEach(function(l,i){var f=i===0?f0:i===1?f1:0;l.style.zIndex=f>.5?i:leaves.length-i});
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
  var a=p.page?'<a class="btn" href="'+p.page+'">Apri la pagina del progetto</a>':'<span class="mono" style="color:var(--dim)">Pagina del progetto in preparazione</span>';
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
  vid=null;nov.hidden=!!v.src;osd.textContent=(v.src||v.url)?'▶ PLAY':'■ NESSUN SEGNALE';
  nov.textContent=v.url?'▶ GUARDA SU YOUTUBE':'VIDEO IN ARRIVO';nov.hidden=true;
  if((v.src||v.yt)&&inView)preview();
}
var ifr=null;
function ytcmd(f){if(ifr&&ifr.contentWindow)ifr.contentWindow.postMessage(JSON.stringify({event:'command',func:f,args:[]}),'*')}
function preview(){
  var v=V[cur];
  if(v.yt){
    if(!ifr){
      ifr=document.createElement('iframe');
      ifr.src='https://www.youtube-nocookie.com/embed/'+v.yt+'?autoplay='+(reduce?0:1)+'&mute=1&playsinline=1&rel=0&modestbranding=1&loop=1&playlist='+v.yt+'&enablejsapi=1';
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
new IntersectionObserver(function(es){inView=es[0].isIntersecting;if(ifr&&!inView)ytcmd('pauseVideo');if(vid){inView&&!reduce?vid.play().catch(function(){}):vid.pause()}else if(inView)preview()},{threshold:.4}).observe(scr);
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
scr.addEventListener('click',function(){if(!ifr)play()});
scr.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();play()}});
load(0);
})();
