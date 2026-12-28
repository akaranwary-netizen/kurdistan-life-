"""Convert a clipped Overture Buildings GeoJSON release to local game metres.

Download with:
 overturemaps download --release 2026-12-16.0 --bbox=45.3999091,35.5668557,45.4123889,35.5767371 --type=building -f geojson -o buildings.geojson
Requires shapely. Retains the original OSM footprints and landmark.
"""
import argparse, collections, hashlib, json, math
from pathlib import Path
from shapely.geometry import shape, Polygon, LineString, Point
from shapely.ops import transform, unary_union
from shapely import make_valid
from shapely.strtree import STRtree

ap=argparse.ArgumentParser()
ap.add_argument('geojson')
ap.add_argument('--release',default='2026-12-16.0')
ap.add_argument('--map',default='public/data/shari-jwan.json')
ap.add_argument('--output',default='public/data/overture-buildings.json')
args=ap.parse_args()
d=json.loads(Path(args.map).read_text())
details=json.loads(Path(args.map).with_name('street-details.json').read_text())
lat,lon=d['origin'];scale=111320*math.cos(math.radians(lat))
bounds=d['bounds'];original=[Polygon(b[1]).buffer(0) for b in d['buildings']]
original.append(Polygon(d['landmark']['footprint']).buffer(0))
tree=STRtree(original)
road_lines=[];roads=[]
for name,ku,typ,w,pts,id in d['roads']:
    profile=details['roadProfiles'].get(id,{})
    try:
        explicit=float(profile.get('width',''))
        if 3<=explicit<=22:w=explicit
    except (TypeError,ValueError):
        if profile.get('lanes','').isdigit():w=max(w,min(5,int(profile['lanes']))*3.15)
    line=LineString(pts)
    road_lines.append(line)
    roads.append(line.buffer(max(1.4,w/2-.5),cap_style=2,join_style=2))
road_tree=STRtree(roads);line_tree=STRtree(road_lines)
raw=json.loads(Path(args.geojson).read_text())['features'];out=[];counts=collections.Counter()
def planar(x,y,z=None):
    return ([(v-lon)*scale for v in x],[(lat-v)*111320 for v in y])
def rnd(id):return int(hashlib.sha256(id.encode()).hexdigest()[:8],16)/0xffffffff
def parts(g):
    if g.geom_type=='Polygon':return [g]
    if hasattr(g,'geoms'):return [p for child in g.geoms for p in parts(child)]
    return []
for feat in raw:
    p=feat['properties']; ident=p['id']
    geom=make_valid(transform(planar,shape(feat['geometry'])))
    for idx,poly in enumerate(parts(geom)):
        poly=poly.simplify(.22,preserve_topology=True)
        if poly.is_empty or poly.area<10 or poly.geom_type!='Polygon':counts['small_or_invalid']+=1;continue
        cx,cz=poly.centroid.coords[0];xmin,zmin,xmax,zmax=poly.bounds
        if not (bounds[0]<=cx<=bounds[2] and bounds[1]<=cz<=bounds[3]):counts['outside']+=1;continue
        if xmax-xmin<2 or zmax-zmin<2 or xmax-xmin>170 or zmax-zmin>170:counts['size']+=1;continue
        # Preserve surveyed OSM and hand-modelled tower rather than duplicate.
        if any(poly.intersection(original[i]).area>min(poly.area,original[i].area)*.22 for i in tree.query(poly,predicate='intersects')):
            counts['overlaps_osm']+=1;continue
        # Avoid satellite roofprints that obstruct an already mapped travel lane.
        intersect=[roads[i] for i in road_tree.query(poly,predicate='intersects')]
        if intersect and (poly.intersection(unary_union(intersect)).area>max(3,poly.area*.16) or any(poly.intersects(road_lines[i].buffer(.65)) for i in line_tree.query(poly.buffer(.65),predicate='intersects'))):
            counts['road_conflict']+=1;continue
        # Height estimates are explicit; don't mistake missing heights for measured values.
        h=p.get('height');nf=p.get('num_floors');sub=p.get('class') or p.get('subtype') or 'unknown'
        known='height' if h and h>=2.5 else 'floors' if nf and nf>=1 else 'estimated'
        if known=='floors':h=nf*3.05
        if known=='estimated':
            r=rnd(ident);area=poly.area
            nf=1 if area<45 or r<.25 else 2 if area<180 or r<.78 else 3
            if sub in ('commercial','office','medical','education','school'):nf=max(2,nf)
            if sub in ('garage','shed','industrial','warehouse'):nf=1
            h=nf*3.05 + .25
        h=round(max(2.8,min(float(h),65)),1)
        # A footprint is a map outline; courtyard interiors are retained as holes.
        pts=[[round(x,2),round(z,2)] for x,z in list(poly.exterior.coords)[:-1]]
        holes=[[[round(x,2),round(z,2)] for x,z in list(r.coords)[:-1]] for r in poly.interiors if Polygon(r).area>5]
        src=p.get('sources') or []
        source=src[0].get('dataset','Overture') if src else 'Overture'
        # Building parts/paint attributes stay distinct from inferred appearance.
        meta={'heightSource':known,'source':source,'floors':nf or max(1,round(h/3.05))}
        if holes:meta['holes']=holes
        for k in ('roof_shape','roof_color','facade_color','facade_material'):
            if p.get(k):meta[k]=p[k]
        out.append([h,pts,ident+(':'+str(idx) if idx else ''),sub,meta])
        counts[known]+=1
# Avoid overlaps between source polygon fragments (touching is fine).
seen=[];out.sort(key=lambda b:(b[4]['heightSource']=='estimated',-Polygon(b[1]).area,b[2]))
from shapely.geometry import box
accepted=[]
# Input is conflated upstream; still reject obvious duplicated shapes.
polys=[Polygon(b[1],b[4].get('holes',[])) for b in out];idx=STRtree(polys);taken=set()
for i,b in enumerate(out):
    g=polys[i]
    if any(int(j) in taken and g.intersection(polys[j]).area>min(g.area,polys[j].area)*.5 for j in idx.query(g,predicate='intersects')):
        counts['duplicate']+=1;continue
    accepted.append(b);taken.add(i)
accepted.sort(key=lambda b:b[2])
stats={'raw':len(raw),'added':len(accepted),'estimatedHeights':sum(b[4]['heightSource']=='estimated' for b in accepted),'metadataHeights':sum(b[4]['heightSource']!='estimated' for b in accepted),'excluded':dict(counts)}
Path(args.output).write_text(json.dumps({'source':'Overture Maps Foundation (Buildings)','release':args.release,'license':'ODbL-1.0','origin':d['origin'],'bounds':bounds,'stats':stats,'buildings':accepted},separators=(',',':'))+'\n')
print(json.dumps(stats,indent=2))
