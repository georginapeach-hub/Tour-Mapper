'use strict';
const textEscape=v=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function clientDate(value){const m=/^(\d{2})\/(\d{2})\/(\d{2})$/.exec(value);if(!m)return null;const date=new Date(Date.UTC(2000+Number(m[3]),Number(m[2])-1,Number(m[1])));return date.getUTCDate()===Number(m[1])&&date.getUTCMonth()===Number(m[2])-1?date:null;}
(async()=>{
 try{
  const encoded=new URLSearchParams(location.hash.slice(1)).get('tour');if(!encoded)throw Error('This client link has no tour attached. Ask for a new client link.');
  if(encoded.length>500000)throw Error('This client tour is too large.');
  const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))));
  if(data.version!==1||typeof data.name!=='string'||!Array.isArray(data.stops)||data.stops.length>1000)throw Error('This client link is not a valid tour.');
  const stops=data.stops;if(stops.some(s=>typeof s.name!=='string'||!clientDate(s.date)))throw Error('This tour contains invalid dates. Ask for a new link.');
  const displayName = data.name === 'On The Record May - July Tour' ? 'On The Record 2027 Tour' : data.name;
  document.title=displayName+' · Tour Mapper';document.querySelector('#tourTitle').textContent=displayName;
  document.querySelector('#snapshotDate').textContent='Read-only tour snapshot · '+new Date(data.created).toLocaleDateString('en-GB');
  const map=L.map('clientMap').setView([54.4,-3.1],6);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}).addTo(map);
  const routeLayer=L.layerGroup().addTo(map);
  let routesVisible=true;
  const routeButtons=[...document.querySelectorAll('[data-client-routes]')];
  routeButtons.forEach(button=>button.onclick=()=>{
    routesVisible=!routesVisible;
    if(routesVisible)routeLayer.addTo(map);else map.removeLayer(routeLayer);
    routeButtons.forEach(b=>{b.textContent=routesVisible?'Hide driving routes':'Show driving routes';b.setAttribute('aria-pressed',String(routesVisible));});
  });
  const markers=[],points=[],valid=s=>Number.isFinite(s.lat)&&Number.isFinite(s.lng)&&Math.abs(s.lat)<=90&&Math.abs(s.lng)<=180;
  const fit=()=>{if(points.length)map.fitBounds(points,{padding:[40,40],maxZoom:12});};document.querySelector('#fitClient').onclick=fit;
  for(let i=0;i<stops.length;i++){
   const s=stops[i],date=clientDate(s.date),day=['Sun','Mon','Tues','Weds','Thurs','Fri','Sat'][date.getUTCDay()],row=document.createElement('div');row.className='client-stop';
   if(i&&date-clientDate(stops[i-1].date)>7*86400000)row.classList.add('client-gap');
   row.innerHTML=`<button aria-label="Show stop ${i+1} on map" ${valid(s)?'':'disabled'}>${i+1}</button><span>${textEscape(s.date)}</span><span>${day}</span><div><strong>${textEscape(s.name)}</strong><small>${textEscape(s.town)}${s.status?' · '+textEscape(s.status):''}</small></div>`;
   document.querySelector('#clientSchedule').appendChild(row);
   if(!valid(s))continue;
   const colour=/^#[0-9a-f]{6}$/i.test(s.colour)?s.colour:'#008cff';points.push([s.lat,s.lng]);
   markers[i]=L.marker([s.lat,s.lng],{icon:L.divIcon({className:'client-pin',html:`<span style="--colour:${colour}"><b>${i+1}</b></span>`,iconSize:[30,36],iconAnchor:[15,36]})}).addTo(map).bindPopup(`<strong>${textEscape(s.name)}</strong><br>${textEscape(s.town)}<br>${day} ${textEscape(s.date)}${s.status?'<br>'+textEscape(s.status):''}`);
   row.querySelector('button').onclick=()=>{map.setView([s.lat,s.lng],15);markers[i].openPopup();};
  }fit();
  let failed=false;
  for(let i=1;i<stops.length;i++){
   const a=stops[i-1],b=stops[i];if(a.route===false||!valid(a)||!valid(b))continue;
   try{const r=await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error();const route=await r.json();if(route.code!=='Ok'||!route.routes?.[0])throw Error();L.geoJSON(route.routes[0].geometry,{style:{color:'#872f40',weight:4,opacity:.85}}).addTo(routeLayer);}
   catch{failed=true;L.polyline([[a.lat,a.lng],[b.lat,b.lng]],{color:'#872f40',weight:3,dashArray:'6 8'}).addTo(routeLayer);}
  }
  if(failed)document.querySelector('#clientError').textContent='Some road routes are unavailable. Dashed lines show connections only.';
 }catch(e){document.querySelector('#clientError').textContent=e.message||'This tour could not load.';}
})();
