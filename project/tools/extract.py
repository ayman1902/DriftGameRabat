"""Extract only the geometry and labels used to build a Rabat level.

Usage: python extract.py [agdal|yacoub]   (default: yacoub)
Reads output/morocco.osm.pbf and writes output/<district>.json.
"""
import json, sys, osmium as osm
from pathlib import Path
root=Path(__file__).resolve().parents[2]/'output'
# lon_min, lon_max, lat_min, lat_max of the source crop (scenery included).
areas={
    'agdal':(-6.903,-6.78,33.964,34.069),
    'yacoub':(-6.945,-6.82,33.945,34.045),
    'rabat_all':(-6.95,-6.74,33.92,34.07),
}
district=sys.argv[1] if len(sys.argv)>1 else 'yacoub'
west,east,south,north=areas[district]
def pos(loc):
    return [round((loc.lon+6.835)*92330,1),round((34.02-loc.lat)*110930,1)]
def selected(loc):
    return loc.valid() and west<loc.lon<east and south<loc.lat<north
keep=['highway','building','natural','water','waterway','leisure','landuse','barrier','historic','bridge','railway',
      'name','name:fr','name:en','name:ar','building:levels','height','lanes','oneway','junction','tunnel','amenity']
out=[]
f=osm.FileProcessor(str(root/'morocco.osm.pbf')).with_locations("sparse_file_array").with_filter(osm.filter.EntityFilter(osm.osm.WAY)).with_filter(
    osm.filter.KeyFilter('highway','building','natural','water','waterway','leisure','landuse','barrier','historic','bridge','railway'))
for w in f:
    if len(w.nodes)<2 or not selected(w.nodes[0].location):continue
    tags={k:v for k,v in dict(w.tags).items() if k in keep}
    out.append([tags,[pos(n.location) for n in w.nodes if n.location.valid()]])
print(len(out),'ways')
(root/(district if district!='agdal' else 'rabat')).with_suffix('.json').write_text(json.dumps(out),encoding='utf8')
