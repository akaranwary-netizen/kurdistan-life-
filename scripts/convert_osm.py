"""Convert an OSM XML map extract into a lightweight local game map."""
import xml.etree.ElementTree as ET, math, json, sys, collections
r=ET.parse(sys.argv[1]).getroot()
origin=(35.560,45.4305)
def coord(n):
    return [round((float(n.get("lon"))-origin[1])*111320*math.cos(math.radians(origin[0])),1),round((origin[0]-float(n.get("lat")))*111320,1)]
nodes={n.get("id"):coord(n) for n in r.findall("node")}
roads=[]; buildings=[]; width={"primary":12,"secondary":10,"tertiary":9,"residential":6,"service":5,"primary_link":7,"secondary_link":6,"trunk":14,"trunk_link":8,"unclassified":7,"living_street":5}
def inside(p):return abs(p[0])<950 and abs(p[1])<870
for w in r.findall("way"):
    t={x.get("k"):x.get("v") for x in w.findall("tag")}
    pts=[nodes[nd.get("ref")] for nd in w.findall("nd") if nd.get("ref") in nodes]
    if len(pts)<2:continue
    h=t.get("highway")
    if h in width and t.get("access") not in ("private","no") and t.get("tunnel")!="yes":
        name=t.get("name:en") or t.get("name") or ("Local street" if h=="residential" else "Service road")
        ku=t.get("name:ckb") or t.get("name") or "شەقامی ناوخۆیی"
        if name==ku and not name.isascii(): name="Local street"
        lanes=t.get("lanes","")
        rw=width[h]
        if lanes.isdigit():rw=max(rw,min(19,int(lanes)*3.3+1.0))
        # retain contiguous parts intersecting playable area, including edge nodes
        part=[]
        for a,b in zip(pts,pts[1:]):
            if (inside(a) or inside(b)) and math.dist(a,b)>0.15:
                if not part:part=[a,b]
                elif part[-1]==a:part.append(b)
                else:
                    if len(part)>1:roads.append([name,ku,h,rw,part])
                    part=[a,b]
            elif part:
                roads.append([name,ku,h,rw,part]);part=[]
        if part:roads.append([name,ku,h,rw,part])
    if "building" in t and len(pts)>=4 and pts[0]==pts[-1] and all(inside(p) for p in pts):
        try: height=float(t.get("height","")) 
        except:
            try:height=3.2*float(t.get("building:levels",""))
            except:height=7 if t["building"]=="yes" else 12
        buildings.append([round(max(3,min(45,height)),1),pts[:-1]])
out={"source":"OpenStreetMap contributors • ODbL","sourceUrl":"https://www.openstreetmap.org/copyright","origin":origin,"bounds":[-950,-870,950,870],"roads":roads,"buildings":buildings}
print(f'{len(roads)} roads, {len(buildings)} mapped footprints')
json.dump(out,open(sys.argv[2],"w"),ensure_ascii=False,separators=(",",":"))
