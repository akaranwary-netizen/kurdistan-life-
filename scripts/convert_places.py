"""Extract named OSM destinations within the current playable bounds (ODbL)."""
import argparse
import json
import math
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("osm")
parser.add_argument("--map", default="public/data/shari-jwan.json")
parser.add_argument("--output", default="public/data/places.json")
args = parser.parse_args()
r = ET.parse(args.osm).getroot()
d = json.loads(Path(args.map).read_text())
lat, lon = d["origin"]
bounds = d["bounds"]
nodes = {n.get("id"): (float(n.get("lon")), float(n.get("lat"))) for n in r.findall("node")}
ways = {w.get("id"): [nodes[n.get("ref")] for n in w.findall("nd") if n.get("ref") in nodes] for w in r.findall("way")}
groups = ["shop", "amenity", "tourism", "office", "leisure", "healthcare", "craft", "building"]
places = []
for e in r:
    t = {v.get("k"): v.get("v") for v in e.findall("tag")}
    if not (t.get("name") or t.get("name:ckb")) or "highway" in t or not any(k in t for k in groups):
        continue
    p = [nodes[e.get("id")]] if e.tag == "node" else ways.get(e.get("id"), []) if e.tag == "way" else []
    if not p:
        continue
    x = (sum(x for x, y in p)/len(p)-lon) * 111320 * math.cos(math.radians(lat))
    z = (lat-sum(y for x, y in p)/len(p)) * 111320
    if not (bounds[0] <= x <= bounds[2] and bounds[1] <= z <= bounds[3]):
        continue
    g = next(k for k in groups if k in t)
    places.append(dict(id=f"{e.tag}/{e.get('id')}", name=t.get("name") or t["name:ckb"],
                       ckb=t.get("name:ckb"), en=t.get("name:en"), group=g, category=t[g],
                       x=round(x, 1), z=round(z, 1)))
Path(args.output).write_text(json.dumps(dict(source="OpenStreetMap contributors", license="ODbL 1.0", places=places), ensure_ascii=False, separators=(",", ":"))+"\n")
print(len(places), Counter(p["group"] for p in places), sum(bool(p["ckb"]) for p in places))
