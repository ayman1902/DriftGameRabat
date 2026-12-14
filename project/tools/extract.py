"""Extract only the geometry and labels used to build the Rabat level."""
import json, osmium as osm
from pathlib import Path
root=Path(__file__).resolve().parents[2]/'output'
def pos(loc):
    return [round((loc.lon+6.835)*92330,1),round((34.02-loc.lat)*110930,1)]
def selected(loc):
    return loc.valid() and -6.903<loc.lon< -6.78 and 33.964<loc.lat<34.069
out=[]
f=osm.FileProcessor(str(root/'morocco.osm.pbf')).with_locations("sparse_file_array").with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(
    osm.filter.KeyFilter('highway','building','natural','water','waterway','leisure','landuse','barrier','historic','bridge','railway'))
for w in f:
    if len(w.nodes)<2 or not selected(w.nodes[0].location):continue
    tags={k:v for k,v in dict(w.tags).items() if k in ['highway','building','natural','water','waterway','leisure','landuse','barrier','historic','bridge','railway','name','name:fr','name:en','building:levels','height','lanes','oneway','junction','tunnel']}
    out.append([tags,[pos(n.location) for n in w.nodes if n.location.valid()]])
print(len(out),'ways')
(root/'rabat.json').write_text(json.dumps(out),encoding='utf8')
