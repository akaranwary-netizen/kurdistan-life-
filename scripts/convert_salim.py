"""Build the Salim Street district from an OSM extract and Overture GeoJSON.
python scripts/convert_salim.py central.osm overture.geojson
Input OSM and Overture building footprints are ODbL. User photos inform only art."""
import collections, hashlib, json, math, sys, xml.etree.ElementTree as ET
from pathlib import Path
from bisect import bisect_right
from shapely.geometry import shape, Polygon, LineString, Point
from shapely.ops import transform, unary_union
from shapely import make_valid
from shapely.strtree import STRtree
origin=(35.5575,45.4288);bounds=[-720,-495,670,495]
scale=111320*math.cos(math.radians(origin[0]))
out=Path('public/data')
r=ET.parse(sys.argv[1]).getroot()
def coord(lat,lon):return [round((lon-origin[1])*scale,1),round((origin[0]-lat)*111320,1)]
nodes={n.get('id'):coord(float(n.get('lat')),float(n.get('lon'))) for n in r.findall("node")}
def inside(p):return bounds[0]<=p[0]<=bounds[2] and bounds[1]<=p[1]<=bounds[3]
widths={"primary":8.2,"secondary":9,"tertiary":7.6,"residential":5.8,"service":4.5,"primary_link":5,"secondary_link":5.5,"trunk":11,"trunk_link":6,"unclassified":6,"living_street":5}
tunnel_ids={'318903165','318903166','318903167','318903170','318903171','318903172','828824378','828824380'}
surface_ids={'318903162','318903163','318903168','828824367','318903174','828824371','828824375','828824376','828824373','828824374','1496340812','318903175'}
main_ids={'51997135','318903164','301466738','318903169','1530924611'}
roads=[];buildings=[];profiles={};parks=[];paths=[];places=[];groups=['shop','amenity','tourism','office','leisure','healthcare','craft','building']
for e in r:
 t={v.get('k'):v.get('v') for v in e.findall('tag')};ident=e.get('id')
 p=[nodes[ident]] if e.tag=='node' else [nodes[n.get('ref')] for n in e.findall('nd') if n.get('ref') in nodes] if e.tag=='way' else []
 if not p:continue
 cx=sum(v[0] for v in p)/len(p);cz=sum(v[1] for v in p)/len(p)
 if (t.get('name') or t.get('name:ckb')) and 'highway' not in t and any(k in t for k in groups) and inside((cx,cz)):
  g=next(k for k in groups if k in t);places.append(dict(id=f'{e.tag}/{ident}',name=t.get('name') or t['name:ckb'],ckb=t.get('name:ckb'),en=t.get('name:en'),group=g,category=t[g],x=round(cx,1),z=round(cz,1)))
 if e.tag!='way' or len(p)<2:continue
 name=t.get('name:en') or t.get('name') or ('Local street' if t.get('highway')=='residential' else 'Service road')
 ku=t.get('name:ckb') or t.get('name') or 'شەقامی ناوخۆیی'
 if name==ku and not name.isascii():name='Local street'
 h=t.get('highway')
 if h in widths and t.get('access') not in ('private','no') and t.get('tunnel') not in ('building_passage',) and (t.get('tunnel')!='yes' or ident in tunnel_ids):
  rw=widths[h];lanes=t.get('lanes','')
  if lanes.isdigit():rw=max(rw,min(16,int(lanes)*3.15))
  if ident in main_ids:rw=7.4 if ident in ('51997135','318903164') else 9.2
  if ident in tunnel_ids:rw=7.6
  if ident in surface_ids:rw=4.5
  if ident in ('224433271','310057468','318357305','584713854','616806982','800357894','800357895'):rw=min(rw,6.5)
  profile={k:v for k,v in t.items() if k in ('oneway','lanes','width','lane_markings','surface','lit','junction','tunnel','layer','sidewalk','sidewalk:left','sidewalk:right')}
  if profile.get('junction')=='roundabout' and 'oneway' not in profile:profile['oneway']='yes'
  if ident in main_ids|tunnel_ids|surface_ids:
   profile['width']=str(rw);profile['salimClass']='tunnel' if ident in tunnel_ids else 'surface' if ident in surface_ids else 'main'
   profile['lanes']='2' if ident in tunnel_ids or ident in ('51997135','318903164') else '1' if ident in surface_ids else '3'
  part=[]
  for a,b in zip(p,p[1:]):
   if (inside(a) or inside(b)) and math.dist(a,b)>.15:
    if part and part[-1]!=a:roads.append([name,ku,h,rw,part,ident]);part=[]
    if not part:part=[a]
    part.append(b)
   elif part:roads.append([name,ku,h,rw,part,ident]);part=[]
  if part:roads.append([name,ku,h,rw,part,ident])
  profiles[ident]=profile
 if 'building' in t and len(p)>=4 and p[0]==p[-1] and all(inside(v) for v in p):
  try:height=float(t['height']);src='height'
  except:
   try:height=3.2*float(t['building:levels']);src='levels'
   except:height=7 if t['building']=='yes' else 10;src='estimated'
  buildings.append([round(max(3,min(75,height)),1),p[:-1],ident,t['building'],{'heightSource':src,'source':'OpenStreetMap','name':t.get('name:en') or t.get('name'),'floors':max(1,round(height/3.2))}])
 if t.get('leisure') in ('park','garden') and len(p)>=4 and p[0]==p[-1] and all(inside(v) for v in p):parks.append({'id':ident,'name':t.get('name:en') or t.get('name'),'points':p[:-1]})
 if h in ('footway','path') and any(inside(v) for v in p) and len(p)<200:paths.append(p)
# The reference park includes mapped paths, restricted to the actual park polygon.
polys=[Polygon(p['points']).buffer(0) for p in parks]
paths=[p for p in paths if any(g.intersects(LineString(p)) for g in polys)]
# Resample the already attributed regional Terrarium DEM into the new district.
old=json.loads((out/'shari-jwan.json').read_text());a=old['terrain']['axis'];hh=old['terrain']['height'];dx=(origin[1]-old['origin'][1])*111320*math.cos(math.radians(old['origin'][0]));dz=(old['origin'][0]-origin[0])*111320
def ground(x,z):
 x+=dx;z+=dz;i=max(0,min(len(a)-2,bisect_right(a,x)-1));j=max(0,min(len(a)-2,bisect_right(a,z)-1));u=(x-a[i])/(a[i+1]-a[i]);v=(z-a[j])/(a[j+1]-a[j]);return (hh[j][i]*(1-u)+hh[j][i+1]*u)*(1-v)+(hh[j+1][i]*(1-u)+hh[j+1][i+1]*u)*v
ref=ground(0,0);axis=sorted(set(list(range(-8000,-850,150))+list(range(-840,841,14))+list(range(900,8001,150))))
height=[[round(ground(x,z)-ref,1) for x in axis] for z in axis]
# Overture GeoParquet is clipped to our district and deduplicated against OSM.
original=[Polygon(b[1]).buffer(0) for b in buildings];tree=STRtree(original)
road_lines=[LineString(r[4]) for r in roads];road_poly=[l.buffer(max(1.4,r[3]/2-.45),cap_style=2,join_style=2) for l,r in zip(road_lines,roads)];rt=STRtree(road_poly)
raw=json.loads(Path(sys.argv[2]).read_text())['features'];added=[]
def planar(x,y,z=None):return ([(v-origin[1])*scale for v in x],[(origin[0]-v)*111320 for v in y])
def parts(g):
 if g.geom_type=='Polygon':return [g]
 if hasattr(g,'geoms'):return [p for q in g.geoms for p in parts(q)]
 return []
for f in raw:
 p=f['properties'];ident=str(p['id'])
 for i,g in enumerate(parts(make_valid(transform(planar,shape(f['geometry']))))):
  g=g.simplify(.24,preserve_topology=True)
  if g.is_empty or g.area<12 or g.geom_type!='Polygon' or not inside(g.centroid.coords[0]):continue
  a0,b0,a1,b1=g.bounds
  if min(a1-a0,b1-b0)<2 or max(a1-a0,b1-b0)>175:continue
  if any(g.intersection(original[k]).area>min(g.area,original[k].area)*.23 for k in tree.query(g,predicate='intersects')):continue
  overlaps=[road_poly[k] for k in rt.query(g,predicate='intersects')]
  if overlaps and g.intersection(unary_union(overlaps)).area>max(4,g.area*.18):continue
  h=p.get('height');nf=p.get('num_floors');sub=p.get('class') or p.get('subtype') or 'unknown'
  src='height' if h and h>=2.5 else 'floors' if nf and nf>=1 else 'estimated'
  if src=='floors':h=nf*3.15
  if src=='estimated':
   rand=int(hashlib.sha256(ident.encode()).hexdigest()[:8],16)/0xffffffff
   road_near=abs(g.centroid.y-(.31*g.centroid.x+12))<80
   nf=1 if g.area<40 else 2+int(rand>.72) if road_near else (1 if rand<.22 else 2 if rand<.82 else 3)
   if road_near and g.area>150:nf=max(nf,3+int(rand>.74))
   h=nf*3.15+.2
  pts=[[round(x,2),round(z,2)] for x,z in list(g.exterior.coords)[:-1]];holes=[[[round(x,2),round(z,2)] for x,z in list(r.coords)[:-1]] for r in g.interiors if Polygon(r).area>5]
  m={'heightSource':src,'source':'Overture Maps','floors':nf or max(1,round(h/3.15))}
  if holes:m['holes']=holes
  added.append([round(max(2.8,min(float(h),65)),1),pts,ident+(':'+str(i) if i else ''),sub,m])
# Reject duplicate Overture polygons and preserve real mapped park boundaries.
added.sort(key=lambda b:(b[4]['heightSource']=='estimated',-Polygon(b[1]).area,b[2]));polygons=[Polygon(b[1],b[4].get('holes',[])).buffer(0) for b in added];idx=STRtree(polygons);accepted=[];taken=set()
for i,g in enumerate(polygons):
 if any(int(j) in taken and g.intersection(polygons[j]).area>min(g.area,polygons[j].area)*.5 for j in idx.query(g,predicate='intersects')):continue
 accepted.append(added[i]);taken.add(i)
accepted.sort(key=lambda b:b[2])
# Explicitly distinguish references from independently mapped OSM points.
# City Star's tower is mapped but unnamed; the public mall address is opposite the library.
for ident,name,ckb,en,group,category in [('1433036050','City Star Mall','سیتی ستار مۆڵ','City Star Mall','shop','mall')]:
 b=next((b for b in buildings if b[2]==ident),None)
 if b and not any(p['en']==en for p in places):
  g=Polygon(b[1]).centroid;places.append({'id':'reference/'+ident,'name':name,'ckb':ckb,'en':en,'group':group,'category':category,'x':round(g.x,1),'z':round(g.y,1),'source':'user street photographs / mapped tower; approximate entrance'})
# A named road destination on the actual westbound entrance.
places.append({'id':'reference/salim-street','name':'Salim Street','ckb':'شەقامی سالم','en':'Salim Street','group':'road','category':'street','x':544.2,'z':177.5,'source':'OpenStreetMap road centreline'})
data={'district':'salim','source':'OpenStreetMap contributors • ODbL','sourceUrl':'https://www.openstreetmap.org/copyright','origin':origin,'bounds':bounds,'roads':roads,'buildings':buildings,'parks':parks,'parkPaths':paths,'terrain':{'axis':axis,'height':height,'referenceElevation':round(old['terrain']['referenceElevation']+ref,1),'source':'Resampled regional Mapzen / AWS Terrarium DEM','district':'salim'}}
def write(n,d): (out/n).write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
write('salim-map.json',data)
write('salim-buildings.json',{'source':'Overture Maps Foundation','release':'2026-12-16.0','license':'ODbL-1.0','origin':origin,'bounds':bounds,'stats':{'raw':len(raw),'added':len(accepted),'estimatedHeights':sum(b[4]['heightSource']=='estimated' for b in accepted)},'buildings':accepted})
write('salim-streets.json',{'source':'OpenStreetMap contributors','roadProfiles':profiles,'features':[]})
write('salim-places.json',{'source':'OpenStreetMap contributors; separately identified photo references','license':'ODbL 1.0','places':places})
print('roads',len(roads),'OSM buildings',len(buildings),'Overture',len(accepted),'parks',len(parks),'destinations',len(places),'terrain',len(axis))
# Print closest actual footprint to the mapped London shop and relevant candidates.
p=next((p for p in places if 'London' in (p['en'] or '')),None)
if p:
 q=Point(p['x'],p['z'])
 for b in sorted(buildings+accepted,key=lambda b:Polygon(b[1]).distance(q))[:5]:
  g=Polygon(b[1]);print('London',p['x'],p['z'],b[2],g.centroid.coords[:],g.bounds,round(g.distance(q),1))
