(function(){
/* Bewusst altes JavaScript (ES5): laeuft auf Android 4.1 */
var MON=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
var TAG=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
var FARBEN=['#f2a33a','#4aa8f5','#5cc27a','#c48bea','#ef7f7f','#4fc9c4','#e6d04a','#f08ac0','#ff6b5e','#ff8f4d','#ffc857','#fff07a','#b9e05a','#8fd694','#3fd19b','#7de3d6','#6fd3f7','#8fb8ff','#9a9cf5','#d9b3ff','#ff9ee5','#ffc2cf','#d9a679','#c9d1da'];
var WDH=[['','Einmalig'],['t','Jeden Tag'],['wt','Montag bis Freitag'],['w','Jede Woche'],['2w','Alle 2 Wochen'],['m','Jeden Monat'],['j','Jedes Jahr']];
var VOR=[[0,'Keine Erinnerung'],[5,'5 Minuten vorher'],[10,'10 Minuten vorher'],[15,'15 Minuten vorher'],[30,'30 Minuten vorher'],[60,'1 Stunde vorher'],[120,'2 Stunden vorher'],[1440,'1 Tag vorher'],[2880,'2 Tage vorher']];
var GVOR=[[0,'Keine Erinnerung'],[1,'Am selben Tag um 8 Uhr'],[2,'Am Vortag um 18 Uhr']];
var SYMB=['stecker','lampe','tv'];
var D,letzte={},ansicht='monat',jahr,monat,wahl='',f=null,ein=null,beruehrt=0,heute='',zustand={},wetter=null,wetterZeit=0;
var wo='<path d="M7 19a4.500 4.500 0 0 1-.4-9 6 6 0 0 1 11.400 1.200A4 4 0 0 1 17.500 19z" fill="#aeb8c4"/>';
var hoch='<g transform="translate(0,-3)">'+wo+'</g>';
var so='<circle cx="12" cy="12" r="5" fill="#fdb931"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4.200 4.200l2.100 2.100M17.700 17.700l2.100 2.100M4.200 19.800l2.100-2.100M17.700 6.300l2.100-2.100" stroke="#fdb931" stroke-width="2"/>';
var B={sonne:so,mond:'<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z" fill="#d8dfff"/>',
heiter:'<g transform="translate(7,-1) scale(.7)">'+so+'</g>'+wo,wolke:wo,
nebel:hoch+'<path d="M4 19h16M7 22h11" stroke="#7f8a97" stroke-width="2"/>',
regen:hoch+'<path d="M8 18l-1 4M12 18l-1 4M16 18l-1 4" stroke="#4fb0ff" stroke-width="2"/>',
schnee:hoch+'<circle cx="8" cy="19" r="1.300" fill="#fff"/><circle cx="12" cy="21.500" r="1.300" fill="#fff"/><circle cx="16" cy="19" r="1.300" fill="#fff"/>',
blitz:hoch+'<path d="M13 14l-4 5h3l-1 4 4-5h-3z" fill="#fdb931"/>'};
function bild(n,g){return '<svg width="'+g+'" height="'+g+'" viewBox="0 0 24 24">'+(B[n]||wo)+'</svg>';}
function symbol(a,an){var f=an?'#ffc24a':'#aab2bc',p={
stecker:'<path d="M8 2v6M16 2v6" stroke="'+f+'" stroke-width="2.400"/><path d="M5 8h14v3a7 7 0 0 1-5.500 6.800V22h-3v-4.200A7 7 0 0 1 5 11z" fill="'+f+'"/>',
lampe:'<path d="M12 2a7 7 0 0 0-4 12.700V17h8v-2.300A7 7 0 0 0 12 2zM9 19h6v2H9z" fill="'+f+'"/>',
tv:'<path d="M3 4h18v13H3z" fill="none" stroke="'+f+'" stroke-width="2.200"/><path d="M8 21h8" stroke="'+f+'" stroke-width="2.200"/>'};
return '<svg width="26" height="26" viewBox="0 0 24 24">'+(p[a]||p.stecker)+'</svg>';}

function el(i){return document.getElementById(i);}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function setze(id,h){if(letzte[id]!==h){letzte[id]=h;el(id).innerHTML=h;}}
function zwei(n){return (n<10?'0':'')+n;}
function jetzt(){return new Date().getTime();}
function meldung(t){el('fehler').style.display=t?'block':'none';setze('fehler',esc(t));}
function trim(s){return String(s).replace(/^\s+|\s+$/g,'');}

/* ---- Datum: Tage als fortlaufende Nummer, unabhaengig von der Sommerzeit ---- */
function nr(d){return Math.round(Date.UTC(+d.substr(0,4),+d.substr(5,2)-1,+d.substr(8,2))/864e5);}
function teile(n){var x=new Date(n*864e5);return {j:x.getUTCFullYear(),m:x.getUTCMonth()+1,t:x.getUTCDate(),w:x.getUTCDay()};}
function iso(n){var x=teile(n);return x.j+'-'+zwei(x.m)+'-'+zwei(x.t);}
function heuteIso(){var x=new Date();return x.getFullYear()+'-'+zwei(x.getMonth()+1)+'-'+zwei(x.getDate());}
function lang(d){var x=teile(nr(d));return TAG[x.w]+', '+x.t+'. '+MON[x.m-1];}
function letzterTag(j,m){return new Date(Date.UTC(j,m,0)).getUTCDate();}

/* ---- Daten ---- */
function vorgabe(){return {v:1,naechste:1,wach:true,land:'',ort:{name:'',lat:null,lon:null},schalter:[],termine:[],
personen:[{id:1,name:'Mama',farbe:FARBEN[0]},{id:2,name:'Papa',farbe:FARBEN[1]},{id:3,name:'Kind',farbe:FARBEN[2]}]};}
function pruefe(t){var d;try{d=JSON.parse(t);}catch(e){return null;}
return d&&d.v===1&&d.personen&&d.personen.length&&d.termine&&d.schalter&&d.ort?d:null;}
function sichern(){if(!App.speichern(JSON.stringify(D))){meldung('Speichern fehlgeschlagen. Ist der Speicher voll?');return false;}planen();return true;}
function person(id){for(var i=0;i<D.personen.length;i++)if(D.personen[i].id===id)return D.personen[i];return D.personen[0];}
/* Beginnt der Termin (oder eine Wiederholung) an Tag n? */
function beginnt(t,n){var a=nr(t.datum),x,y;if(n<a||(t.wdh&&t.wbis&&n>nr(t.wbis)))return false;if(t.ohne&&t.ohne.indexOf(iso(n))>=0)return false;
if(!t.wdh)return n===a;if(t.wdh==='t')return true;if(t.wdh==='wt'){x=teile(n).w;return x>0&&x<6;}if(t.wdh==='w')return (n-a)%7===0;if(t.wdh==='2w')return (n-a)%14===0;
x=teile(a);y=teile(n);if(t.wdh==='j'&&x.m!==y.m)return false;
return y.t===Math.min(x.t,letzterTag(y.j,y.m));}
/* Alle Termine eines Tages; "ab" ist der Tag, an dem der Eintrag begonnen hat */
function amTag(n){var r=[],i,k,t;for(i=0;i<D.termine.length;i++){t=D.termine[i];if(!t.wdh){k=n-nr(t.datum);if(k>=0&&k<(t.ganz?t.tage||1:1))r.push({t:t,ab:t.datum});continue;}
for(k=0;k<(t.ganz?t.tage||1:1);k++)if(beginnt(t,n-k)){r.push({t:t,ab:iso(n-k)});break;}}
r.sort(function(a,b){var x=a.t.ganz?'':a.t.von,y=b.t.ganz?'':b.t.von;return x<y?-1:x>y?1:a.t.id-b.t.id;});return r;}

/* ---- Ferien und Feiertage ---- */
/* FERIEN[land]=[[von,bis,name],...] kommt aus ferien.js. D.land: undefined = Bestand aus Version 1.5 (nur Rheinland-Pfalz), '' = noch nicht gewaehlt */
var LAENDER=[['','Bitte wählen'],['BW','Baden-Württemberg'],['BY','Bayern'],['BE','Berlin'],['BB','Brandenburg'],['HB','Bremen'],['HH','Hamburg'],['HE','Hessen'],['MV','Mecklenburg-Vorpommern'],['NI','Niedersachsen'],['NW','Nordrhein-Westfalen'],['RP','Rheinland-Pfalz'],['SL','Saarland'],['SN','Sachsen'],['ST','Sachsen-Anhalt'],['SH','Schleswig-Holstein'],['TH','Thüringen']];
function landVon(d){return d.land===undefined?'RP':d.land;}
/* Online geladene Termine gehen im geladenen Zeitraum vor, davor und danach gilt die eingebaute Liste */
function ferienliste(){var o=D.ferienNeu||[],f=FERIEN[landVon(D)]||[],r=[],i;if(!o.length)return f;
for(i=0;i<f.length;i++)if(f[i][1]<o[0][0]||f[i][0]>o[o.length-1][1])r.push(f[i]);
return r.concat(o).sort(function(a,b){return a[0]<b[0]?-1:1;});}
function ferienAm(d){var l,i;if(D.ferien===false)return null;l=ferienliste();for(i=0;i<l.length;i++)if(l[i][0]<=d&&d<=l[i][1])return l[i];return null;}
/* Ende der letzten bekannten Ferien; einzelne freie Tage zaehlen nicht */
function bekanntBis(l){for(var i=l.length-1;i>=0;i--)if(nr(l[i][1])-nr(l[i][0])>4)return l[i][1];return '';}
function ostern(j){var a=j%19,b=Math.floor(j/100),c=j%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),x=h+l-7*m+114;
return nr(j+'-'+zwei(Math.floor(x/31))+'-'+zwei(x%31+1));}
/* [Name, Laender]; ohne Laender gilt der Tag bundesweit */
var FEST={'01-01':['Neujahr'],'01-06':['Heilige Drei Könige','BW BY ST'],'03-08':['Frauentag','BE MV'],'05-01':['Tag der Arbeit'],'08-15':['Mariä Himmelfahrt','BY SL'],'09-20':['Weltkindertag','TH'],'10-03':['Tag der Deutschen Einheit'],
'10-31':['Reformationstag','BB HB HH MV NI SN ST SH TH'],'11-01':['Allerheiligen','BW BY NW RP SL'],'12-25':['1. Weihnachtstag'],'12-26':['2. Weihnachtstag']};
var EINMALIG={'2028-06-17':['75 Jahre Volksaufstand 1953','BE']};
var BEWEGLICH={'-2':['Karfreitag'],'0':['Ostersonntag','BB'],'1':['Ostermontag'],'39':['Christi Himmelfahrt'],'49':['Pfingstsonntag','BB'],'50':['Pfingstmontag'],'60':['Fronleichnam','BW BY HE NW RP SL']};
function feiertag(d){var x,l=landVon(D);function gilt(x){return x&&(!x[1]||(l&&x[1].indexOf(l)>=0));}
if(D.feiertage===false)return '';x=EINMALIG[d]||FEST[d.substr(5)];if(gilt(x))return x[0];
x=BEWEGLICH[nr(d)-ostern(+d.substr(0,4))];if(gilt(x))return x[0];
return l==='SN'&&d.substr(5)>='11-16'&&d.substr(5)<='11-22'&&teile(nr(d)).w===3?'Buß- und Bettag':'';}
var ferienVersuch=0;
function holFerien(){var t=jetzt(),h=nr(heute),la=landVon(D);
if(!la||D.ferien===false||t-ferienVersuch<864e5||(D.ferienStand&&h-nr(D.ferienStand)<30&&h>=nr(D.ferienStand)))return;ferienVersuch=t;
hol('https://openholidaysapi.org/SchoolHolidays?countryIsoCode=DE&subdivisionCode=DE-'+la+'&languageIsoCode=DE&validFrom='+heute+'&validTo='+iso(h+1000),function(c,j){var i,r=[],n,ok=c===200&&j&&j.length>2&&la===landVon(D),g,m=/^\d{4}-\d\d-\d\d$/;if(!ok)return;
for(i=0;i<j.length;i++){
/* Mecklenburg-Vorpommern: nur allgemeinbildende Schulen */
g=JSON.stringify([j[i].groups,j[i].subdivisions]);if(g.indexOf('BBS')>=0&&g.indexOf('ABS')<0)continue;
if(!j[i].endDate)j[i].endDate=j[i].startDate;n=j[i].name&&j[i].name[0]&&j[i].name[0].text;if(!n||!m.test(j[i].startDate)||!m.test(j[i].endDate)||j[i].endDate<j[i].startDate||nr(j[i].endDate)-nr(j[i].startDate)>70)return;r.push([j[i].startDate,j[i].endDate,String(n).substr(0,40)]);}
r.sort(function(a,b){return a[0]<b[0]?-1:1;});
D.ferienNeu=r;D.ferienStand=heute;if(ein&&landVon(ein)===la){ein.ferienNeu=r;ein.ferienStand=heute;}sichern();ferienWarnung();male();});}
function ferienWarnung(){var b=bekanntBis(ferienliste()),w=D.ferien!==false&&b&&nr(b)-nr(heute)<60;el('warnung').style.display=w?'block':'none';setze('warnung',w?'Neue Ferientermine fehlen noch. Bekannt bis '+kurz(b)+b.substr(0,4)+'.':'');}

/* ---- Alarme ---- */
function sauber(s){return String(s).replace(/[\t\r\n]+/g,' ');}
function zeitpunkt(n,h,m){var x=teile(n);return new Date(x.j,x.m-1,x.t,h,m,0,0).getTime();}
/* Rechnet die Alarme der naechsten fuenf Wochen aus und uebergibt sie an Android. Laeuft bei jeder Aenderung und taeglich. */
function planen(){var a=nr(heuteIso()),n,i,t,r=[],ab=jetzt()-6e4,h,m,tag;
function dazu(z,laut,text){if(z>ab)r.push([z,laut?1:0,person(t.p).farbe,sauber(t.titel),sauber(text+' · '+person(t.p).name)]);}
for(i=0;i<D.termine.length;i++){t=D.termine[i];if(!(t.ganz?t.gvor:t.alarm||t.vor))continue;
for(n=a;n<a+38;n++){if(!beginnt(t,n))continue;
if(t.ganz){if(t.gvor===1)dazu(zeitpunkt(n,8,0),0,'Heute');else dazu(zeitpunkt(n-1,18,0),0,'Morgen');continue;}
h=+t.von.substr(0,2);m=+t.von.substr(3);if(t.alarm)dazu(zeitpunkt(n,h,m),1,'Jetzt, um '+t.von+' Uhr');
if(t.vor){tag=t.vor>=1440?t.vor/1440:0;
if(tag)dazu(zeitpunkt(n-tag,h,m),0,(tag===1?'Morgen':lang(iso(n)))+' um '+t.von+' Uhr');
else dazu(zeitpunkt(n,h,m)-t.vor*6e4,0,'Um '+t.von+' Uhr');}}}
r.sort(function(x,y){return x[0]-y[0];});r=r.slice(0,500);for(i=0;i<r.length;i++)r[i]=r[i].join('\t');App.wecker(r.join('\n'));}
function name(l,w){for(var i=0;i<l.length;i++)if(l[i][0]===w)return l[i][1];return '';}
function alarmText(t){var r='';if(t.ganz)return t.gvor?' · Erinnerung '+name(GVOR,t.gvor).replace('Am','am'):'';
if(t.alarm)r+=' · Alarm';if(t.vor)r+=' · Erinnerung '+name(VOR,t.vor);return r;}

/* ---- Kalender zeichnen ---- */
function kn(a,t,k){return '<span class="kn'+(k?' '+k:'')+'" data-a="'+a+'">'+t+'</span>';}
function leiste(links,rechts){return '<table id="leiste"><tr><td style="padding-left:12px">'+links+'</td><td style="text-align:right;padding-right:12px">'+rechts+'</td></tr></table>';}
function mt(t){return '<span class="mt">'+esc(t)+'</span>';}
function male(){if(ansicht==='monat')malMonat();else if(ansicht==='tag')malTag();}
function malMonat(){var a=nr(jahr+'-'+zwei(monat)+'-01'),n=a-(teile(a).w+6)%7,ende=a+letzterTag(jahr,monat),wochen=Math.ceil((ende-n)/7),i,k,l,z,x,h,b='',hoehe,platz,max,fe,ft;
for(i=0;i<D.personen.length;i++)b+='<i style="background:'+D.personen[i].farbe+'"></i>'+esc(D.personen[i].name);
platz=(window.innerWidth>700?window.innerHeight-28:window.innerWidth*0.95)-88;if(el('fehler').style.display==='block')platz-=62;if(el('warnung').style.display==='block')platz-=62;
hoehe=Math.max(50,Math.min(118,Math.floor(platz/wochen)-7));max=Math.floor((hoehe-24)/20);
h='<table id="leiste"><tr><td style="padding-left:12px">'+kn('vor','‹')+mt(MON[monat-1]+' '+jahr)+kn('nach','›')+' '+(heute.substr(0,7)===jahr+'-'+zwei(monat)?'':kn('heute','Heute'))+'</td><td class="leg">'+b+'</td></tr></table><table id="blatt"><tr><th>Mo</th><th>Di</th><th>Mi</th><th>Do</th><th>Fr</th><th>Sa</th><th>So</th></tr>';
for(i=0;i<wochen*7;i++){x=teile(n+i);l=amTag(n+i);if(i%7===0)h+='<tr>';
h+='<td data-a="tag" data-d="'+iso(n+i)+'" class="'+(i%7?'':'e ')+(x.m===monat?'':'aus ')+(iso(n+i)===heute?'heu ':'')+((fe=ferienAm(iso(n+i)))?'fer ':'')+((ft=feiertag(iso(n+i)))?'fei':'')+'"><div class="zelle" style="height:'+hoehe+'px"><div class="n">'+x.t+'</div>'+(ft?'<div class="fn rot">'+ft+'</div>':fe&&(i%7===0||x.t===1||fe[0]===iso(n+i))?'<div class="fn">'+esc(fe[2])+'</div>':'');
z=l.length>max?Math.max(0,max-1):l.length;
for(k=0;k<z;k++)h+='<div class="ev" style="background:'+person(l[k].t.p).farbe+'">'+esc(l[k].t.titel)+'</div>';
if(z<l.length)h+='<div class="mehr">'+(z?'+':'')+(l.length-z)+(z?' weitere':' Termine')+'</div>';
h+='</div></td>';if(i%7===6)h+='</tr>';}
setze('kal',h+'</table>');}
function malTag(){var l=amTag(nr(wahl)),i,t,p,fe=ferienAm(wahl),ft=feiertag(wahl),h=leiste(kn('monat','‹ Monat')+mt(lang(wahl)),kn('neu','+ Termin','blau'));
if(ft)h+='<div class="band rot">Feiertag: '+ft+'</div>';if(fe)h+='<div class="band">'+esc(fe[2])+' vom '+kurz(fe[0])+' bis '+kurz(fe[1])+'</div>';
if(!l.length)h+='<div class="leer">Keine Termine an diesem Tag</div>';else h+='<table>';
for(i=0;i<l.length;i++){t=l[i].t;p=person(t.p);h+='<tr class="termin" data-a="oeffne" data-i="'+t.id+'" data-ab="'+l[i].ab+'"><td class="z">'+(t.ganz?'Ganztägig'+(t.tage>1?'<span>'+kurz(l[i].ab)+' bis '+kurz(iso(nr(l[i].ab)+t.tage-1))+'</span>':''):t.von+'<span>bis '+t.bis+'</span>')+'</td><td class="s"><div class="strich" style="background:'+p.farbe+'"></div></td><td class="t">'+esc(t.titel)+'<span>'+esc(p.name)+(t.wdh?' · '+wdhName(t.wdh)+(t.wbis?' bis '+kurz(t.wbis)+t.wbis.substr(0,4):''):'')+alarmText(t)+'</span></td></tr>';}
setze('kal',h+(l.length?'</table><div class="leer">Zum Ändern oder Löschen antippen</div>':''));}
function kurz(d){return (+d.substr(8,2))+'.'+(+d.substr(5,2))+'.';}
function wdhName(w){return name(WDH,w);}

/* ---- Termin anlegen und aendern ---- */
function ausw(id,werte,w){var h='<select id="'+id+'">',i;for(i=0;i<werte.length;i++)h+='<option value="'+werte[i][0]+'"'+(werte[i][0]===w?' selected':'')+'>'+werte[i][1]+'</option>';return h+'</select>';}
function reihe(n,s){var r=[],i;for(i=0;i<n;i+=s)r.push([zwei(i),zwei(i)]);return r;}
/* Datumsauswahl aus drei Listen: das Datumsfeld des Browsers gibt es auf Android 4.1 nicht */
function datumwahl(id,d){var i,t=[],m=[],j=[],y=+d.substr(0,4),h=+heute.substr(0,4);for(i=1;i<32;i++)t.push([zwei(i),i+'.']);for(i=1;i<13;i++)m.push([zwei(i),MON[i-1]]);
for(i=Math.min(y,h-1);i<=Math.max(y,h+6);i++)j.push([String(i),i]);return ausw(id+'T',t,d.substr(8,2))+' '+ausw(id+'M',m,d.substr(5,2))+' '+ausw(id+'J',j,d.substr(0,4));}
function liesD(id){var j=el(id+'J').value,m=el(id+'M').value,t=zwei(Math.min(+el(id+'T').value,letzterTag(+j,+m)));el(id+'T').value=t;return j+'-'+m+'-'+t;}
function setzeD(id,d){el(id+'J').value=d.substr(0,4);el(id+'M').value=d.substr(5,2);el(id+'T').value=d.substr(8,2);}
function plusMonate(d,n){var m=+d.substr(5,2)-1+n,j=+d.substr(0,4)+Math.floor(m/12);m=m%12+1;return j+'-'+zwei(m)+'-'+zwei(Math.min(+d.substr(8,2),letzterTag(j,m)));}
function oeffneForm(t,ab){var s=t?t.von:zwei(wahl===heute?Math.min(23,new Date().getHours()+1):9)+':00',e=t?t.bis:(s.substr(0,2)==='23'?'23:55':zwei(+s.substr(0,2)+1)+':00'),start=t?t.datum:wahl,ende=iso(nr(start)+(t&&t.ganz?t.tage||1:1)-1),h;
if(t&&t.ganz){s='09:00';e='10:00';}
f={t:t,ab:ab,k:t?t.p:(D.personen.length===1?D.personen[0].id:0),ganz:t?!!t.ganz:false,weg:0,alarm:!!(t&&t.alarm),start:start,ende:!!(t&&t.wbis)};ansicht='form';
h=leiste(kn('abbruch','‹ Abbrechen')+mt(lang(wahl)),'')+'<div id="form"><label>Was?</label><input id="ftitel" type="text" maxlength="100" autocomplete="off" value="'+(t?esc(t.titel):'')+'"><label>Für wen?</label><div id="fwer"></div><label>Wann?</label><div>'+datumwahl('dv',start)+'<span id="fbis"> &nbsp;bis&nbsp; '+datumwahl('db',ende)+'</span></div><div style="padding-top:10px"><span class="kn" data-a="ganz" id="fganz">Ganztägig</span> <span id="fuhr">&nbsp; '+ausw('vh',reihe(24,1),s.substr(0,2))+' : '+ausw('vm',reihe(60,5),s.substr(3))+' &nbsp;bis&nbsp; '+ausw('bh',reihe(24,1),e.substr(0,2))+' : '+ausw('bm',reihe(60,5),e.substr(3))+'</span></div><label>Wiederholen?</label>'+ausw('fwdh',WDH,t&&t.wdh||'')+'<span id="fende"> &nbsp;<span class="kn" data-a="wende" id="fwe"></span><span id="fwb"> &nbsp;'+datumwahl('wb',t&&t.wbis||plusMonate(start,6))+'</span></span>'+
'<label>Alarm oder Erinnerung? (freiwillig)</label><span id="fam"><span class="kn" data-a="alarm" id="falarm"></span> &nbsp;'+ausw('fvor',VOR,t&&t.vor||0)+'</span><span id="fag">'+ausw('fgvor',GVOR,t&&t.gvor||0)+'</span>'+
(t&&t.wdh?'<div class="hin">Änderungen gelten für alle Wiederholungen.</div>':'')+'<div id="ff"></div><div class="zeile">'+kn('speichern','Speichern','blau')+' <span id="fweg"></span></div></div>';
letzte.fwer=letzte.ff=letzte.fweg=letzte.fwe=letzte.falarm=null;setze('kal',h);malForm();window.scrollTo(0,0);
el('vh').onchange=function(){var v=+this.value;el('bh').value=zwei(Math.min(23,v+1));el('bm').value=v===23?'55':el('vm').value;};
el('fwdh').onchange=malForm;
/* Neuer Beginn: Ende mitnehmen, damit die Dauer gleich bleibt */
function verschoben(){var neu=liesD('dv'),dauer=nr(liesD('db'))-nr(f.start);setzeD('db',iso(nr(neu)+Math.max(0,dauer)));f.start=neu;}
el('dvT').onchange=el('dvM').onchange=el('dvJ').onchange=verschoben;}
function malForm(){var i,p,h='';for(i=0;i<D.personen.length;i++){p=D.personen[i];h+='<span class="pers" data-a="wer" data-k="'+p.id+'" style="border-color:'+p.farbe+(f.k===p.id?';background:'+p.farbe+';color:#14171b':'')+'">'+esc(p.name)+'</span>';}
setze('fwer',h);el('fganz').className='kn'+(f.ganz?' blau':'');el('fuhr').style.display=f.ganz?'none':'inline';setze('falarm',f.alarm?'Alarm zum Beginn: An':'Alarm zum Beginn: Aus');el('falarm').className='kn'+(f.alarm?' blau':'');el('fam').style.display=f.ganz?'none':'inline';el('fag').style.display=f.ganz?'inline':'none';
el('fbis').style.display=f.ganz?'inline':'none';
el('fende').style.display=el('fwdh').value?'inline':'none';setze('fwe',f.ende?'Endet am':'Ohne Ende');el('fwe').className='kn'+(f.ende?' blau':'');el('fwb').style.display=f.ende?'inline':'none';
if(f.t)setze('fweg',!f.weg?kn('weg','Löschen'):f.t.wdh?kn('wegeins','Nur diesen Termin löschen','rot')+' '+kn('wegalle','Alle löschen','rot'):kn('wegalle','Wirklich löschen?','rot'));}
function speichern(){var t=f.t,v=el('vh').value+':'+el('vm').value,b=el('bh').value+':'+el('bm').value,titel=trim(el('ftitel').value),w=el('fwdh').value,von=liesD('dv'),tage=f.ganz?nr(liesD('db'))-nr(von)+1:1,wb=w&&f.ende?liesD('wb'):'',alt=JSON.stringify(D),l,i;
if(!titel)return setze('ff','Bitte einen Titel eingeben');if(!f.k)return setze('ff','Bitte auswählen, für wen der Termin ist');
if(!f.ganz&&b<=v)return setze('ff','Das Ende muss nach dem Beginn liegen');
if(tage<1)return setze('ff','Das Bis-Datum liegt vor dem Beginn');if(tage>366)return setze('ff','Höchstens ein Jahr am Stück');
if(wb&&wb<von)return setze('ff','Die Wiederholung endet vor dem ersten Termin');
if(!t){t={id:D.naechste++,datum:von};D.termine.push(t);}
if(t.wdh!==w||t.datum!==von)delete t.ohne;
/* Wird eine Wiederholung zum Einzeltermin, bleibt der angetippte Tag stehen */
if(t.wdh&&!w&&t.datum===von)von=f.ab;/* Montag bis Freitag: am Wochenende angelegt beginnt es am Montag */
if(w==='wt')while(teile(nr(von)).w%6===0)von=iso(nr(von)+1);
t.datum=von;t.wbis=wb;t.alarm=!f.ganz&&f.alarm;t.vor=f.ganz?0:+el('fvor').value;t.gvor=f.ganz?+el('fgvor').value:0;
t.titel=titel;t.p=f.k;t.ganz=f.ganz;t.von=f.ganz?'':v;t.bis=f.ganz?'':b;t.tage=tage;t.wdh=w;
if(!sichern()){D=JSON.parse(alt);return;}
/* Liegt der Termin nicht mehr am gezeigten Tag, dorthin springen */
l=amTag(nr(wahl));for(i=0;i<l.length&&l[i].t.id!==t.id;i++);if(i===l.length){wahl=von;jahr=+von.substr(0,4);monat=+von.substr(5,2);}
zuTag();}
function loesche(alle){var i,t=f.t,alt=JSON.stringify(D);
if(alle){for(i=0;i<D.termine.length;i++)if(D.termine[i].id===t.id){D.termine.splice(i,1);break;}}
else{if(!t.ohne)t.ohne=[];t.ohne.push(f.ab);}
if(!sichern()){D=JSON.parse(alt);}zuTag();}
function zuTag(){if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();f=null;ansicht='tag';male();window.scrollTo(0,0);}

/* ---- Einstellungen ---- */
function feld(id,w,p,b){return '<input id="'+id+'" type="text" autocomplete="off" maxlength="60" placeholder="'+p+'" value="'+esc(w)+'"'+(b?' style="width:'+b+'px"':'')+'>';}
function palette(w){var h='',i;for(i=0;i<FARBEN.length;i++)h+='<div class="pf'+(FARBEN[i]===w?' da':'')+'" data-a="palw" data-i="'+i+'" style="background:'+FARBEN[i]+'"></div>';return h;}
/* Erste Farbe, die noch niemand hat */
function freieFarbe(){var i,k;for(i=0;i<FARBEN.length;i++){for(k=0;k<ein.personen.length&&ein.personen[k].farbe!==FARBEN[i];k++);if(k===ein.personen.length)return FARBEN[i];}return FARBEN[0];}
function malEin(){var i,p,s,h=leiste(kn('einab','‹ Abbrechen')+mt('Einstellungen'),kn('einok','Speichern','blau'))+'<div id="form"><div id="ff"></div><h3>Personen</h3><table>';
for(i=0;i<ein.personen.length;i++){p=ein.personen[i];h+='<tr><td style="width:56px"><div class="farb" data-a="farbe" data-i="'+i+'" style="background:'+p.farbe+'"></div></td><td>'+feld('pn'+i,p.name,'Name')+'</td><td style="width:110px">'+kn('pweg" data-i="'+i,'Entfernen')+'</td></tr>'+(ein.pal===i?'<tr><td colspan="3"><div id="pal">'+palette(p.farbe)+'</div></td></tr>':'');}
h+='</table>'+(ein.personen.length<6?kn('pneu','+ Person'):'')+'<div class="hin">Farbkreis antippen, um eine andere Farbe auszusuchen.</div><h3>Schalter</h3><table>';
for(i=0;i<ein.schalter.length;i++){s=ein.schalter[i];h+='<tr><td style="width:56px"><div class="sym" data-a="symb" data-i="'+i+'">'+symbol(s.symbol,true)+'</div></td><td>'+feld('sn'+i,s.name,'Name')+'</td><td style="width:180px">'+feld('si'+i,s.ip,'192.168.178.50')+'</td><td style="width:110px">'+kn('sweg" data-i="'+i,'Entfernen')+'</td></tr>'+(s.box?'<tr><td></td><td colspan="3">'+kn('koppeln" data-i="'+i,'Mi Box koppeln')+' <span class="hin" id="ks'+i+'"></span></td></tr>':'');}
h+='</table>'+kn('sneu','+ Shelly-Steckdose')+' '+kn('bneu','+ Mi Box')+'<div class="hin">Die IP-Adresse steht in der FRITZ!Box. Symbol zum Wechseln antippen.</div><h3>Wetter</h3><table><tr><td>'+feld('ort',ein.ort.name,'Ort')+'</td><td style="width:100px">'+kn('ortsuche','Suchen')+'</td></tr></table><div id="orte"></div>'+
'<h3>Ferien und Feiertage</h3>'+ausw('eland',LAENDER,landVon(ein))+' <span class="kn'+(ein.ferien===false?'':' blau')+'" data-a="fean">Schulferien: '+(ein.ferien===false?'Aus':'An')+'</span> <span class="kn'+(ein.feiertage===false?'':' blau')+'" data-a="ftan">Feiertage: '+(ein.feiertage===false?'Aus':'An')+'</span><div class="hin" id="fhin"></div><h3>Bildschirm</h3><span class="kn'+(ein.wach?' blau':'')+'" data-a="wach">Immer an: '+(ein.wach?'Ja':'Nein')+'</span><h3>Alarm</h3>'+kn('test','Alarm testen')+'<div class="hin">Die Lautstärke stellst du mit den Tasten am Tablet ein, während diese App offen ist.</div><h3>Sicherung</h3><div class="hin">Jede Änderung wird automatisch gesichert, die letzten 14 Stände bleiben erhalten:<br>'+esc(App.ordnername())+'</div><div id="sich">'+kn('sich','Sicherung zurückholen')+'</div><div class="hin" style="padding-top:20px">Version 1.7.1 · Wetterdaten: Open-Meteo.com (CC BY 4.0) · Ferien: OpenHolidays (ODbL)</div></div>';
letzte.kal=letzte.ff=letzte.orte=letzte.sich=letzte.fhin=null;setze('kal',h);ferienHinweis();el('eland').onchange=function(){ernte();ferienHinweis();};}
function ferienHinweis(){var l=landVon(ein),b=l?bekanntBis(l===landVon(D)?ferienliste():FERIEN[l]):'';
setze('fhin',!l?'Ohne Bundesland zeigt der Kalender nur die bundesweiten Feiertage.':'Ferientermine bekannt bis '+kurz(b)+b.substr(0,4)+'. '+(l!==landVon(D)?'Wird nach dem Speichern online geprüft':ein.ferienStand?'Zuletzt online geprüft am '+kurz(ein.ferienStand)+ein.ferienStand.substr(0,4):'Noch nicht online geprüft')+'. Bewegliche Ferientage legt eure Schule fest.');}
function ernte(){var i,l=el('eland').value;if(l!==landVon(ein))ein.land=l;
for(i=0;i<ein.personen.length;i++)ein.personen[i].name=trim(el('pn'+i).value);
for(i=0;i<ein.schalter.length;i++){ein.schalter[i].name=trim(el('sn'+i).value);ein.schalter[i].ip=trim(el('si'+i).value);}}
function ipOk(s){var m=/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s),i;if(!m)return false;for(i=1;i<5;i++)if(+m[i]>255)return false;return true;}
function hinweis(t){setze('ff',t);window.scrollTo(0,0);}
function einSpeichern(){var i,alt=D;ernte();
for(i=0;i<ein.personen.length;i++)if(!ein.personen[i].name)return hinweis('Bitte jeder Person einen Namen geben');
for(i=0;i<ein.schalter.length;i++){if(!ein.schalter[i].name)return hinweis('Bitte jedem Schalter einen Namen geben');
if(!ipOk(ein.schalter[i].ip))return hinweis('Ungültige IP-Adresse bei „'+esc(ein.schalter[i].name)+'“');}
if(trim(el('ort').value)!==ein.ort.name)return hinweis('Bitte beim Wetter auf „Suchen“ tippen und den Ort auswählen');
delete ein.kop;delete ein.pal;if(landVon(ein)!==landVon(D)){delete ein.ferienNeu;delete ein.ferienStand;ferienVersuch=0;}
D=ein;if(!sichern()){D=alt;return;}uebernimm();}
function uebernimm(){ein=null;zustand={};wetter=null;wetterZeit=0;App.wach(!!D.wach);meldung('');ferienWarnung();holFerien();zuTag();ansicht='monat';male();malSchalter();malWetter();frage();holWetter();}

/* ---- Netzwerk ---- */
var offen={},offenZahl=0,lauf=0;
function hol(url,fertig){var n=++lauf;offen[n]=fertig;offenZahl++;App.hol(n,url);}
function box(ip,b,fertig){var n=++lauf;offen[n]=fertig;offenZahl++;App.box(n,ip,b);}
setInterval(function(){var s,a,b,n,cb,j;while(offenZahl>0&&(s=App.fertig())){s=String(s);a=s.indexOf('\n');b=s.indexOf('\n',a+1);n=s.substring(0,a);cb=offen[n];
if(!cb)continue;delete offen[n];offenZahl--;j=null;try{j=JSON.parse(s.substring(b+1));}catch(e){}cb(+s.substring(a+1,b),j);}},120);

/* ---- Steckdosen ---- */
/* zustand[ip]: an, watt, da, alt (Gen1), folge (verwirft ueberholte Antworten), laeuft */
function zu(ip){if(!zustand[ip])zustand[ip]={da:null,an:false,folge:0,fehl:0};return zustand[ip];}
function frageEine(s){var ip=s.ip,z=zu(ip),fo;if(z.laeuft)return;z.laeuft=true;z.zeit=jetzt();fo=z.folge;
function da(c,j){z.laeuft=false;if(zustand[ip]!==z||fo!==z.folge)return;
var an=j&&(s.box?j.an:z.alt?j.ison:j.output);
if(c===200&&typeof an==='boolean'){z.da=true;z.fehl=0;z.an=an;z.watt=typeof j.apower==='number'?j.apower:null;}
else if(c===404&&!z.alt&&!s.box){z.alt=true;frageEine(s);return;}
else{z.fehl++;z.grund=c===401?(s.box?'nicht gekoppelt':'Passwort aktiv'):'nicht erreichbar';if(z.fehl>1||z.da===null)z.da=false;}
malSchalter();}
if(s.box)box(ip,'stand',da);else hol('http://'+ip+(z.alt?'/relay/0':'/rpc/Switch.GetStatus?id=0'),da);}
function frage(){for(var i=0;i<D.schalter.length;i++)if(!D.schalter[i].box||jetzt()-(zu(D.schalter[i].ip).zeit||0)>14500)frageEine(D.schalter[i]);}
function schalte(s){var ip=s.ip,z=zu(ip),an=!z.an;if(!z.da||z.wartet)return;z.folge++;z.wartet=true;z.an=an;malSchalter();
function fertig(c){z.wartet=false;z.folge++;z.laeuft=false;
if(c!==200){z.an=!an;meldung('Schalten hat nicht geklappt');setTimeout(function(){meldung('');male();},6000);}malSchalter();if(s.box&&c===200){z.zeit=jetzt()-9000;}else frageEine(s);}
if(s.box)box(ip,an?'an':'aus',fertig);else hol('http://'+ip+(z.alt?'/relay/0?turn='+(an?'on':'off'):'/rpc/Switch.Set?id=0&on='+an),fertig);}
function malSchalter(){var h='',i,s,z;for(i=0;i<D.schalter.length;i++){s=D.schalter[i];z=zu(s.ip);
h+='<div class="kachel'+(i%2?' r':'')+'"><div class="knopf'+(z.da&&z.an?' an':'')+(z.da?'':' weg')+(z.wartet?' wartet':'')+'" data-nr="'+i+'"><div class="rund">'+symbol(s.symbol,z.da&&z.an)+'</div>'+
(z.da?'<div class="pille"><i></i></div>'+(z.an&&z.watt!==null&&z.watt!==undefined?'<div class="watt">'+Math.round(z.watt)+' W</div>':''):'<div class="stat">'+(z.da===null?'…':z.grund)+'</div>')+'<div class="name">'+esc(s.name)+'</div></div></div>';}
setze('schalter',h||'<div class="karte" id="ofuss">Noch keine Schalter. Unter „Einstellungen“ kannst du sie hinzufügen.</div>');}

/* ---- Wetter ---- */
function wtext(c,tag){if(c===0)return tag?['Sonnig','sonne']:['Klar','mond'];if(c===1)return tag?['Meist sonnig','heiter']:['Meist klar','mond'];if(c===2)return ['Leicht bewölkt',tag?'heiter':'wolke'];if(c===3)return ['Bewölkt','wolke'];
if(c===45||c===48)return ['Nebel','nebel'];if(c>=51&&c<=57)return ['Nieselregen','regen'];if(c>=61&&c<=67)return ['Regen','regen'];if(c>=71&&c<=77)return ['Schnee','schnee'];if(c>=80&&c<=82)return ['Schauer','regen'];if(c===85||c===86)return ['Schneeschauer','schnee'];if(c>=95)return ['Gewitter','blitz'];return ['','wolke'];}
function grad(x){return typeof x==='number'?Math.round(x)+'°':'';}
var wFolge=0;
function holWetter(){var n=++wFolge;if(D.ort.lat===null)return;hol('http://api.open-meteo.com/v1/forecast?latitude='+D.ort.lat+'&longitude='+D.ort.lon+'&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4',function(c,j){
if(n!==wFolge)return;if(c===200&&j&&j.current&&j.daily){wetter=j;wetterZeit=jetzt();}else if(jetzt()-wetterZeit>108e5)wetter=null;
malWetter();setTimeout(function(){if(n===wFolge)holWetter();},c===200?9e5:6e4);});}
function malWetter(){var h,t,i,d;if(!wetter){setze('wetter','<div id="ofuss">'+(D.ort.lat===null?'Willkommen! Unter „Einstellungen“ wählst du Ort, Bundesland und Personen.':'Wetter für '+esc(D.ort.name)+' wird geladen…')+'</div>');el('wetter').style.display='block';return;}
t=wtext(wetter.current.weather_code,wetter.current.is_day);d=wetter.daily;
h='<table id="wjetzt"><tr><td style="width:82px">'+bild(t[1],58)+'</td><td class="x">'+t[0]+'<div style="font-size:15px;color:#98a1ac">'+esc(D.ort.name)+'</div></td><td class="g">'+grad(wetter.current.temperature_2m)+'</td></tr></table><table id="wtage"><tr>';
for(i=0;i<d.time.length&&i<4;i++)h+='<td>'+(d.time[i]===heute?'Heute':TAG[teile(nr(d.time[i])).w].substr(0,2))+bild(wtext(d.weather_code[i],1)[1],30)+'<b>'+grad(d.temperature_2m_max[i])+'</b> '+grad(d.temperature_2m_min[i])+'</td>';
setze('wetter',h+'</tr></table>');el('wetter').style.display='block';}
var orte=[];
function sucheOrt(){var t=trim(el('ort').value);if(!t)return;setze('orte','<div class="hin">Suche…</div>');
hol('http://geocoding-api.open-meteo.com/v1/search?count=5&language=de&format=json&name='+encodeURIComponent(t),function(c,j){var i,h='';if(!ein||!el('orte'))return;
orte=c===200&&j&&j.results||[];for(i=0;i<orte.length;i++)h+='<div style="padding-top:8px">'+kn('ortda" data-i="'+i,esc(orte[i].name+(orte[i].admin1?', '+orte[i].admin1:'')))+'</div>';
setze('orte',h||'<div class="hin">'+(c===200?'Nichts gefunden':'Keine Internetverbindung')+'</div>');});}

/* ---- Bedienung ---- */
function finde(n,a){while(n&&n!==document){if(n.getAttribute&&n.getAttribute(a)!==null)return n;n=n.parentNode;}return null;}
el('schalter').onclick=function(e){var n=finde(e.target,'data-nr');if(n)schalte(D.schalter[+n.getAttribute('data-nr')]);};
function blaettern(d){monat+=d;if(monat<1){monat=12;jahr--;}if(monat>12){monat=1;jahr++;}male();}
function zuHeute(){jahr=+heute.substr(0,4);monat=+heute.substr(5,2);}
el('zahn').onclick=function(){if(ein)return;f=null;ein=JSON.parse(JSON.stringify(D));ansicht='ein';malEin();window.scrollTo(0,0);};
el('kal').onclick=function(e){var n=finde(e.target,'data-a'),a,i,k,x,s;if(!n)return;a=n.getAttribute('data-a');i=+n.getAttribute('data-i');
if(a==='tag'){wahl=n.getAttribute('data-d');ansicht='tag';male();window.scrollTo(0,0);}
else if(a==='monat'){ansicht='monat';male();}else if(a==='vor')blaettern(-1);else if(a==='nach')blaettern(1);else if(a==='heute'){zuHeute();male();}
else if(a==='neu')oeffneForm(null,'');
else if(a==='oeffne'){for(k=0;k<D.termine.length;k++)if(D.termine[k].id===i){oeffneForm(D.termine[k],n.getAttribute('data-ab'));break;}}
else if(a==='abbruch')zuTag();else if(a==='wer'){f.k=+n.getAttribute('data-k');malForm();}else if(a==='ganz'){f.ganz=!f.ganz;malForm();}
else if(a==='alarm'){f.alarm=!f.alarm;malForm();}else if(a==='wende'){f.ende=!f.ende;malForm();}else if(a==='speichern')speichern();else if(a==='weg'){f.weg=1;malForm();}else if(a==='wegeins')loesche(false);else if(a==='wegalle')loesche(true);
else if(a==='einab'){ein=null;ansicht='monat';male();}else if(a==='einok')einSpeichern();else if(a==='ortsuche')sucheOrt();
else if(a==='test')App.testalarm();else if(a==='koppeln'){k=trim(el('si'+i).value);x='ks'+i;if(!ipOk(k)){el(x).innerHTML='Bitte zuerst die IP-Adresse eintragen';return;}
if(ein.kop)return;ein.kop=1;s=ein;el(x).innerHTML='Bitte jetzt am Fernseher bestätigen: „Immer zulassen“ und OK';
box(k,'koppeln',function(c){delete s.kop;if(ein!==s||!el(x))return;el(x).innerHTML=c===200?'Gekoppelt. Bitte oben speichern.':c===401?'Am Fernseher nicht bestätigt':'Nicht erreichbar oder nicht bestätigt. Ist USB-Debugging an?';});}
else if(a==='ortda'){x=orte[i];ein.ort={name:x.name,lat:x.latitude,lon:x.longitude};el('ort').value=x.name;setze('orte','<div class="hin">Ausgewählt: '+esc(x.name+(x.admin1?', '+x.admin1:''))+'</div>');}
else if(a==='sich'){s=String(App.sicherungen());x=s?s.split(',').reverse():[];s='';for(k=0;k<x.length;k++)s+='<div style="padding-top:8px">'+kn('sichda" data-s="'+x[k],'Stand vom '+x[k].substr(17,2)+'.'+x[k].substr(14,2)+'.'+x[k].substr(9,4))+'</div>';
setze('sich',s?'<div class="hin">Ersetzt alle aktuellen Termine und Einstellungen.</div>'+s:'<div class="hin">Noch keine Sicherung vorhanden</div>');}
else if(a==='sichda'){if(n.getAttribute('data-ok')!=='1'){n.setAttribute('data-ok','1');n.className='kn rot';n.innerHTML='Wirklich ersetzen?';return;}
x=pruefe(App.sicherung(n.getAttribute('data-s')));if(!x)return hinweis('Diese Sicherung ist beschädigt');s=D;D=x;if(!sichern()){D=s;return;}uebernimm();}
else if(ein){ernte();
if(a==='farbe')ein.pal=ein.pal===i?-1:i;
else if(a==='palw'){ein.personen[ein.pal].farbe=FARBEN[i];ein.pal=-1;}
else if(a==='symb'){x=ein.schalter[i];x.symbol=SYMB[(SYMB.indexOf(x.symbol)+1)%3];}
else if(a==='pneu'){x=ein.naechste++;ein.personen.push({id:x+1000,name:'',farbe:freieFarbe()});ein.pal=-1;}
else if(a==='pweg'){if(ein.personen.length<2)return hinweis('Mindestens eine Person wird gebraucht');for(k=0;k<ein.termine.length;k++)if(ein.termine[k].p===ein.personen[i].id)return hinweis('Für „'+esc(ein.personen[i].name)+'“ gibt es noch Termine. Bitte zuerst löschen oder umtragen.');ein.personen.splice(i,1);ein.pal=-1;}
else if(a==='sneu')ein.schalter.push({name:'',ip:'',symbol:'stecker'});else if(a==='bneu')ein.schalter.push({name:'Mi Box',ip:'',symbol:'tv',box:true});else if(a==='sweg')ein.schalter.splice(i,1);
else if(a==='fean')ein.ferien=ein.ferien===false;else if(a==='ftan')ein.feiertage=ein.feiertage===false;else if(a==='wach')ein.wach=!ein.wach;malEin();}};
window.zurueck=function(){if(ansicht==='form')zuTag();else if(ansicht==='monat')App.beenden();else{ein=null;ansicht='monat';male();}};
function merke(){beruehrt=jetzt();}
document.addEventListener('click',merke,true);document.addEventListener('keyup',merke,true);
function tick(){var x=new Date(),h=heuteIso();setze('uhr',zwei(x.getHours())+':'+zwei(x.getMinutes()));setze('datum',esc(lang(h)));
if(h!==heute){heute=h;if(ansicht==='monat')zuHeute();male();malWetter();planen();ferienWarnung();}
/* Nach drei Minuten Ruhe zurueck zum aktuellen Monat (nicht mitten in einer Eingabe) */
if(jetzt()-beruehrt>18e4&&ansicht!=='form'&&ansicht!=='ein'&&(ansicht!=='monat'||heute.substr(0,7)!==jahr+'-'+zwei(monat))){ansicht='monat';zuHeute();male();}}
window.onresize=male;

/* ---- Start ---- */
var roh=String(App.laden()||'');D=pruefe(roh);
if(!D){D=vorgabe();if(roh)meldung('Die gespeicherten Daten sind beschädigt. Unter „Einstellungen“ kannst du eine Sicherung zurückholen.');
else if(App.sicherungen())meldung('Sicherung gefunden. Hol sie zuerst zurück: Einstellungen → Sicherung zurückholen.');}
App.wach(!!D.wach);heute=heuteIso();zuHeute();ferienWarnung();male();tick();malSchalter();malWetter();holWetter();frage();planen();holFerien();setInterval(holFerien,36e5);
setInterval(tick,1000);setInterval(frage,5000);
})();
