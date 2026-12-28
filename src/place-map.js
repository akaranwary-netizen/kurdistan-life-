import {categories,categoryOf,placeName,placeColor,matches} from './places.js';

// The overview is north-up, in the same local metre coordinates as the game.
export function drawOverview(canvas,city,player,places,selected,lang){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,[x0,z0,x1,z1]=city.bounds,scale=Math.min((w-32)/(x1-x0),(h-32)/(z1-z0)),ox=(w-(x1-x0)*scale)/2,oz=(h-(z1-z0)*scale)/2;
 const to=(x,z)=>[ox+(x-x0)*scale,oz+(z-z0)*scale];
 c.fillStyle='#152720';c.fillRect(0,0,w,h);c.fillStyle='#22382e';c.fillRect(ox,oz,(x1-x0)*scale,(z1-z0)*scale);
 c.save();c.beginPath();c.rect(ox,oz,(x1-x0)*scale,(z1-z0)*scale);c.clip();c.fillStyle='#36483d';
 for(const b of city.mapBuildings){if(b.pts){c.beginPath();c.moveTo(...to(...b.pts[0]));b.pts.slice(1).forEach(p=>c.lineTo(...to(...p)));c.closePath();c.fill()}else{const [x,y]=to(b.minX,b.minZ);c.fillRect(x,y,(b.maxX-b.minX)*scale,(b.maxZ-b.minZ)*scale)}}
 c.lineCap='round';c.lineJoin='round';
 for(const s of city.segments){c.strokeStyle=s.big?'#91a492':'#586e60';c.lineWidth=Math.max(s.big?1.8:.9,s.w*scale);c.beginPath();c.moveTo(...to(...s.a));c.lineTo(...to(...s.b));c.stroke()}
 const pins=[];
 for(const p of places){const [x,y]=to(p.x,p.z);pins.push({p,x,y});c.fillStyle=placeColor(p);c.beginPath();c.arc(x,y,2.6,0,Math.PI*2);c.fill()}
 if(city.data.landmark){const l=city.data.landmark,[x,y]=to(l.x,l.z);c.fillStyle='#f1d36e';c.strokeStyle='#152720';c.lineWidth=2;c.beginPath();c.arc(x,y,5.5,0,Math.PI*2);c.fill();c.stroke();c.font='bold 11px system-ui';c.textAlign='left';c.textBaseline='bottom';c.strokeStyle='#152720';c.lineWidth=3;c.strokeText(lang==='ckb'?'شاری جوان':'Grand Millennium',Math.min(x+8,w-112),y-4);c.fillText(lang==='ckb'?'شاری جوان':'Grand Millennium',Math.min(x+8,w-112),y-4)}
 if(player){const [x,y]=to(player.x,player.z);c.fillStyle='#fff';c.strokeStyle='#182e24';c.lineWidth=2;c.save();c.translate(x,y);c.rotate(player.h);c.beginPath();c.moveTo(0,-8);c.lineTo(5,5);c.lineTo(-5,5);c.closePath();c.fill();c.stroke();c.restore()}
 if(selected){const [x,y]=to(selected.x,selected.z);c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.stroke();c.fillStyle=placeColor(selected);c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill()}
 c.restore();c.font='bold 11px system-ui';c.textAlign='right';c.fillStyle='#b8c9be';c.fillText('N ↑',w-12,14);return pins;
}

export function initPlaceMap({city: getCity,player:getPlayer,lang:getLang,onNavigate,onOpen,onClose,isJob}){
 const $=id=>document.getElementById(id),panel=$('placesPanel'),input=$('placeSearch'),filter=$('placeFilter'),list=$('placesList'),canvas=$('placesMap');let selected=null,pins=[],visible=[];
 const strings={
 en:{title:'Sulaymaniyah places',search:'Search Kurdish or English names…',all:'All categories',results:'mapped locations',empty:'No matching places',choose:'Select a place on the map or in the list.',go:'Navigate',close:'Back to driving',approx:'Approximate 3D appearance; position from OSM.',road:'GPS stops at the nearest reachable road.',replace:'Starting GPS replaces the current delivery.',status:'Mapped location'},
 ckb:{title:'شوێنەکانی سلێمانی',search:'گەڕان بە ناوی کوردی یان ئینگلیزی…',all:'هەموو بەشەکان',results:'شوێنی تۆمارکراو',empty:'هیچ شوێنێک نەدۆزرایەوە',choose:'شوێنێک لە نەخشە یان لیستەکە هەڵبژێرە.',go:'ڕێنمایی ڕێگا',close:'گەڕانەوە بۆ شۆفێری',approx:'دیمەنی سێ ڕەهەندی خەمڵێنراوە؛ شوێن لە OSM.',road:'ڕێنمایی تا نزیکترین ڕێگای بەردەستە.',replace:'دەستپێکردنی ڕێنمایی ئەرکی گەیاندن دەوەشێنێتەوە.',status:'شوێنی تۆمارکراو'}};
 const tr=k=>strings[getLang()][k];
 function refreshSelection(){const l=getLang();$('placeChoiceName').textContent=selected?placeName(selected,l):tr('choose');$('placeChoiceName').dir='auto';$('placeChoiceInfo').textContent=selected?tr('approx')+' '+tr('road')+(isJob()?' '+tr('replace'):''):'';
  $('navigatePlace').disabled=!selected;$('navigatePlace').textContent=tr('go');
  for(const row of list.children)row.classList.toggle('selected',row.dataset.id===selected?.id);
  draw();
 }
 function draw(){if(panel.hidden||!getCity())return;pins=drawOverview(canvas,getCity(),getPlayer(),visible,selected,getLang())}
 function render(){const city=getCity();if(!city)return;const lang=getLang(),pl=getPlayer(),q=input.value,f=filter.value||'all';
  visible=city.places.filter(p=>(f==='all'||categoryOf(p)===f)&&matches(p,q)).sort((a,b)=>Math.hypot(a.x-pl.x,a.z-pl.z)-Math.hypot(b.x-pl.x,b.z-pl.z)||a.id.localeCompare(b.id));
  $('placeCount').textContent=visible.length+' / '+city.places.length+' '+tr('results');list.replaceChildren();
  if(selected&&!visible.includes(selected))selected=null;
  for(const p of visible){const row=document.createElement('button'),dot=document.createElement('i'),text=document.createElement('span'),name=document.createElement('strong'),meta=document.createElement('small'),arrow=document.createElement('span');row.type='button';row.className='place-row';row.dataset.id=p.id;dot.className='poi-dot';dot.style.background=placeColor(p);name.dir='auto';name.textContent=placeName(p,lang);meta.textContent=categories[categoryOf(p)][lang]+' · '+Math.round(Math.hypot(p.x-pl.x,p.z-pl.z))+' m';text.append(name,meta);arrow.textContent='›';arrow.className='place-arrow';row.append(dot,text,arrow);row.onclick=()=>{selected=p;refreshSelection()};list.append(row)}
  if(!visible.length){const e=document.createElement('p');e.className='places-empty';e.textContent=tr('empty');list.append(e)}
  refreshSelection();
 }
 function localize(){const old=filter.value||'all';$('placesTitle').textContent=tr('title');input.placeholder=tr('search');input.setAttribute('aria-label',tr('search'));$('closePlaces').textContent=tr('close');filter.replaceChildren();for(const [k,label] of [['all',tr('all')],...Object.entries(categories).map(([k,v])=>[k,v[getLang()]])]){const o=document.createElement('option');o.value=k;o.textContent=label;filter.append(o)}filter.value=old;if(!panel.hidden)render()}
 function open(){if(!getCity())return;onOpen();panel.hidden=false;input.value='';filter.value='all';selected=null;localize();list.scrollTop=0}
 function close(){if(panel.hidden)return;panel.hidden=true;input.blur();onClose()}
 $('placesBtn').onclick=open;$('closePlaces').onclick=close;input.oninput=render;filter.onchange=render;
 canvas.onclick=e=>{const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;let best=null,d=Infinity;for(const pin of pins){const n=Math.hypot(pin.x-x,pin.y-y);if(n<d){d=n;best=pin}}if(best&&d<18){selected=best.p;refreshSelection();list.querySelector('.selected')?.scrollIntoView({block:'nearest'})}};
 $('navigatePlace').onclick=()=>{if(selected&&onNavigate(selected))close()};
 return {open,close,localize,draw,get opened(){return !panel.hidden}};
}
