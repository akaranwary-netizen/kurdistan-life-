"""Derive v0.4 road metadata and street furniture from local OSM XML and
Mapillary map_features responses. No tokens or photographs are written.
Usage: python scripts/convert_street_details.py map.osm feature-dir output.json
Place Mapillary map_features JSON responses named *_features.json in feature-dir.
Mapillary source: https://graph.mapillary.com/map_features (use your own client token).
"""
import collections, json, math, glob, sys, xml.etree.ElementTree as ET
from pathlib import Path
root=ET.parse(sys.argv[1]).getroot()
district=json.loads(Path('public/data/shari-jwan.json').read_text())
origin=district['origin'];bounds=district['bounds']; ids={r[5] for r in district['roads']}
def xy(lon,lat):
    return [round((lon-origin[1])*111320*math.cos(math.radians(origin[0])),1),round((origin[0]-lat)*111320,1)]
def within(p): return bounds[0]<=p[0]<=bounds[2] and bounds[1]<=p[1]<=bounds[3]
allowed=['highway','name','name:en','name:ckb','lanes','lanes:forward','lanes:backward','oneway','width','surface','sidewalk','sidewalk:left','sidewalk:right','lit','junction','maxspeed','lane_markings','covered','bridge','layer','traffic_calming']
profiles={}
for w in root.findall('way'):
    if w.get('id') in ids:
        tag={t.get('k'):t.get('v') for t in w.findall('tag')}
        profiles[w.get('id')]={k:tag[k] for k in allowed if k in tag}
# Keep only recognisable, stable feature classes that can be rendered as original
# geometric objects. Avoid person/vehicle imagery, adverts, security features,
# user IDs, signed image URLs and ephemeral cones.
simple={'object--street-light':'lamp','object--support--utility-pole':'utility',
        'object--trash-can':'bin','object--junction-box':'cabinet','object--manhole':'manhole',
        'object--catch-basin':'drain','marking--discrete--crosswalk-zebra':'crosswalk',
        'construction--flat--crosswalk-plain':'crosswalk','marking--discrete--stop-line':'stopline',
        'marking--discrete--arrow--straight':'arrow-straight','marking--discrete--arrow--left':'arrow-left',
        'marking--discrete--arrow--right':'arrow-right','marking--discrete--arrow--split-right-or-straight':'arrow-split',
        'regulatory--no-entry--g1':'no-entry','regulatory--yield--g1':'yield','regulatory--u-turn--g1':'u-turn',
        'regulatory--pass-on-either-side--g1':'pass-either','warning--road-bump--g1':'bump-sign',
        'warning--pedestrians-crossing--g1':'pedestrian-sign','information--pedestrians-crossing--g1':'pedestrian-sign',
        'warning--traffic-merges-right--g2':'merge-sign','object--traffic-sign--information-parking':'parking-sign'}
features=[]; seen_ids=set(); counts=collections.Counter();raw=0
for path in sorted(glob.glob(str(Path(sys.argv[2])/'*_features.json'))):
    for row in json.load(open(path)).get('data',[]):
        if row['id'] in seen_ids: continue
        seen_ids.add(row['id']);raw+=1
        value=row.get('object_value','');typ=simple.get(value)
        if value.startswith('object--traffic-light--general-upright'):typ='signal'
        if not typ or row.get('geometry',{}).get('type')!='Point':continue
        p=xy(*row['geometry']['coordinates'])
        if not within(p):continue
        # Estimates from several overlapping image sequences can duplicate an
        # object; keep only one point per small radius and feature type.
        radius=3.5 if typ in ('lamp','utility','signal','crosswalk') else 1.6
        if any(f[0]==typ and math.dist(f[1:3],p)<radius for f in features):continue
        features.append([typ,*p,row['id'],'Mapillary']);counts[typ]+=1
# OSM point crossings retain their source separately. Mapillary crosswalks
# nearby will be deduplicated again at render time.
for n in root.findall('node'):
    t={a.get('k'):a.get('v') for a in n.findall('tag')}
    typ={'crossing':'crosswalk','traffic_signals':'signal','street_lamp':'lamp'}.get(t.get('highway'))
    if not typ:continue
    p=xy(float(n.get('lon')),float(n.get('lat')))
    if within(p) and not any(f[0]==typ and math.dist(f[1:3],p)<5 for f in features):
        features.append([typ,*p,n.get('id'),'OpenStreetMap']);counts[typ]+=1
out={'source':'OpenStreetMap contributors and Mapillary (2026-12-28)','sourceUrls':['https://www.openstreetmap.org/copyright','https://www.mapillary.com/'],'databaseLicense':'ODbL-1.0','rawUniqueMapillaryFeatureCount':raw,'roadProfiles':profiles,'features':features,'counts':dict(counts)}
Path(sys.argv[3]).write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
print('Road profiles:',len(profiles),'Unique raw Mapillary detections:',raw,'Selected point features:',len(features),dict(counts))
