function clientTourSnapshot(t= tour()) {
  const stops=t.stops.filter(s=>dateKey(s.date)!==null&&s.venueId).slice().sort((a,b)=>dateKey(a.date)-dateKey(b.date));
  return {version:1,name:t.name === "On The Record May - July Tour" ? "On The Record 2027 Tour" : t.name,created:new Date().toISOString(),stops:stops.map((s,i)=>{
    const v=state.venues.find(v=>v.id===s.venueId),info=t.stopInformation?.[s.id],suggestion=v&&tourSuggestionFor(v,t);
    if(!v)return null;
    // Explicit allowlist: never include contacts, notes, deals, spaces or workspace data.
    return {name:v.name,town:v.town||v.region||'',date:s.date,lat:hasLocation(v)?v.lat:null,lng:hasLocation(v)?v.lng:null,colour:info?.colour||tourStatusColour(suggestion?.status||'suggested',t),status:TOUR_STATUSES[info?.bookingStatus||suggestion?.status]?.label||'',route:i<stops.length-1?t.journeyRoutes?.[journeyKey(s,stops[i+1])]!==false:false};
  }).filter(Boolean)};
}
function createClientVersion(){
  const snapshot=clientTourSnapshot();
  if(!snapshot.stops.length)return toast('Add dated tour stops before creating a client version.');
  const bytes=new TextEncoder().encode(JSON.stringify(snapshot));
  const encoded=btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''));
  const url=new URL('client.html',location.href);url.search='';url.hash='tour='+encodeURIComponent(encoded);
  modal('Client version · '+snapshot.name,`<p>A read-only snapshot of this tour’s dated schedule and map. Includes only venue names, towns, dates, booking status, balloon colours and routes.</p><p>Contact details, notes, deals, performance spaces, workspace information and all other venues are excluded. Anyone with this link can view the snapshot. Later edits won’t change it; create a fresh link after updating the tour.</p><label class="form-label" for="clientTourLink">Client link</label><textarea id="clientTourLink" readonly rows="4"></textarea><div class="form-actions"><button class="primary" id="copyClientTour">Copy client link</button><a class="outline" id="openClientTour" target="_blank" rel="noopener noreferrer">Open client version</a></div><p id="clientShareStatus" role="status"></p>`);
  $('#clientTourLink').value=url.href;$('#openClientTour').href=url.href;
  $('#copyClientTour').onclick=async()=>{try{await navigator.clipboard.writeText(url.href);$('#clientShareStatus').textContent='Client link copied.';}catch{$('#clientTourLink').select();$('#clientShareStatus').textContent='Select and copy the link above.';}};
}
const clientShareRenderTour=renderTour;
renderTour=function(){clientShareRenderTour();if(!$('#createClientVersion')){const b=document.createElement('button');b.id='createClientVersion';b.className='outline';b.textContent='Create client version';$('#importItinerary').after(b);b.onclick=createClientVersion;}};
renderTour();
