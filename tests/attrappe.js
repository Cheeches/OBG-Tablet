/* Ersetzt im Browser die Android-Seite (Haupt.java): Speicher, Steckdosen, Mi Box, Wetter. */
(function(){var q=[];window.__log=[];window.__st={'192.168.178.50':true,'192.168.178.51':false};
function http(u){window.__log.push(u);var m=/^http:\/\/(192[^\/]+)(.*)/.exec(u),ip,p;
if(m){ip=m[1];p=m[2];if(!(ip in __st))return '0\n';
if(ip==='192.168.178.51'){if(p.indexOf('/rpc')===0)return '404\nNot Found';if(p.indexOf('turn=')>0)__st[ip]=p.indexOf('turn=on')>0;return '200\n{"ison":'+__st[ip]+'}';}
if(p.indexOf('Set?id=0&on=')>0){var w=__st[ip];__st[ip]=/on=true$/.test(p);return '200\n{"was_on":'+w+'}';}
return '200\n{"id":0,"output":'+__st[ip]+',"apower":42.3}';}
if(u.indexOf('openholidays')>0)return window.__fer||'0\n';if(u.indexOf('geocoding')>0)return '200\n{"results":[{"name":"Musterstadt","latitude":50,"longitude":9,"admin1":"Beispielland"}]}';
if(u.indexOf('api.open-meteo')>0)return '200\n'+JSON.stringify({current:{temperature_2m:4.6,weather_code:2,is_day:1},daily:{time:[0,1,2,3].map(function(n){var d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}),weather_code:[2,61,3,0],temperature_2m_max:[5.8,5,4,3],temperature_2m_min:[1,0,-1,-2]}});return '0\n';}
window.App={laden:function(){return localStorage.d||''},speichern:function(s){localStorage.d=s;localStorage['kalender-2026-12-28.json']=s;return !window.__voll},
sicherungen:function(){return localStorage['kalender-2026-12-28.json']?'kalender-2026-12-28.json':''},sicherung:function(n){return localStorage[n]||''},ordnername:function(){return '/mnt/sdcard/Familienkalender'},
hol:function(n,u){setTimeout(function(){q.push(n+'\n'+http(u))},60)},box:function(n,ip,b){__log.push('box '+b);setTimeout(function(){var r;if(ip!=='192.168.178.60')r='0\n';else if(b==='koppeln'){__gek=1;r='200\n{"an":true}';}else if(!window.__gek)r='401\n';else if(b==='stand')r='200\n{"an":'+(window.__box!==0)+'}';else{window.__box=b==='an'?1:0;r='200\n{"ok":true}';}q.push(n+'\n'+r)},300)},fertig:function(){return q.shift()||''},wach:function(a){window.__wach=a},beenden:function(){window.__ende=1},wecker:function(l){window.__w=l},testalarm:function(){window.__test=1}};})();
