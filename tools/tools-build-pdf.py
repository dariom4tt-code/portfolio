import html,json,os
PRIV=json.load(open('private.json')) if os.path.exists('private.json') else {'email':'email da inserire','phone':'telefono da inserire'}
F='../assets/frames/web/'
def chk(url,label): return f'<a class="btn" href="{url}">{label}</a>'
def todo(t): return f'<span class="todo">{t}</span>'
def shot(n,cap,cls=''): return f'<figure class="{cls}"><div class="shot"><img src="{F}{n}.jpg" alt="{html.escape(cap)}"></div><figcaption>{cap}</figcaption></figure>'
def block(h,b): return f'<div class="cell"><h3>{h}</h3><p>{b}</p></div>'

COV={'Casa Vico':('cv-11','50%','2027'),'Origini':('orig-01','88%','2026'),'AEGIS':('aegis-logo','50%','2026'),'K-PART':('kpart-01','22%','2026'),'VIVA Frame':('viva-03','50%','2026'),'Vesù Hostel':('vesu-01','45%','2027'),'PUOK oltre Napoli':('puok-01','28%','2026'),'EcoPack Italia':('eco-01','10%','2026'),'BlueShip Yard':('blue-01','28%','2026')}
def dvd(title,num,w=520,tilt=-3):
    f,pos,yr=COV[title]
    return f'''<div class="dvd" style="--w:{w}px;transform:rotate({tilt}deg)"><div class="spine"><span>{title.upper()}</span><i>{num}</i></div><div class="art"><img src="{F}{f}.jpg" alt=""><div class="ht"></div><div class="ct"><small>{yr}</small><b>{title.upper()}</b></div></div><div class="gloss"></div></div>'''
CANVA={'Casa Vico':'https://www.canva.com/d/eYfro0nElHgMI6Z','Origini':'https://www.canva.com/d/9K5fpdeZepNs7xv','AEGIS':'https://www.canva.com/d/3nxxiA3jHdUXFgo','K-PART':'https://www.canva.com/d/srnObalFgbMIgNl','VIVA Frame':'https://www.canva.com/d/YTM87ApVPXn3fq2','Vesù Hostel':'https://www.canva.com/d/zho4C-_Ii5Du6ha','PUOK oltre Napoli':'https://www.canva.com/d/1tsD6oi7b2L9QgF','EcoPack Italia':'https://www.canva.com/d/4WXszd5JjU90zwA','BlueShip Yard':'https://www.canva.com/d/F15l64iWnQfzp7U','Vesuvio Gusto':'https://www.canva.com/d/wenhWUJD3wOtg0p','CRM collaborativo':'https://www.canva.com/d/E_x3uxoGyXPjBDY'}
SITE='https://portfolio.dariom4tt.workers.dev/'
def pres(t,label='Vedi la presentazione su Canva'): return f'<a class="btn" href="{CANVA[t]}">{label}</a>'
ORDER=['VIVA Frame','PUOK oltre Napoli','AEGIS','K-PART','Casa Vico','Origini','Vesù Hostel']
CASES={}
def case(num,tag,title,sub,blocks,shots,links,note=''):
    num='%02d'%(ORDER.index(title)+1) if title in ORDER else num
    blocks=[x for x in blocks if x[0]!='Mio contributo']
    n=len(title); fs=min(330,int(3300/max(n,1)))
    return f'''<section class="pg case"><div class="bigname" style="font-size:{fs}px">{title}</div>
<div class="dv">{dvd(title,num)}</div>
<div class="mid"><div class="tag"><b>{num}</b> / {tag}</div><h2>{title}</h2><div class="sub">{sub}</div>
<div class="blocks">{''.join(block(*x) for x in blocks)}</div>
<div class="links">{links}{pres(title)}</div><div class="note">{note}</div></div>
<div class="right">{''.join(shot(*x) for x in shots[:3])}</div></section>'''



def _pres_index():
    rows=[('VIVA Frame','Prototipo web e piano marketing'),('PUOK oltre Napoli','Internazionalizzazione'),('AEGIS','Identità e prodotto · gruppo di 6'),('K-PART','Hackathon IMPACT · gruppo di 8'),('Casa Vico','Digital marketing · lavoro individuale'),('Origini','Grafica e marketing · coppia'),('Vesù Hostel','Piano social · gruppo di 3'),('EcoPack Italia','Export Germania e Francia'),('BlueShip Yard','Business simulation'),('Vesuvio Gusto','Strategia PLACE · compatto'),('CRM collaborativo','Presentazione · compatto')]
    items=''.join(f'<div class="prow"><span class="tag"><b>{i+1:02d}</b></span><b class="pn">{t}</b><span class="pd">{d}</span><a class="btn" href="{CANVA[t]}">Apri su Canva</a></div>' for i,(t,d) in enumerate(rows))
    return f'<section class="pg"><div class="tag"><b>·</b> / Presentazioni</div><h2>Tutte le presentazioni</h2><div class="sub">Un clic per vedere ogni presentazione completa · anche dal sito</div><div class="plist">{items}</div><div class="foot tag"><span>Sito: {SITE}</span><span>I link si aprono in Canva</span></div></section>'

def _shelf():
    order=ORDER
    items=''.join(f'<div class="slot">{dvd(t,"%02d"%(i+1),220,-2 if i%2 else 2)}<div class="tag"><b>{i+1:02d}</b> {t}</div></div>' for i,t in enumerate(order))
    return f'<section class="pg shelf"><div class="tag"><b>·</b> / Scaffale</div><h2>Sette progetti</h2><div class="sub">Le copertine sono qui. Il resto è sul sito.</div><div class="row">{items}</div><div class="foot tag"><span>Selezione di lavori</span><span>Ogni progetto continua sul sito</span></div></section>'

pages=[]
pages.append(f'<section class="pg cover"><img src="../cover/cover-verde.png" alt="Copertina"><a class="coverlink" href="{SITE}" aria-label="Vai al sito"></a><a class="coverqr" href="{SITE}"><img src="../assets/qr-portfolio.png" alt="QR code del portfolio"></a></section>')

pages.append(_shelf())
pages.append(_pres_index())
pages.append(f'''<section class="pg"><div class="tag"><b>·</b> / Profilo e CV</div><h2>Cosa so fare</h2><div class="sub">Marketing digitale e comunicazione visiva · agenzie e PMI</div>
<div class="stats"><div><b>5</b><span>anni su Amazon<br>2019 – 2024</span></div><div><b>11</b><span>presentazioni online<br>ITS e simulazioni</span></div><div><b>2018</b><span>grafica e video<br>per clienti reali</span></div></div>
<div class="cols">
<div class="cell"><h3>Esperienza professionale</h3><p><b>2022–2024 · BS S.r.l.</b><br>Marketplace &amp; Brand Account Amazon, ricambi auto.<br><b>2019–2022 · Global Dream S.r.l.s.</b><br>E-commerce Management su logistica Amazon.<br><b>2018–oggi · Freelance</b><br>Grafica, identità visive, contenuti social e video.</p></div>
<div class="cell"><h3>Competenze</h3><ul><li>Amazon Marketplace, schede prodotto, keyword</li><li>Ricerca di mercato e analisi competitor</li><li>Brand identity, social media design</li><li>Photoshop · Illustrator · InDesign · Premiere Pro</li><li>Inglese e spagnolo: buono</li></ul></div>
<div class="cell"><h3>Formazione</h3><p><b>2026 · ITS NewTechSI Academy</b> · Tecnico Superiore per il marketing, la comunicazione e l'internazionalizzazione delle imprese<br><b>2025</b> · Qualifica Professionale di Grafico Pubblicitario, ILAS Academy<br><b>2024–25</b> · EIPASS 7 Moduli, Certipass<br><b>2005</b> · Diploma di Ragioneria, 93/100</p></div></div>
<div class="foot tag"><span>Dario Matteucci</span><span>Il CV completo è un file A4 separato</span></div></section>''')

pages.append(f'''<section class="pg"><div class="tag"><b>·</b> / Esperienza professionale</div><h2>Amazon · due aziende, cinque anni</h2><div class="sub">Dal reparto vendite al marchio aziendale</div>
<div class="tl"><div class="bar b1"><b>2019 – 2022 · Global Dream S.r.l.s.</b><br>E-commerce Management</div><div class="bar b2"><b>2022 – 2024 · BS S.r.l.</b><br>Marketplace &amp; Brand Account</div></div>
<div class="cols">
<div class="cell"><h3>Global Dream · cosa facevo</h3><ul><li>Coordinamento del nuovo reparto vendite tramite logistica Amazon</li><li>Organizzazione dei flussi operativi</li><li>Sviluppo del canale e-commerce</li></ul></div>
<div class="cell"><h3>BS · cosa facevo</h3><ul><li>Gestione dell'account Amazon del marchio aziendale (ricambi auto)</li><li>Ricerca di mercato e analisi competitor</li><li>Schede prodotto, keyword, contenuti fotografici e grafiche</li><li>Sponsorizzazioni quando c'era budget</li></ul></div>
<div class="cell"><h3>Prove disponibili</h3><p>Le schede originali non sono recuperabili e le stime interne non sono pubblicabili: qui mostro responsabilità, non cifre.</p></div></div>
<div class="foot tag"><span>Esperienza professionale</span><span>Responsabilità, non cifre</span></div></section>''')

pages.append(f'''<section class="pg"><div class="tag"><b>·</b> / Grafica e video</div><h2>Lavori freelance</h2><div class="sub">Identità visive, social e video · dal 2018</div>
<div class="g5">{shot('old-07','Gelavì · brand identity gelateria')}{shot('old-10','ClimbCity · logo e brand, palestra di arrampicata (Nola)')}{shot('old-12','ClimbCity · social pre-apertura, countdown')}{shot('old-14','Carlyno · brand identity DJ')}{shot('old-06','Backstage shooting "Forma &amp; Colore" · video per un salone')}<div class="lk">{chk('https://www.youtube.com/watch?v=ZmxdjST2TAc','▶ Video backstage')}<br>{chk('https://www.canva.com/d/dYMZpIDChh3leGh','Portfolio grafico completo')}</div></div>

<div class="foot tag"><span>Identità visive, social e video</span><span>Lavori per clienti reali</span></div></section>''')

CASES[len(CASES)]=(case('04','Progetto ITS · lavoro individuale · digital marketing','Casa Vico','Dalla Storia Instagram alla camera La Corte',
 [('Contesto','B&amp;B di quattro camere nel centro storico di Napoli. Il titolare: «Siamo sempre pieni, ma metà dei guadagni va in commissioni».'),
  ('Problema','Il sito rimanda a Booking e Instagram invita a scrivere in DM: l\'ospite non scopre quale camera è libera né quanto costa.'),
  ('Mio contributo','Progetto svolto da solo: strategia, piano editoriale, contenuti, rifacimento del logo e del sito, con l\'aiuto dell\'IA (dichiarato). '+todo('confermare l\'elenco')),
  ('Lavoro realizzato','Posizionamento e tono di voce, profilo Instagram, piano editoriale 15–21 gennaio 2027 (Reel, carosello, Storia con link tracciato), landing del weekend, prototipo del nuovo sito in cinque lingue; logo e sito rifatti con l\'aiuto dell\'IA.'),
  ('Obiettivo dichiarato · proposta','Entro 45 giorni 4 persone su 5 trovano camera, totale e cancellazione da telefono; entro 6 mesi +15 punti di notti prenotate direttamente. Caso didattico: nessun risultato osservato.')],
 [('cv-22','La Storia: offerta weekend a La Corte con «Verifica disponibilità»'),('cv-23','La landing della campagna'),('cv-21','Il carosello «Un sabato a Napoli»')],
 chk('https://casa-vico-napoli.thoughtfultangerine16.chatgpt.site','Prototipo del sito')+chk('https://casa-vico-napoli.thoughtfultangerine16.chatgpt.site/weekend-gennaio.html','Landing del weekend'),
 'Prototipo privato: tariffe illustrative, prenotazione simulata. Logo e sito rifatti con strumenti di IA. Una fotografia proviene da Unsplash.'))

CASES[len(CASES)]=(case('05','Progetto ITS · coppia · grafica e marketing','Origini','Pasta premium: la tradizione, nelle tue mani',
 [('Contesto','Pastificio Italia 1958 lancia Origini, pasta 100% italiana, trafilata al bronzo e lentamente essiccata. Piano di comunicazione da 30.000 € in tre mesi.'),
  ('Problema','Far percepire il valore premium (2,80 € per 500 g) rispetto a concorrenti come Rummo e La Molisana.'),
  ('Mio contributo','Lavoro di coppia (Dario Matteucci e un collega). '+todo('quali parti: grafica, packaging, reel, budget?')),
  ('Lavoro realizzato','Target e profili ipotetici, posizionamento, reel da 25 secondi, linea di cofanetti, shopper, piano su tre canali, budget e KPI.'),
  ('Obiettivo dichiarato · proposta','900 pacchi in 8 settimane in sei negozi, +15 punti di percezione premium. Obiettivi stimati, non risultati.')],
 [('orig-01','Copertina e pack di concept'),('orig-05','Reel da 25 secondi: storyboard'),('orig-07','Cofanetto «Pasta e patate» (rendering di concept)')],
 '','Visual e rendering di concept; prezzi e materiali da validare, come dichiarato nel progetto.'))

CASES[len(CASES)]=(case('06','Progetto ITS · caso principale · gruppo di 6','AEGIS','Gioielli smart per la sicurezza personale',
 [('Contesto','Project work ITS: bracciale Pulse, anello Sentinel, collana Halo e un\'app per controllarli.'),
  ('Problema','La paura limita scelte e occasioni quotidiane: strade evitate, uscite annullate.'),
  ('Mio contributo','Logo e identità del marchio (farfalla, scudo, lancia di Atena). '+todo('altre parti da dettagliare')),
  ('Lavoro realizzato','Logo, packaging premium, prototipo web dell\'app e campagna interattiva con QR su cartelloni (proposta).'),
  ('Obiettivo dichiarato · proposta','Lancio app con campagna nel Q3–Q4 2026, poi monitoraggio e investimento nel 2027–2028. Nessun risultato osservato.')],
 [('aegis-19','Logo AEGIS e significato dei simboli'),('aegis-17','La campagna di marketing'),('aegis-11','Packaging')],
 chk('https://bucolic-faloodeh-dfc488.netlify.app','Prototipo app')+chk('https://deluxe-mermaid-d4a97f.netlify.app','Campagna interattiva')))

CASES[len(CASES)]=(case('07','Hackathon IMPACT per Würth · gruppo di 8','K-PART','Il pezzo che manca · magazzino automatico con IA',
 [('Contesto','Sfida Würth: ricambi e utensili per le squadre di manutenzione delle aziende automobilistiche.'),
  ('Problema','La linea resta ferma mentre la squadra cerca ricambi e utensili.'),
  ('Mio contributo','Project manager del team. '+todo('cosa hai coordinato di preciso')),
  ('Lavoro realizzato','Concept: avviso anticipato dell\'IA, un solo vassoio di ritiro, demo interattiva con dati simulati e pitch di 7 pagine.'),
  ('Obiettivo dichiarato · proposta','Test sul nastro N-04: falsi allarmi, tempo di ritiro, percentuale di kit completi. Nessun risultato osservato.')],
 [('kpart-01','Pitch K-PART'),('kpart-05','Dai sensori al ritiro')],
 chk('https://k-part-impact-demo.thoughtfultangerine16.chatgpt.site','Demo interattiva'),''))

CASES[len(CASES)]=(case('08','Project work ITS · idea condivisa da due persone','VIVA Frame','Assistente 3D in una stanza virtuale',
 [('Contesto','Piano di marketing per una startup di servizi digitali: Vera e Ivo, due assistenti 3D da usare nel browser.'),
  ('Problema','Ipotesi da validare: personaggio, stanza 3D e conversazione migliorano il coinvolgimento rispetto a una chat di solo testo.'),
  ('Mio contributo','Sviluppo del sito e implementazione dell\'assistente virtuale. '+todo('contributo al piano di marketing?')),
  ('Lavoro realizzato','Prototipo web funzionante con scelta del personaggio, chat, voce e gesti; piano di marketing con 7P e budget ipotetico.'),
  ('Obiettivo dichiarato · proposta','5.000 visite, 1.000 demo avviate e 100 abbonati Plus in 12 mesi. Ipotesi, non risultati.')],
 [('viva-03','Prototipo web: schermata reale della homepage'),('viva-02','Copertina del piano (visual generato)'),('viva-09','Concept dei device (visual generato, non in vendita)')],
 chk('https://vivaframe.dariom4tt.workers.dev','Prova la demo')))

CASES[len(CASES)]=(case('09','Project work ITS · piano pre-lancio · gruppo di 3','Vesù Hostel','Piano social e marketing per un ostello a Napoli',
 [('Contesto','Ostello da 72 posti letto vicino alla Stazione Centrale, apertura prevista il 1° aprile 2027 (scenario didattico).'),
  ('Problema','Riempire un nuovo ostello in un mercato con circa 20 ostelli ben recensiti.'),
  ('Mio contributo',todo('da confermare: quali parti hai scritto')),
  ('Lavoro realizzato','Piano social su quattro canali, calendario editoriale, rubriche fisse, KPI e budget marketing.'),
  ('Obiettivo dichiarato · proposta','1.500 iscritti alla newsletter prima dell\'apertura; 30% di prenotazioni dirette entro marzo 2028. Nessun risultato osservato.')],
 [('vesu-13','Piano social: canali e budget'),('vesu-14','Calendario editoriale'),('vesu-01','Copertina del piano')],
 ''))

CASES[len(CASES)]=(case('10','Progetto ITS · internazionalizzazione · a mio nome','PUOK oltre Napoli','Il primo mercato estero di un marchio di panini',
 [('Contesto','Project work ITS (docente Gelsomina Prositto): portare il marchio PUOK fuori da Napoli.'),
  ('Problema','All\'estero il marchio deve conquistare fiducia al primo morso: quale mercato e quale prodotto?'),
  ('Mio contributo','Intero progetto firmato da me: selezione dei mercati, adattamento del menu, lancio, budget e criteri di decisione. '+todo('confermare')),
  ('Lavoro realizzato','Confronto Spagna, Francia, Germania con punteggio pesato (Spagna 86/100), test con roulotte per sei settimane, menu 4+4, carosello di lancio, budget a fasi.'),
  ('Obiettivo dichiarato · proposta','Test da 33.000 €; apertura solo con 1.500 acquisti e 20% di ritorni. Scenari e immagini simulati con IA: nessun accordo reale con PUOK.')],
 [('puok-01','Copertina'),('puok-05','PUOK on the road: sei settimane di test'),('puok-08','Il lancio a Madrid: concept grafico')],
 '','Dati, calendario e budget sono ipotesi didattiche.'))

CASES[len(CASES)]=(case('11','Project work ITS · export · piano in 125.000 €','EcoPack Italia','Packaging sostenibile verso Germania e Francia',
 [('Contesto','PMI di 35 dipendenti e 7 M€ di fatturato, export al 10%; obiettivo 35% in tre anni.'),
  ('Problema','Scegliere i mercati e organizzare un ufficio export con risorse limitate.'),
  ('Mio contributo',todo('da confermare: parti scritte e progettate')),
  ('Lavoro realizzato','Analisi di mercato e rischio paese (fonte SACE), SWOT, ufficio export da 6 persone, canali, strategia commerciale, logistica e budget.'),
  ('Obiettivo dichiarato · proposta','35% di export in tre anni con 125.000 € l\'anno. Azienda e dati didattici.')],
 [('eco-01','Copertina'),('eco-04','Analisi dei mercati'),('eco-16','Budget annuale da 125.000 €')],
 '',''))

CASES[len(CASES)]=(case('12','Business simulation · piano marketing','BlueShip Yard','Crescere senza svendersi · cantieri navali',
 [('Contesto','Simulazione didattica: servizio premium per un cantiere navale, 500.000 € di budget, 8% di quota, 35% di margine.'),
  ('Problema','+20% di fatturato in 12 mesi senza perdere marginalità.'),
  ('Mio contributo',todo('da confermare')),
  ('Lavoro realizzato','SWOT, 5 forze di Porter, mappa di posizionamento, value proposition, budget, roadmap, KPI e ROI.'),
  ('Obiettivo dichiarato · proposta','Posizionamento premium; break-even di marketing a 1,43 M€ di fatturato aggiuntivo. Numeri illustrativi.')],
 [('blue-01','Copertina'),('blue-06','Matrice percettiva'),('blue-10','Budget da 500.000 €')],
 '','Versione aggiornata del progetto.'))

for _t in ORDER:
    pages.append([v for v in CASES.values() if f'<h2>{_t}</h2>' in v][0])

pages.append(f'''<section class="pg video"><div class="bigname" style="font-size:330px">VIDEO</div><div class="tag"><b>·</b> / Video</div><h2>Video e backstage</h2><div class="sub">La TV è il lettore · una VHS per ogni video</div>
<div class="tvwrap"><div class="tv"><i class="ant a1"></i><i class="ant a2"></i><div class="scr"><div class="lb"><img src="{F}old-14.jpg" alt=""></div><span class="osd">▶ PLAY</span></div><div class="kn"><i></i><i></i></div></div>
<div class="vhs"><div class="lab"><small>VHS 01</small><b>BACKSTAGE<br>FORMA &amp; COLORE</b><span>Shooting · lavoro freelance</span></div></div>
<div class="vhs empty"><div class="lab"><small>VHS 02</small><b>—</b><span>da aggiungere</span></div></div></div>
<div class="links" style="margin-top:20px">{chk('https://www.youtube.com/watch?v=ZmxdjST2TAc','▶ Guarda il backstage')}</div>
<div class="foot tag"><span>Schermo 4:3 con letterbox 16:9 · tolto il sonoro</span><span>Solo i video già pubblicati o verificabili</span></div></section>''')

pages.append(f'''<section class="pg"><div class="tag"><b>·</b> / Altri project work ITS</div><h2>Altri lavori</h2><div class="sub">Selezione compatta · lavori di gruppo con dati simulati</div>
<div class="cols two">
<div class="cell"><h3>EcoPack Italia · export</h3><p>Packaging sostenibile verso Germania e Francia: analisi dei mercati, ufficio export da 6 persone e budget di 125.000 € l'anno. Dati didattici.</p><p>{pres("EcoPack Italia","Vedi su Canva")}</p></div>
<div class="cell"><h3>BlueShip Yard · business simulation</h3><p>Servizio premium per un cantiere navale: SWOT, Porter, posizionamento e budget di 500.000 €. Numeri illustrativi.</p><p>{pres("BlueShip Yard","Vedi su Canva")}</p></div>
<div class="cell"><h3>Vesuvio Gusto · strategia PLACE</h3><p>Scelta dei canali di vendita per un prodotto gastronomico: confronto economico e pilot di 90 giorni con soglie proposte.</p><p>{pres("Vesuvio Gusto","Vedi su Canva")}</p></div>
<div class="cell"><h3>CRM collaborativo</h3><p>Come marketing, vendite e assistenza condividono i dati del cliente: caso pratico e KPI.</p><p>{pres("CRM collaborativo","Vedi su Canva")}</p></div></div>
<div class="foot tag"><span>Selezione compatta</span><span>Dati simulati, non risultati</span></div></section>''')

pages.append(f'''<section class="pg"><div class="tag"><b>·</b> / Contatti</div><h2>Parliamone</h2><div class="sub">Marketing digitale e comunicazione visiva</div>
<a class="contact-big" style="font-size:104px" href="{SITE}"><small>Portfolio online</small>portfolio.dariom4tt.workers.dev ↗</a>
<a class="contact-big" style="font-size:96px;margin-top:34px" href="mailto:{PRIV['email']}"><small>Email</small>{PRIV['email']}</a>
<div class="cols" style="margin-top:50px"><div class="cell"><h3>Telefono</h3><p>{PRIV['phone']}</p></div><div class="cell"><h3>Città</h3><p>Napoli</p></div><div class="cell"><h3>Candidato</h3><p>Marketing digitale e comunicazione visiva · agenzie e PMI</p></div></div>
<a class="contactqr" href="{SITE}"><img src="../assets/qr-portfolio.png" alt="QR code del portfolio"><span>Scansiona per il sito</span></a>
<div class="foot tag"><span>Dario Matteucci</span><span>Portfolio 2026</span></div></section>''')

css=open('pdf/portfolio.css').read()

TEA={'VIVA Frame':('E se l\'assistente di un sito vivesse in una stanza 3D?','Prototipo web con due personaggi 3D e un piano marketing','viva'),
'PUOK oltre Napoli':('Un panino napoletano può conquistare la Spagna?','Il primo mercato estero di un marchio di panini','puok'),
'AEGIS':('E se un gioiello ti facesse sentire al sicuro?','Gioielli smart per la sicurezza personale: logo, packaging, app e campagna','aegis'),
'K-PART':('Il pezzo che manca può fermare una linea intera.','Hackathon IMPACT: un magazzino automatico con IA per la manutenzione','kpart'),
'Casa Vico':('Sempre pieni, ma metà dei guadagni va in commissioni.','Dalla Storia Instagram alla camera La Corte: un B&B nel centro di Napoli','casa-vico'),
'Origini':('2,80 € per 500 g di pasta: come si racconta il valore?','Pasta premium: identità, reel e cofanetti','origini'),
'Vesù Hostel':('Riempire un ostello nuovo tra 20 concorrenti.','Piano social e marketing per un ostello vicino alla Stazione Centrale','vesu')}
def teaser(t,i):
    h,sub,a=TEA[t]
    red=''.join(f'<div class="rd"><span>{l}</span><i style="width:{w}px"></i></div>' for l,w in (('Il problema',520),('Il lavoro',430),("L'obiettivo",360)))
    return f'''<section class="pg teaser"><div class="tag"><b>{i:02d}</b> / Dal portfolio</div><div class="tdvd">{dvd(t,f"{i:02d}",560,-3)}</div><div class="tcopy"><h2>{h}</h2><div class="reds">{red}</div><a class="hookgo tgo" href="{SITE}">▶ Il resto sul sito</a></div></section>'''
YT='https://www.youtube.com/watch?v=ZmxdjST2TAc'
def redl(rows):
    return ''.join(f'<div class="nrd"><span>{l}</span><i style="width:{w}px"></i></div>' for l,w in rows)
def nb(tag,title,client,line,left_extra,right):
    return f'''<section class="pg nbpg"><div class="tag"><b>·</b> / {tag}</div>
<div class="nb"><div class="spiral">{'<u></u>'*15}</div>
<div class="npage l"><small>{client}</small><h2>{title}</h2><p>{line}</p>{left_extra}<a class="nbtn" href="{SITE}">Sfoglia il quaderno sul sito →</a></div>
<div class="npage r">{right}</div></div></section>'''
CC=nb('Quaderno · grafica e social','ClimbCity','Cliente · palestra di arrampicata a Nola','Brand e comunicazione social per la prima palestra di arrampicata indoor della città. «La tua sfida è già in città.»',
 '<div class="nrds">'+redl((('Il logo',360),('I colori',300),('Pre-lancio',420),('Post-lancio',340)))+'</div>',
 f'<div class="tape t1"></div><img class="ph p0" src="{F}cc-logo.jpg"><img class="ph p1" src="{F}cc-pre-20.jpg"><img class="ph p2" src="{F}cc-pre-5.jpg"><img class="ph p3" src="{F}cc-post-2.jpg"><div class="tape t2"></div>')
GE=nb('Quaderno · grafica e identità','Gelavì','Cliente · gelateria','Un\'identità visiva che racconta l\'anima artigianale della gelateria: eleganza e genuinità.',
 '<div class="nrds">'+redl((('Il logo',340),('Il concept',420),('I colori',300)))+'</div>',
 f'<div class="tape t1"></div><img class="ph pg1" src="{F}gelavi-logo.jpg"><div class="tape t2"></div>')
VHS=f'''<section class="pg vhspg"><div class="tag"><b>·</b> / VHS · video</div>
<div class="cassette"><div class="clabel"><img src="{F}vhs-backstage.jpg" alt=""><a class="play" href="{YT}">▶</a></div><div class="creels"><i></i><i></i></div><div class="cfoot"></div></div>
<div class="vcopy"><h2>Backstage <em>«Forma &amp; Colore»</em></h2><p>Cliente · salone di parrucchieri</p><p class="vs">Il dietro le quinte dello shooting annuale di un salone: il lavoro del team, la creatività, la cura dei dettagli.</p>
<a class="hookgo tgo" href="{YT}">▶ Guarda il video</a><a class="vlink" href="{SITE}">Altri video sul sito →</a></div></section>'''
CHI=f'''<section class="pg chi"><div class="tag"><b>·</b> / Chi sono</div><img class="dmlogo" src="../assets/logo-dm.png" alt="">
<blockquote>«La creatività è il modo più intelligente per risolvere un problema.»</blockquote>
<div class="chic"><p>Mi occupo di <b>marketing digitale</b> e <b>comunicazione visiva</b>. Ho gestito su Amazon l'account di un marchio di ricambi auto, dalla ricerca di mercato alle schede prodotto.</p>
<p>Come freelance realizzo identità visive, grafiche e video. All'ITS NewTechSi approfondisco marketing e internazionalizzazione delle imprese.</p>
<p class="acc">Trasformo le idee in immagini, le storie in contenuti e i brand in identità riconoscibili.</p></div></section>'''
def chip(a,b): return f'<span class="chip"><i>{a}</i>{b}</span>'
TOOLS=f'''<section class="pg tools"><div class="tag"><b>·</b> / Strumenti</div><h2>I miei complici digitali</h2><div class="sub">Quello che uso ogni giorno per grafica, video, social e marketplace</div>
<div class="tgrid"><div class="tcol"><h3>Design e grafica</h3>{chip('Ai','Illustrator')}{chip('Ps','Photoshop')}{chip('Id','InDesign')}{chip('Fg','Figma')}{chip('Ca','Canva')}</div>
<div class="tcol"><h3>Video editing</h3>{chip('Pr','Premiere Pro')}{chip('Ae','After Effects')}{chip('Cc','CapCut')}</div>
<div class="tcol"><h3>Social e marketing</h3>{chip('Mb','Meta Business Suite')}{chip('Ig','Instagram')}{chip('Fb','Facebook')}{chip('Tk','TikTok')}{chip('In','LinkedIn')}{chip('Yt','YouTube')}</div>
<div class="tcol"><h3>E-commerce</h3>{chip('Am','Amazon Seller Central')}{chip('Xl','Excel')}</div></div>
<a class="hookgo tgo" style="position:absolute!important;left:100px;bottom:110px" href="{SITE}">▶ Vedi cosa ho fatto con questi strumenti</a></section>'''
SUP=f'''<section class="pg sup"><div class="tag"><b>·</b> / Il portfolio</div><h2>Tre supporti. <em>Tre modi di raccontare.</em></h2>
<div class="srow"><div class="sitem"><div class="mini nbk"><u></u><u></u><u></u><u></u><b>QUADERNO</b></div><h3>Quaderno</h3><p>Grafica, loghi e social per clienti reali</p></div>
<div class="sitem"><div class="mini vh"><div class="vl"></div><i></i><i></i></div><h3>VHS</h3><p>Il video, dal set al montaggio</p></div>
<div class="sitem"><div class="mini dsc">{dvd("AEGIS","",190,-3)}</div><h3>DVD</h3><p>Sette progetti di marketing, uno per disco</p></div></div></section>'''
_c,_sh,_ct=pages[0],pages[1],pages[-1]
pages=[_c,CHI,SUP,CC,GE,VHS,_sh]+[teaser(t,i+1) for i,t in enumerate(ORDER)]+[TOOLS,_ct]
pages.insert(1,f'''<section class="pg hook"><div class="tag"><b>·</b> / Trailer</div>
<div class="beats"><p>5 anni su <em>Amazon</em>.</p><p>Grafica e video <em>dal 2018</em>.</p><p>7 progetti, <em>un DVD ciascuno</em>.</p></div>
<a class="hookgo" href="{SITE}">▶ Guarda il portfolio online <span>portfolio.dariom4tt.workers.dev</span></a></section>''')
_n=len(pages)
for _i in range(1,_n):
    pages[_i]=pages[_i].replace('<section class="pg',f'<section class="pg',1).rstrip()[:-len('</section>')]+f'<a class="rec" href="{SITE}"><i>●</i> {_i+1:02d}/{_n:02d} <b>▶ Guarda sul sito ↗</b></a></section>'
open('pdf/portfolio.html','w').write(f'<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Portfolio — Dario Matteucci</title><link rel="stylesheet" href="../system/tokens.css"><style>{css}</style></head><body>{"".join(pages)}</body></html>')
