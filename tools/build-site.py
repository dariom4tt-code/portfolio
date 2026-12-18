# Genera le pagine progetto del sito e le inserisce in public/index.html tra i marcatori CASI:INIZIO / CASI:FINE.
import html,re
E=html.escape
def p(id,n,tag,title,sub,tipo,shots,blocks,links,note):
    fig=''.join(f'<figure><div class="shot"><img src="{s}" loading="lazy" alt="{E(c)}" width="1100" height="619"></div><figcaption>{E(c)}</figcaption></figure>' for s,c in shots)
    flow=f'<div class="flow rv">{fig}</div>' if shots else ''
    cells=''.join(f'<div class="cell rv"><h3>{h}</h3><p>{E(b)}</p></div>' for h,b in blocks)
    lk=''.join((f'<a class="btn fill" href="{u}" target="_blank" rel="noopener">{E(t)}</a> ' if u else f'<a class="btn" href="#" aria-disabled="true" tabindex="-1">{E(t)}</a><span class="pending">LINK DA INSERIRE QUANDO VERIFICATO</span> ') for t,u in links)
    return f'''<section class="sec case" id="{id}">
  <div class="bg" aria-hidden="true">{E(title)}</div>
  <p class="mono rv"><span class="acc">{n:02d}</span> / {E(tag)}</p>
  <h2 class="rv">{E(title)}</h2>
  <p class="sub rv">{E(sub)}</p>
  <p class="mono type rv">{E(tipo)}</p>
  {flow}
  <div class="fivecols">{cells}</div>
  {f'<p style="margin-top:30px">{lk}</p>' if lk else ''}
  <p class="note">{E(note)}</p>
</section>
'''
B=lambda c,pr,l,o:[('Contesto',c),('Problema',pr),('Lavoro realizzato',l),('Obiettivo dichiarato · proposta',o)]
S=[]
S.append(p('casa-vico',1,'Caso studio · digital marketing','Casa Vico','Dalla Storia Instagram alla camera La Corte','Progetto ITS · lavoro individuale · logo e sito rifatti con l\'aiuto dell\'IA',
 [('img/p/cv-22.jpg','La Storia: offerta weekend con «Verifica disponibilità»'),('img/p/cv-23.jpg','La pagina della camera La Corte'),('img/p/cv-21.jpg','Il carosello «Un sabato a Napoli»')],
 B('B&B di quattro camere nel centro storico di Napoli. Il titolare: «Siamo sempre pieni, ma metà dei guadagni va in commissioni».','Il sito rimanda a Booking e Instagram invita a scrivere in DM: l\'ospite non scopre quale camera è libera né quanto costa.','Posizionamento e tono di voce, profilo Instagram, piano editoriale 15–21 gennaio 2027 (Reel, carosello, Storia con link tracciato), landing del weekend, prototipo del sito in cinque lingue; logo e sito rifatti con l\'aiuto dell\'IA.','Entro 45 giorni 4 persone su 5 trovano camera, totale e cancellazione da telefono; entro 6 mesi +15 punti di notti prenotate direttamente. Caso didattico: nessun risultato osservato.'),
 [('Prototipo del sito',None)],'Prototipo privato: tariffe illustrative, prenotazione simulata. Una foto proviene da Unsplash (credito da completare).'))
S.append(p('origini',2,'Caso studio · grafica e marketing','Origini','Pasta premium: la tradizione, nelle tue mani','Progetto ITS · lavoro di coppia',
 [('img/p/orig-01.jpg','Copertina e pack di concept'),('img/p/orig-05.jpg','Reel da 25 secondi: storyboard'),('img/p/orig-07.jpg','Cofanetto «Pasta e patate» (rendering di concept)')],
 B('Pastificio Italia 1958 lancia Origini, pasta 100% italiana, trafilata al bronzo e lentamente essiccata. Piano di comunicazione da 30.000 € in tre mesi.','Far percepire il valore premium (2,80 € per 500 g) rispetto a concorrenti come Rummo e La Molisana.','Target e profili ipotetici, posizionamento, reel da 25 secondi, linea di cofanetti, shopper, piano su tre canali, budget e KPI.','900 pacchi in 8 settimane in sei negozi, +15 punti di percezione premium. Obiettivi stimati, non risultati.'),
 [],'Visual e rendering di concept; prezzi e materiali da validare, come dichiarato nel progetto.'))
S.append(p('aegis',3,'Caso studio · identità e prodotto','AEGIS','Gioielli smart per la sicurezza personale','Progetto ITS · lavoro di gruppo (6 persone)',
 [('img/p/aegis-19.jpg','Logo AEGIS e significato dei simboli'),('img/p/aegis-17.jpg','La campagna di marketing'),('img/p/aegis-11.jpg','Packaging')],
 B('Bracciale Pulse, anello Sentinel, collana Halo e un\'app per controllarli.','La paura limita scelte e occasioni quotidiane: strade evitate, uscite annullate.','Logo e identità del marchio (farfalla, scudo, lancia di Atena), packaging premium, prototipo web dell\'app e campagna interattiva con QR su cartelloni (proposta).','Lancio app con campagna nel Q3–Q4 2026, poi monitoraggio e investimento nel 2027–2028. Nessun risultato osservato.'),
 [('Prototipo app',None),('Campagna interattiva',None)],''))
S.append(p('kpart',4,'Caso studio · hackathon','K-PART','Il pezzo che manca · magazzino automatico con IA','Hackathon IMPACT per Würth · lavoro di gruppo (8 persone)',
 [],
 B('Sfida Würth: ricambi e utensili per le squadre di manutenzione delle aziende automobilistiche.','La linea resta ferma mentre la squadra cerca ricambi e utensili.','Concept: avviso anticipato dell\'IA, un solo vassoio di ritiro, demo interattiva con dati simulati e pitch di 7 pagine.','Test sul nastro N-04: falsi allarmi, tempo di ritiro, percentuale di kit completi. Nessun risultato osservato.'),
 [('Demo interattiva',None)],'Immagini non pubblicate: le slide mostrano il marchio dell\'azienda committente.'))
S.append(p('viva',5,'Caso studio · prototipo web','VIVA Frame','Assistente 3D in una stanza virtuale','Project work ITS · idea condivisa da due persone',
 [('img/p/viva-03.jpg','Prototipo web: homepage'),('img/viva-stanza-foto.webp','La stanza fotografica con il personaggio 3D'),('img/viva-stanza-3d.webp','La stanza 3D')],
 B('Piano di marketing per una startup di servizi digitali: Vera e Ivo, due assistenti 3D da usare nel browser.','Ipotesi da validare: personaggio, stanza 3D e conversazione migliorano il coinvolgimento rispetto a una chat di solo testo.','Prototipo web funzionante con scelta del personaggio, chat, voce e gesti; piano di marketing con 7P e budget ipotetico.','5.000 visite, 1.000 demo avviate e 100 abbonati Plus in 12 mesi. Ipotesi, non risultati.'),
 [('Prova VIVA Frame','https://vivaframe.dariom4tt.workers.dev/')],'I personaggi e i visual di presentazione sono generati con IA.'))
S.append(p('vesu',6,'Caso studio · piano social','Vesù Hostel','Piano social e marketing per un ostello a Napoli','Project work ITS · lavoro di gruppo (3 persone)',
 [('img/p/vesu-13.jpg','Piano social: canali e budget'),('img/p/vesu-14.jpg','Calendario editoriale'),('img/p/vesu-01.jpg','Copertina del piano')],
 B('Ostello da 72 posti letto vicino alla Stazione Centrale, apertura prevista il 1° aprile 2027 (scenario didattico).','Riempire un nuovo ostello in un mercato con circa 20 ostelli ben recensiti.','Piano social su quattro canali, calendario editoriale, rubriche fisse, KPI e budget marketing.','1.500 iscritti alla newsletter prima dell\'apertura; 30% di prenotazioni dirette entro marzo 2028. Nessun risultato osservato.'),
 [],''))
S.append(p('puok',7,'Caso studio · internazionalizzazione','PUOK oltre Napoli','Il primo mercato estero di un marchio di panini','Project work ITS · docente Gelsomina Prositto',
 [('img/p/puok-01.jpg','Copertina'),('img/p/puok-05.jpg','PUOK on the road: sei settimane di test'),('img/p/puok-08.jpg','Il lancio a Madrid: concept grafico')],
 B('Portare il marchio PUOK fuori da Napoli.','All\'estero il marchio deve conquistare fiducia al primo morso: quale mercato e quale prodotto?','Confronto Spagna, Francia, Germania con punteggio pesato (Spagna 86/100), test con roulotte per sei settimane, menu 4+4, carosello di lancio, budget a fasi.','Test da 33.000 €; apertura solo con 1.500 acquisti e 20% di ritorni. Scenari e immagini simulati con IA: nessun accordo reale con PUOK.'),
 [],'Dati, calendario e budget sono ipotesi didattiche.'))
S.append(p('eco',8,'Caso studio · export','EcoPack Italia','Packaging sostenibile verso Germania e Francia','Project work ITS · internazionalizzazione',
 [('img/p/eco-01.jpg','Copertina'),('img/p/eco-04.jpg','Analisi dei mercati'),('img/p/eco-16.jpg','Budget annuale da 125.000 €')],
 B('PMI di 35 dipendenti e 7 M€ di fatturato, export al 10%; obiettivo 35% in tre anni.','Scegliere i mercati e organizzare un ufficio export con risorse limitate.','Analisi di mercato e rischio paese (fonte SACE), SWOT, ufficio export da 6 persone, canali, strategia commerciale, logistica e budget.','35% di export in tre anni con 125.000 € l\'anno. Azienda e dati didattici.'),
 [],''))
S.append(p('blue',9,'Caso studio · business simulation','BlueShip Yard','Crescere senza svendersi · cantieri navali','Business simulation · piano marketing',
 [('img/p/blue-01.jpg','Copertina'),('img/p/blue-06.jpg','Matrice percettiva'),('img/p/blue-10.jpg','Budget da 500.000 €')],
 B('Simulazione didattica: servizio premium per un cantiere navale, 500.000 € di budget, 8% di quota, 35% di margine.','+20% di fatturato in 12 mesi senza perdere marginalità.','SWOT, 5 forze di Porter, mappa di posizionamento, value proposition, budget, roadmap, KPI e ROI.','Posizionamento premium; break-even di marketing a 1,43 M€ di fatturato aggiuntivo. Numeri illustrativi.'),
 [],'Versione aggiornata del progetto.'))
altri='''<section class="sec" id="altri">
  <p class="mono rv"><span class="acc">10</span> / Altri lavori</p>
  <h2 class="rv">Altri lavori ITS</h2>
  <p class="sub rv">Selezione compatta · dati simulati</p>
  <div class="cols">
    <div class="cell rv"><h3>Vesuvio Gusto · strategia PLACE</h3><p>Scelta dei canali di vendita per un prodotto gastronomico: confronto economico, vincoli di capacità e pilot di 90 giorni con soglie proposte.</p></div>
    <div class="cell rv"><h3>CRM collaborativo</h3><p>Come marketing, vendite e assistenza condividono i dati del cliente: caso pratico e KPI.</p></div>
  </div>
</section>
'''
out='<!-- CASI:INIZIO -->\n'+''.join(S)+altri+'<!-- CASI:FINE -->'
s=open('public/index.html').read()
if 'CASI:INIZIO' in s: s=re.sub(r'<!-- CASI:INIZIO -->.*<!-- CASI:FINE -->',lambda m:out,s,flags=re.S)
else:
    a=s.index('<!-- CASO STUDIO: CASA VICO -->'); b=s.index('<!-- VIDEO -->')
    s=s[:a]+out+'\n\n'+s[b:]
open('public/index.html','w').write(s)
print(len(S),'progetti')
