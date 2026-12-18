(function(){
'use strict';
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- hero: il case si apre con lo scroll ---- */
var hero=document.getElementById('top'),stage=document.getElementById('stage');
function onScroll(){
  if(reduce){stage.style.setProperty('--p',1);return;}
  var h=hero.offsetHeight-innerHeight, p=Math.min(1,Math.max(0,scrollY/(h*0.7)));
  stage.style.setProperty('--p',p.toFixed(3));
}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);onScroll();

/* ---- comparsa delle sezioni ---- */
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});
document.querySelectorAll('.rv').forEach(function(el){io.observe(el)});

/* ---- voce di menu attiva ---- */
var links=[].slice.call(document.querySelectorAll('.nav ul a'));
var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){links.forEach(function(a){a.toggleAttribute('aria-current',a.getAttribute('href')==='#'+(P[e.target.id]||e.target.id==='altri'?'progetti':e.target.id))})}})},{rootMargin:'-45% 0px -50% 0px'});
document.querySelectorAll('main section[id]').forEach(function(s){so.observe(s)});

/* ---- scaffale dei progetti ---- */
var P={
 'casa-vico':{t:'Casa Vico',y:'2027',img:'img/p/cv-22.jpg',tag:'Progetto ITS · lavoro individuale',d:'Digital marketing per un B&B nel centro di Napoli: dalla Storia Instagram alla verifica della disponibilità. Logo e sito rifatti con l\'aiuto dell\'IA.',page:'#casa-vico'},
 'origini':{t:'Origini',y:'2026',img:'img/p/orig-01.jpg',tag:'Progetto ITS · lavoro di coppia',d:'Pasta premium di un pastificio: posizionamento, reel da 25 secondi, cofanetti e piano da 30.000 € in tre mesi.',page:'#origini'},
 'aegis':{t:'AEGIS',y:'2026',img:'img/p/aegis-19.jpg',tag:'Progetto ITS · gruppo di 6',d:'Gioielli smart per la sicurezza personale: identità del marchio, packaging, prototipo dell\'app e campagna.',page:'#aegis'},
 'kpart':{t:'K-PART',y:'2026',img:null,tag:'Hackathon IMPACT · gruppo di 8',d:'Magazzino automatico con IA per le squadre di manutenzione: concept, demo interattiva con dati simulati e pitch.',page:'#kpart'},
 'viva':{t:'VIVA Frame',y:'2026',img:'img/viva-stanza-foto.webp',tag:'Project work ITS · idea condivisa da due persone',d:'Assistente virtuale con due personaggi 3D in una stanza virtuale: prototipo web funzionante e piano di marketing.',link:'https://vivaframe.dariom4tt.workers.dev/',lt:'Prova VIVA Frame',page:'#viva'},
 'vesu':{t:'Vesù Hostel',y:'2027',img:'img/p/vesu-01.jpg',tag:'Project work ITS · gruppo di 3',d:'Piano social e marketing per un ostello di 72 posti a Napoli: canali, calendario editoriale, KPI e budget.',page:'#vesu'},
 'puok':{t:'PUOK oltre Napoli',y:'2026',img:'img/p/puok-01.jpg',tag:'Project work ITS · internazionalizzazione',d:'Il primo mercato estero di un marchio di panini: scelta del paese, menu, test di sei settimane e budget a fasi. Scenari simulati.',page:'#puok'},
 'eco':{t:'EcoPack Italia',y:'2026',img:'img/p/eco-01.jpg',tag:'Project work ITS · export',d:'Packaging sostenibile verso Germania e Francia: analisi dei mercati, ufficio export e budget da 125.000 € l\'anno.',page:'#eco'},
 'blue':{t:'BlueShip Yard',y:'2026',img:'img/p/blue-01.jpg',tag:'Business simulation · piano marketing',d:'Servizio premium per un cantiere navale: SWOT, Porter, posizionamento, budget da 500.000 € e KPI.',page:'#blue'}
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
btns.forEach(function(b,i){
  b.addEventListener('click',function(){select(b.dataset.id)});
  b.addEventListener('mouseenter',function(){if(matchMedia('(hover:hover)').matches)select(b.dataset.id)});
  b.addEventListener('keydown',function(e){
    var d=e.key==='ArrowDown'||e.key==='ArrowRight'?1:e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:0;
    if(d){e.preventDefault();select(order[(i+d+order.length)%order.length],true)}
  });
});
select('casa-vico');

/* ---- video: TV CRT + VHS ---- */
/* Quando un file video sarà disponibile, indicarlo in "src" (e, se si vuole, "url" per il link esterno). */
var V=[
 {title:'Backstage «Forma e Colore»',poster:'img/p/old-14.jpg',src:null,alt:'Fotogramma del backstage del servizio «Forma e Colore»'},
 {title:'',poster:null,src:null}
];
var cur=0,scr=document.getElementById('scr'),lb=document.getElementById('lb'),nov=document.getElementById('nov'),osd=document.getElementById('osd'),vid=null,inView=false;
function load(i){
  cur=i;var v=V[i];
  document.querySelectorAll('.vhs').forEach(function(b){b.setAttribute('aria-pressed',+b.dataset.v===i)});
  lb.innerHTML=v.poster?'<img id="poster" src="'+v.poster+'" alt="'+esc(v.alt||'')+'" width="1100" height="619">':'';
  vid=null;nov.hidden=!!v.src;osd.textContent=v.src?'▶ PLAY':'■ NESSUN SEGNALE';
  nov.textContent=v.poster?'VIDEO IN ARRIVO':'NESSUN SEGNALE';
  if(v.src&&inView)preview();
}
function preview(){
  var v=V[cur];if(!v.src||vid)return;
  vid=document.createElement('video');vid.muted=true;vid.loop=true;vid.playsInline=true;vid.setAttribute('aria-hidden','true');vid.poster=v.poster||'';vid.src=v.src;
  lb.appendChild(vid);if(!reduce)vid.play().catch(function(){});
}
document.querySelectorAll('.vhs').forEach(function(b){b.addEventListener('click',function(){load(+b.dataset.v)})});
new IntersectionObserver(function(es){inView=es[0].isIntersecting;if(vid){inView&&!reduce?vid.play().catch(function(){}):vid.pause()}else if(inView)preview()},{threshold:.4}).observe(scr);
var dlg=document.getElementById('dlg'),dlgbody=document.getElementById('dlgbody');
function play(){
  var v=V[cur];
  if(!v.src){dlgbody.innerHTML='<p class="mono acc">Video in arrivo</p><p style="margin-top:8px">Questo video non è ancora stato caricato nel sito.</p>'}
  else{dlgbody.innerHTML='<video controls autoplay playsinline src="'+v.src+'" poster="'+(v.poster||'')+'"></video>'}
  dlg.showModal();
}
dlg.addEventListener('close',function(){dlgbody.innerHTML=''});
document.getElementById('dlgclose').onclick=function(){dlg.close()};
document.getElementById('playbtn').onclick=play;
document.getElementById('pausebtn').onclick=function(){if(vid)vid.pause()};
scr.addEventListener('click',play);
scr.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();play()}});
load(0);
})();
