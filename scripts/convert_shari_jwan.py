"""Make a local OSM + Terrarium DEM district. Usage:
python scripts/convert_shari_jwan.py extract.osm tile-directory output.json
Tiles: https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png
for x=2563..2565 and y=1613..1615, stored as x-y.png. Pillow required."""
import xml.etree.ElementTree as ET, math, json, sys
from pathlib import Path
from PIL import Image
r=ET.parse(sys.argv[1]).getroot()
origin=(35.5717964,45.4062042)
bounds=[-570,-550,560,550]
def coord(n):
    return [round((float(n.get("lon"))-origin[1])*111320*math.cos(math.radians(origin[0])),1),round((origin[0]-float(n.get("lat")))*111320,1)]
nodes={n.get("id"):coord(n) for n in r.findall("node")}
roads=[]; buildings=[]; landmark=None; site=[]
width={"primary":12,"secondary":10,"tertiary":9,"residential":6,"service":5,"primary_link":7,"secondary_link":6,"trunk":14,"trunk_link":8,"unclassified":7,"living_street":5}
def inside(p):return bounds[0]<=p[0]<=bounds[2] and bounds[1]<=p[1]<=bounds[3]
translations={'شەقامی قاسملو':'Qasimlo Street','شەقامی پیرەمەگروون ١١':'11 Piramagrun Street','شەقامی تەوار ٤٥':'45 Tawar Street','شەقامی شیخ سەعیدی پیران ٤٢':'42 Sheikh Saeed Piran Street','شەقامی جەمال عیرفان ٣٩':'39 Jamal Erfan Street'}
for w in r.findall("way"):
    t={x.get("k"):x.get("v") for x in w.findall("tag")}
    pts=[nodes[nd.get("ref")] for nd in w.findall("nd") if nd.get("ref") in nodes]
    if len(pts)<2:continue
    h=t.get("highway")
    if h in width and t.get("access") not in ("private","no") and t.get("tunnel")!="yes":
        name=t.get("name:en") or t.get("name") or ("Local street" if h=="residential" else "Service road")
        ku=t.get("name:ckb") or t.get("name") or "شەقامی ناوخۆیی"
        if name==ku and not name.isascii():name=translations.get(name,"Local street")
        rw=width[h]; lanes=t.get("lanes","")
        if lanes.isdigit():rw=max(rw,min(19,int(lanes)*3.3+1.0))
        part=[]
        for a,b in zip(pts,pts[1:]):
            if (inside(a) or inside(b)) and math.dist(a,b)>.15:
                if not part:part=[a,b]
                elif part[-1]==a:part.append(b)
                else:
                    if len(part)>1:roads.append([name,ku,h,rw,part,w.get('id')])
                    part=[a,b]
            elif part:
                roads.append([name,ku,h,rw,part,w.get('id')]);part=[]
        if part:roads.append([name,ku,h,rw,part,w.get('id')])
    if "building" in t and len(pts)>=4 and pts[0]==pts[-1] and all(inside(p) for p in pts):
        if w.get('id')=='1560144729':
            x=sum(p[0] for p in pts[:-1])/len(pts[:-1]); z=sum(p[1] for p in pts[:-1])/len(pts[:-1])
            landmark={"name":"Grand Millennium Sulaimani","nameCkb":"شاری جوان","x":round(x,1),"z":round(z,1),"height":150,"footprint":pts[:-1],"osmId":w.get('id')}
            continue
        try: height=float(t.get("height",""))
        except:
            try:height=3.3*float(t.get("building:levels",""))
            except:height=7 if t["building"]=="yes" else 11
        buildings.append([round(max(3,min(50,height)),1),pts[:-1],w.get('id'),t['building']])
    if t.get('leisure')=='pitch' and t.get('sport')=='tennis' and all(inside(p) for p in pts):site.append([t['sport'],pts[:-1]])
assert landmark
# Elevation grid: dense on the driveable hill, coarse outdoors. Each value is
# interpolated from the public 12/256px Terrarium elevation tiles.
tiles={}
for x in range(2563,2566):
    for y in range(1613,1616):
        tiles[x,y]=Image.open(Path(sys.argv[2])/f'{x}-{y}.png').convert('RGB')
def elevation(x,z):
    lat=origin[0]-z/111320
    lon=origin[1]+x/(111320*math.cos(math.radians(origin[0])))
    n=2**12*256
    gx=(lon+180)/360*n-.5; gy=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n-.5
    px,py=math.floor(gx),math.floor(gy); fx,fy=gx-px,gy-py
    def sample(a,b):
        R,G,B=tiles[a//256,b//256].getpixel((a%256,b%256))
        return R*256+G+B/256-32768
    return (sample(px,py)*(1-fx)+sample(px+1,py)*fx)*(1-fy)+(sample(px,py+1)*(1-fx)+sample(px+1,py+1)*fx)*fy
axis=sorted(set(list(range(-8000,-700,120))+list(range(-700,701,14))+list(range(760,8001,120))))
ref=elevation(landmark['x'],landmark['z'])
heights=[[round(elevation(x,z)-ref,1) for x in axis] for z in axis]
out={"source":"OpenStreetMap contributors • ODbL","sourceUrl":"https://www.openstreetmap.org/copyright","sourceExtract":"https://api.openstreetmap.org/api/0.6/map?bbox=45.3995,35.5663,45.413,35.5773","origin":origin,"bounds":bounds,"roads":roads,"buildings":buildings,"landmark":landmark,"site":site,"terrain":{"axis":axis,"height":heights,"referenceElevation":round(ref,1),"source":"Mapzen/AWS terrain tiles (Terrarium)"}}
json.dump(out,open(sys.argv[3],"w"),ensure_ascii=False,separators=(",",":"))
print(f"{len(roads)} roads, {len(buildings)} mapped footprints, {len(axis)}x{len(axis)} elevation grid, tower: {landmark}, reference elevation {ref:.1f}m")
