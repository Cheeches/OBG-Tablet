"""Prueft die Oberflaeche in vier Bildschirmgroessen. Braucht: pip install playwright && playwright install chromium"""
import os
import sys
import json,time,threading
from http.server import BaseHTTPRequestHandler,HTTPServer
from playwright.sync_api import sync_playwright
HIER=os.path.dirname(os.path.abspath(__file__))
MOCK=open(os.path.join(HIER,'attrappe.js'),encoding='utf-8').read()
ok=0
def P(n,b):
    global ok
    print(('ok   ' if b else 'FEHLER ')+n);ok+=not b
with sync_playwright() as x:
    b=x.chromium.launch()
    for sz in((1280,752),(1024,552),(961,553),(600,976)):
        c=b.new_context(viewport=dict(width=sz[0],height=sz[1]),timezone_id='Europe/Berlin');c.add_init_script(MOCK)
        g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.clock.install(time='2026-12-28T18:30:00+01:00')
        W=lambda ms=400:(g.clock.run_for(ms))
        g.goto('file://'+os.path.join(HIER,'../assets/index.html'));W();T=lambda s='#kal':g.inner_text(s);K=lambda a:g.click('[data-a="%s"]'%a)
        big=sz[0]==1280
        def tag(d):
            g.click('[data-d="%s"]'%d)
        def setd(i,d):
            for s,v in zip('JMT',d.split('-')):g.select_option('#'+i+s,v)
        def neu(t,p,wdh='',ganz=0,tage='1',vh=None):
            K('neu');g.fill('#ftitel',t);g.click('.pers >> text='+p)
            if ganz:
                K('ganz')
                if tage!='1':setd('db',tage)
            if vh:g.select_option('#vh',vh)
            g.select_option('#fwdh',wdh);K('speichern')
        # Einstellungen
        g.click('#zahn');K('sneu');K('sneu');K('sneu')
        for i,(n,ip) in enumerate((('Stehlampe','192.168.178.50'),('Lichterkette','192.168.178.51'),('Heizdecke','192.168.178.52'))):g.fill('#sn%d'%i,n);g.fill('#si%d'%i,ip)
        g.click('.sym >> nth=0');g.fill('#si2','999.1.1.1');K('einok');P('ip geprüft','Ungültige IP' in T('#ff'))
        g.fill('#si2','192.168.178.52');g.fill('#ort','Musterstadt');K('einok');P('ort','Suchen' in T('#ff'));K('ortsuche');W()
        K('ortda');P('ohne land nur bundesweit','bundesweiten' in T('#fhin'));g.select_option('#eland','RP');P('hinweis land','30.8.2030' in T('#fhin'));K('einok');W(700);W(6000)
        P('wetter','Musterstadt' in T('#wetter') and '5°' in T('#wetter'));P('nicht erreichbar',T('#schalter').count('nicht erreichbar')==1);P('watt','42 W' in T('#schalter'))
        for i,ip in((0,'192.168.178.50'),(1,'192.168.178.51')):
            v=g.evaluate('__st["%s"]'%ip);g.click('[data-nr="%d"]'%i);W(500);P('schalten %d'%i,g.evaluate('__st["%s"]'%ip)!=v and ('an' in g.get_attribute('[data-nr="%d"]'%i,'class').split())!=v);
        g.click('[data-nr="0"]');W(500)
        # Mi Box
        g.click('#zahn');K('bneu');K('koppeln');P('box ip nötig','IP-Adresse' in T('#ks3'));g.fill('#si3','192.168.178.60');K('einok');W(700)
        P('nicht gekoppelt','nicht gekoppelt' in T('#schalter'));g.click('#zahn');K('koppeln');P('hinweis','Fernseher' in T('#ks3'));W(800);P('gekoppelt','Gekoppelt' in T('#ks3'))
        K('einok');W(700);P('kop nicht gespeichert','"kop"' not in g.evaluate('localStorage.d'));B=lambda:'an' in g.get_attribute('[data-nr="3"]','class').split()
        P('box an',B());g.click('[data-nr="3"]');W(800);P('box aus',g.evaluate('__box')==0 and not B());W(16000);P('bleibt aus',not B());g.click('[data-nr="3"]');W(800);P('box wieder an',g.evaluate('__box')==1 and B())
        n0=g.evaluate("__log.filter(function(x){return x==='box stand'}).length");W(60000);P('abfrage maessig',3<=g.evaluate("__log.filter(function(x){return x==='box stand'}).length")-n0<=5)
        # Termine
        tag('2026-12-28');K('neu');K('speichern');P('titel nötig','Titel' in T('#ff'));g.fill('#ftitel','<b>x</b>');K('speichern');P('person nötig','für wen' in T('#ff'))
        P('standardzeit',g.input_value('#vh')=='19');K('abbruch')
        neu('Zahnarzt','Mama',vh='09');neu('Training & Spiel','Kind','w',vh='17');neu('Mülltonne','Papa','2w',vh='20')
        P('sortiert',T().index('Zahnarzt')<T().index('Training')<T().index('Mülltonne'))
        K('monat');tag('2026-12-31');neu('Essen bei Freunden','Mama',vh='23');P('23 uhr','bis 23:55' in T());neu('Monatsende','Papa','m',1)
        K('monat');tag('2027-01-01');neu('Urlaub','Papa',ganz=1,tage='2027-01-03');K('monat')
        # Januar
        K('nach');t=lambda d:g.inner_text('[data-d="%s"]'%d)
        P('urlaub 3 tage',all('Urlaub' in t('2027-01-0%d'%i) for i in(1,2,3)) and 'Urlaub' not in t('2027-01-04'))
        P('wöchentlich',all('Training' in t(d) for d in('2027-01-04','2027-01-11','2027-01-25')));P('14-tägig','Müll' in t('2027-01-11') and 'Müll' not in t('2027-01-04'))
        P('monatsende jan','Monatsende' in t('2027-01-31'));K('nach');P('monatsende feb 28','Monatsende' in t('2027-02-28'));K('vor')
        # einzelne Wiederholung loeschen
        tag('2027-01-11');g.click('text=Training');K('weg');K('wegeins');P('eins gelöscht','Training' not in T());K('monat');P('andere da','Training' in t('2027-01-18') and 'Training' not in t('2027-01-11'))
        # aendern, Tag 2 eines Mehrtagestermins
        tag('2027-01-02');g.click('text=Urlaub');g.fill('#ftitel','Skiurlaub');K('speichern');K('monat');P('ändern behält beginn','Skiurlaub' in t('2027-01-01') and 'Skiurlaub' in t('2027-01-03'))
        tag('2027-01-02');g.click('text=Skiurlaub');K('weg');K('wegalle');P('löschen','Skiurlaub' not in T());g.evaluate('zurueck()');P('zurück','Januar 2027' in T());g.evaluate('zurueck()');P('beenden',g.evaluate('window.__ende')==1)
        W(200000);P('zurück zum aktuellen Monat','Dezember 2026' in T())
        g.reload();W(6500);P('nach neustart da','Zahnarzt' in T() and 'Stehlampe' in T('#schalter'))
        # Zeitraum und Wiederholung mit Ende
        tag('2026-12-30');neu('Kur','Mama',ganz=1,tage='2027-02-31');P('zeitraumtext','30.12. bis 28.2.' in T());K('monat');K('nach')
        t=lambda d:g.inner_text('[data-d="%s"]'%d);P('zeitraum','Kur' in t('2027-01-20'));K('nach');P('zeitraum ende','Kur' in t('2027-02-28'));K('nach');P('zeitraum danach','Kur' not in t('2027-03-01'))
        tag('2027-03-01');K('neu');g.fill('#ftitel','Kurs');g.click('.pers >> text=Papa');P('ende versteckt',not g.is_visible('#fende'));g.select_option('#fwdh','w');P('ohne ende','Ohne Ende' in T('#fwe') and not g.is_visible('#wbT'));K('wende')
        setd('wb','2027-02-01');K('speichern');P('ende geprüft','endet vor' in T('#ff'));setd('wb','2027-03-15')
        K('speichern');P('text','Jede Woche bis 15.3.2027' in T());K('monat');P('wdh ende','Kurs' in t('2027-03-15') and 'Kurs' not in t('2027-03-22'))
        tag('2027-03-08');g.click('text=Kurs');g.select_option('#fwdh','');K('speichern');K('monat');P('einzeltermin bleibt','Kurs' in t('2027-03-08') and 'Kurs' not in t('2027-03-01') and 'Kurs' not in t('2027-03-15'))
        tag('2027-03-08');g.click('text=Kurs');setd('dv','2027-04-05');K('speichern');P('verschoben','5. April' in T() and 'Kurs' in T());g.click('text=Kurs');K('ganz');setd('db','2027-04-07');g.select_option('#dvT','10');P('dauer bleibt',g.input_value('#dbT')=='12')
        setd('db','2027-04-01');K('speichern');P('bis vor von','vor dem Beginn' in T('#ff'));K('abbruch');K('monat');K('heute')
        # Farben
        g.click('#zahn');g.fill('#pn1','Paps');g.click('.farb >> nth=1')
        P('palette',g.locator('.pf').count()==24 and g.locator('.pf.da').count()==1 and g.input_value('#pn1')=='Paps');g.click('.pf >> nth=20');P('palette zu',g.locator('.pf').count()==0)
        K('pneu');P('neue farbe frei',g.evaluate("(function(){var a=document.querySelectorAll('.farb'),s={},i;for(i=0;i<a.length;i++)s[a[i].style.backgroundColor]=1;return Object.keys(s).length})()")==4);g.click('[data-a="pweg"] >> nth=3');g.fill('#pn1','Papa');g.click('.farb >> nth=0');K('einok')
        P('farbe gespeichert',g.evaluate("JSON.parse(localStorage.d).personen[1].farbe")=='#ff9ee5' and '"pal"' not in g.evaluate('localStorage.d'))
        # Urlaub ohne Alarm
        tag('2026-12-30');neu('Ferien','Papa',ganz=1,tage='2027-01-05');P('urlaub ohne alarm',g.evaluate('__w')=='' and 'Erinnerung' not in T());g.click('.termin >> text=Ferien');K('weg');K('wegalle');K('monat')
        # Ferien und Feiertage
        z=lambda d:g.get_attribute('[data-d="%s"]'%d,'class').split();t=lambda d:g.inner_text('[data-d="%s"]'%d)
        P('ferien dez','fer' in z('2026-12-23') and 'fer' not in z('2026-12-22') and 'Weihnachtsferien' in t('2026-12-23') and '1. Weihnachtstag' in t('2026-12-25'))
        tag('2026-12-25');P('tagesansicht','Feiertag: 1. Weihnachtstag' in T() and '23.12. bis 8.1.' in T());K('monat');K('nach');P('ende','fer' in z('2027-01-08') and 'fer' not in z('2027-01-09') and 'Neujahr' in t('2027-01-01'))
        K('nach');K('nach');P('ostern','Karfreitag' in t('2027-03-26') and 'Ostermontag' in t('2027-03-29'));K('nach');K('nach')
        P('mai',all(n in t(d) for n,d in(('Himmelfahrt','2027-05-06'),('Pfingstmontag','2027-05-17'),('Fronleichnam','2027-05-27'))));K('heute')
        g.evaluate('''window.__fer='200\\n'+JSON.stringify([['2026-12-23','2027-01-08','Weihnachtsferien'],['2027-03-22','2027-04-03','Osterferien'],['2027-06-28','2027-08-06','Sommerferien']].map(function(f){return {startDate:f[0],endDate:f[1],name:[{language:'DE',text:f[2]}]}}))''')
        g.clock.fast_forward(90000000);W(5000);K('nach');K('nach');K('nach');K('nach');P('online übernommen','fer' in z('2027-04-03'));K('heute') if g.locator('[data-a=heute]').count() else 0
        g.click('#zahn');P('stand','30.8.2030' in T() and 'Zuletzt online' in T())
        K('fean');K('ftan');K('einok');P('abschaltbar',g.locator('.fer').count()==0 and g.locator('.fei').count()==0);g.click('#zahn');K('fean');K('ftan');K('einok')
        # Bundesland wechseln: Ferien und Feiertage ziehen um, alte Online-Daten verschwinden
        g.evaluate('window.__fer=0');g.click('#zahn');g.select_option('#eland','BY');K('sneu');P('auswahl bleibt',g.input_value('#eland')=='BY');g.click('[data-a="sweg"] >> nth=-1');K('einok');W()
        P('bayern','"ferienNeu"' not in g.evaluate('localStorage.d') and 'fer' in z('2026-12-24') and 'fer' not in z('2026-12-23'));K('nach');P('drei könige','Drei Könige' in t('2027-01-06'));K('heute')
        g.click('#zahn');g.select_option('#eland','RP');K('einok')
        g.evaluate("(function(){var d=JSON.parse(localStorage.d);delete d.land;localStorage.d=JSON.stringify(d)})()");g.reload();W();P('bestand bleibt rp','fer' in z('2026-12-23'))
        P('keine warnung',not g.is_visible('#warnung'))
        g.clock.set_system_time('2026-12-28T18:40:00+01:00');W(2000);g.evaluate('zurueck()') if 'Monat' in T() else 0
        # Alarme
        from datetime import datetime as DT
        from zoneinfo import ZoneInfo as Z
        def wl():return [(DT.fromtimestamp(int(q[0])/1000,Z('Europe/Berlin')).strftime('%d.%m. %H:%M'),q[1],q[3],q[4]) for q in (r.split('\t') for r in g.evaluate('__w').split('\n') if r)]
        P('ohne alarm leer',wl()==[])
        tag('2026-12-30');K('neu');g.fill('#ftitel','Arzt');g.click('.pers >> text=Mama');K('alarm');g.select_option('#fvor','30');g.select_option('#vh','14')
        K('speichern');P('alarm+erinnerung',wl()==[('30.12. 13:30','0','Arzt','Um 14:00 Uhr · Mama'),('30.12. 14:00','1','Arzt','Jetzt, um 14:00 Uhr · Mama')]);P('alarmtext','Alarm · Erinnerung 30 Minuten vorher' in T())
        g.click('text=Arzt');P('alarm gemerkt','An' in T('#falarm') and g.input_value('#fvor')=='30');K('alarm');g.select_option('#fvor','1440');K('speichern');P('tag vorher',wl()==[('29.12. 14:00','0','Arzt','Morgen um 14:00 Uhr · Mama')])
        g.click('text=Arzt');K('weg');K('wegalle');P('gelöscht kein alarm',wl()==[]);K('monat')
        tag('2026-12-31');K('neu');g.fill('#ftitel','Müll');g.click('.pers >> text=Papa');K('ganz');P('ganztag auswahl',g.is_visible('#fgvor') and not g.is_visible('#falarm'));g.select_option('#fgvor','2');K('speichern');P('vortag 18',wl()==[('30.12. 18:00','0','Müll','Morgen · Papa')]);g.click('text=Müll >> nth=0');K('weg');K('wegalle');K('monat')
        K('nach');tag('2027-01-02');K('neu');g.fill('#ftitel','Schule');g.click('.pers >> text=Kind');K('alarm');g.select_option('#vh','06');g.select_option('#fwdh','wt');K('speichern')
        w=wl();P('mo-fr',w[0][0]=='04.01. 06:00' and w[4][0]=='08.01. 06:00' and w[5][0]=='11.01. 06:00' and '4. Januar' in T());g.click('text=Schule');K('weg');K('wegalle');K('monat');K('heute')
        g.click('#zahn');K('test');P('testalarm',g.evaluate('__test')==1);K('einab')
        # Speicher voll: nichts geht scheinbar durch
        g.evaluate('window.__voll=1');tag('2026-12-29');neu('Verloren','Mama');P('speicherfehler','fehlgeschlagen' in T('#fehler') and g.evaluate('document.getElementById("ftitel")!==null'))
        g.reload();W()
        # Mitternacht
        g.clock.set_system_time('2027-01-01T00:00:05+01:00') if hasattr(g.clock,'set_system_time') else None;W(2000);P('jahreswechsel','Januar 2027' in T() and '1. Januar' in T('#datum'))
        # Person mit Terminen, Sicherung, kaputte Daten
        g.click('#zahn');g.click('[data-a="pweg"] >> nth=0');P('person geschützt','noch Termine' in T('#ff'));K('einab')
        g.evaluate("localStorage.d=''");g.reload();W();P('neu mit sicherung','Sicherung gefunden' in T('#fehler'))
        g.evaluate("localStorage.d='kaputt'");g.reload();W();P('beschädigt','beschädigt' in T('#fehler'))
        g.click('#zahn');K('sich');K('sichda');K('sichda');W();P('wiederhergestellt','Stehlampe' in T('#schalter'))
        print(sz,'JS-Fehler:',er,'breite:',g.evaluate('document.documentElement.scrollWidth'));c.close()
    b.close()
sys.exit(1 if ok else 0)
