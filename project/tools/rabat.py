"""Rebuild the offline Rabat level from a cropped Geofabrik extract.

Usage: python rabat.py [yacoub|agdal]   (default: yacoub)
Run extract.py for the same district first. Writes src/rabat.json.
"""
import json,math,random,sys
from pathlib import Path
import shapely as sh
from shapely.ops import polygonize,linemerge,unary_union
from shapely.geometry import Point,Polygon,box,LineString
import networkx as nx
random.seed(807)
project=Path(__file__).resolve().parents[1]
# Each district: source extract, playable bounds, cruise-loop waypoints,
# named destinations (label, road-name hint, x, z), Drift Park lot centre,
# scenery box and the (compressed) airport position.
DISTRICTS={
 'agdal':dict(source='rabat.json',label='Agdal',bounds=[-3010,1290,-240,4120],
   loop=[(-1230,2560),(-1530,1888),(-1985,2390),(-2170,3150),(-1530,3700),(-815,3100),(-1230,2560)],
   places=[('Fal Ould Oumeir','Oumeir',-1230,2560),('Av. de France','France',-930,2350),('Ibn Sina','Ibn Sina',-1505,2150),
           ('Nations Unies','Nations Unies',-1144,3327),('Hassan II','Hassan II',-2270,2410),('Ibn Rochd','Ibn Rochd',-1880,3432)],
   lot=(-950,3880),entrance=(-1013.8,3740.3),scenery=(-5700,-1300,2450,5970),airport=(3550,-2110),hero='Oumeir'),
 'yacoub':dict(source='yacoub.json',label='Yacoub El Mansour',bounds=[-5400,1150,-2600,4300],
   loop=[(-3020,1420),(-3700,2200),(-4560,3140),(-3900,3300),(-3350,3330),(-3000,2400),(-3020,1420)],
   places=[('Corniche','Assayeh',-3330,1830),('Plage Yacoub','Assayeh',-4420,2950),('Al Kifah','Al Kifah',-4150,3260),
           ('Assalam','Assalam',-3800,2550),('El Massira','Massira',-3600,3000),('Hassan II','Hassan II',-3100,2600)],
   lot=None,entrance=None,scenery=(-7400,-300,-700,6600),airport=(-700,5600),hero='Assayeh'),
}
# The game ships one open map: every quarter joined, from the Corniche to
# Takadoum and from the Medina down to Hay Riad. Destinations and the cruise
# loop keep Yacoub El Mansour's Corniche as the starting point.
# Boxes are (west, north, east, south) in game metres.
QUARTERS=[('yacoub','Yacoub El Mansour',(-5400,-2600,1150,4300)),
 ('medina','Médina',(-1200,-1775,1847,1331)),
 ('agdal_riad','Agdal · Hay Riad',(-3693,-1200,2219,6878)),
 ('souissi','Souissi',(-1847,1847,3328,7210)),
 ('takadoum','Takadoum · Hay Nahda',(462,887,3693,4437))]
# A named spot in each quarter: (quarter, label, road-name hint, x, z).
SPOTS=[('medina','Médina','Hassan II',-200,-700),('agdal_riad','Agdal','Oumeir',-1230,2560),
 ('agdal_riad','Hay Riad','Ennakhil',-2200,5300),('souissi','Souissi','Mehdi Ben Barka',300,3600),
 ('takadoum','Takadoum','Nahda',2300,2100)]
DISTRICTS['rabat']=dict(source='rabat_all.json',label='Rabat',bounds=[-5400,-2600,3693,7210],
 loop=DISTRICTS['yacoub']['loop'],places=DISTRICTS['yacoub']['places']+[(l,h,x,z) for _,l,h,x,z in SPOTS],
 lot=(-4000,2070),entrance=None,quay=True,scenery=(-7600,-4800,6600,9400),airport=(5000,1600),hero='Assayeh')
district=sys.argv[1] if len(sys.argv)>1 else 'rabat'
cfg=DISTRICTS[district]
ways=json.loads((project.parent/'output'/cfg['source']).read_text(encoding='utf8'))
bounds=cfg['bounds']
region=box(*bounds)
def label(t):return t.get('name:fr') or t.get('name:en') or t.get('name','')
def flat(pts,close=False):
    out=[]
    for x,z in pts:
        v=[round(x,1),round(z,1)]
        if v!=out[-2:]:out+=v
    if not close and out[:2]==out[-2:]:return out[:-2]
    return out
def polys(g):
    if g.is_empty:return
    if g.geom_type=='Polygon':yield g
    elif hasattr(g,'geoms'):
        for p in g.geoms:yield from polys(p)
def lines(g):
    if g.is_empty:return
    if g.geom_type=='LineString':yield g
    elif hasattr(g,'geoms'):
        for p in g.geoms:yield from lines(p)
def mid(pt):return [round(a) for a in pt.coords[0]]

# Form the Atlantic shore from connected coast ways and cut out the river.
merged=linemerge([LineString(q) for t,q in ways if t.get("natural")=="coastline"])
coast=max(getattr(merged,'geoms',[merged]),key=lambda l:l.length)
coast=list(coast.coords)
# Run the shore from its north-east end to its south-west end.
if coast[0][0]<coast[-1][0]:coast.reverse()
sea=Polygon(coast+[(-13000,10000),(-13000,-9500),(4700,-9500)]).buffer(0)
river=next((Polygon(q).buffer(0) for t,q in ways if t.get('water')=='river'),None)
water=sea.union(river.buffer(2)) if river else sea
land=box(-12000,-7800,8400,9500).difference(water).simplify(3)
lands=[flat(p.exterior.coords) for p in polys(land) if p.area>4000]
print('land',len(lands),land.contains(Point(0,0)),land.contains(Point(-1500,-1000)))
graph=nx.DiGraph()
roadset=[];names=[''];roads=[]
widths=dict(trunk=15,primary=13,secondary=11,tertiary=9,residential=6.8,unclassified=7,living_street=5.6)
for t,q in ways:
    k=t.get('highway','').replace('_link','')
    if k not in widths or t.get('tunnel')=='yes':continue
    g=LineString(q)
    if not region.intersects(g):continue
    name=label(t).replace("Mohamed V","Mohammed V")
    one=t.get('oneway')=='yes' or t.get('junction')=='roundabout'
    w=widths[k]
    if one:w=max(5.8,w-1.5)
    elif k in ('primary','secondary','tertiary'):w+=.8
    if name=='Avenue Mohammed V' and k=='secondary':w=11
    bridge=t.get('bridge')=='yes' or name=='Pont Hassan II' and q[0][0]>1280
    if name not in names:names.append(name)
    for ln in lines(region.intersection(g)):
        if ln.length<.75:continue
        ln=ln.simplify(.23)
        roadset.append(ln)
        roads.append([w,names.index(name),flat(ln.coords,True),int(bridge)])
    if w>=7 or k=='residential':
        for a,b in zip(q,q[1:]):
            if not all(bounds[0]<x<bounds[2] and bounds[1]<z<bounds[3] for x,z in [a,b]):continue
            d=math.dist(a,b)*max(1,11/w)**2.7
            graph.add_edge(tuple(a),tuple(b),weight=d,name=name)
            graph.add_edge(tuple(b),tuple(a),weight=d*(1.13 if one else 1),name=name)
tree=sh.STRtree(roadset)
def clear(p,extra):
    for j in tree.query(p,predicate='dwithin',distance=9+extra):
        if roadset[j].distance(p)<roads[j][0]*.5+extra:return False
    return True
component=max(nx.strongly_connected_components(graph),key=len)
graph=graph.subgraph(component)
def snap(x,z):
    return min(component,key=lambda t: (x-t[0])**2+(z-t[1])**2)
if cfg.get('auto'):
    total={}
    for g,r in zip(roadset,roads):
        if r[0]>=9 and names[r[1]]:total[names[r[1]]]=total.get(names[r[1]],0)+g.length
    major=sorted(total,key=total.get,reverse=True)[:6]
    cfg['hero']=major[0]
    pts=[]
    for n in major:
        g=max((g for g,r in zip(roadset,roads) if names[r[1]]==n),key=lambda s:s.length)
        m=g.interpolate(.5,normalized=True)
        short=n.replace('Avenue ','').replace('Boulevard ','Bd ').replace('Rue ','')[:22]
        pts.append((short,n,m.x,m.y))
    cx,cz=(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2
    pts.sort(key=lambda a:math.atan2(a[2]-cx,a[3]-cz))
    cfg['places']=pts
    cfg['loop']=[(a[2],a[3]) for a in pts]+[(pts[0][2],pts[0][3])]
    print('auto places',[a[0] for a in pts])
waypoints=[snap(*a) for a in cfg['loop']]
path=[]
used=set()
cost=lambda u,v,d:d['weight']*(6 if (u,v) in used or (v,u) in used else 1)
for a,b in zip(waypoints,waypoints[1:]):
    nodes=nx.shortest_path(graph,a,b,weight=cost if cfg.get('auto') else 'weight')
    used.update(zip(nodes,nodes[1:]))
    print(a,'->',b,round(LineString(nodes).length),list(dict.fromkeys(graph[u][v]['name'] for u,v in zip(nodes,nodes[1:]))))
    path.extend(nodes[:-1])
seen={}
route=[]
for node in path:
    if node in seen:
        while len(route)>seen[node]+1:del seen[route.pop()]
    else:
        seen[node]=len(route)
        route.append(node)
if cfg.get('auto'):
    # Keep the whole ring; only remove out-and-back spikes.
    route=[]
    for node in path:
        if len(route)>=2 and route[-2]==node:route.pop()
        else:route.append(node)
path=route
print("Loop",LineString(path+[path[0]]).length,LineString(path).bounds)
# Restrict corner cuts on roundabouts and dense blocks.
loop=[]
for i,pt in enumerate(path):
    a=path[i-1];b=path[(i+1)%len(path)]
    def eased(other):
        ratio=min(.35,4.4/max(.05,math.dist(pt,other)))
        return [v+ratio*(u-v) for v,u in zip(pt,other)]
    loop.extend([eased(a),eased(b)])
loop=flat(LineString(loop+[loop[0]]).simplify(.36).coords,True)
def location(label,x,z,prefer=None,reverse=False):
    g=Point(x,z)
    named=[i for i in range(len(roadset)) if prefer and prefer in names[roads[i][1]] and roads[i][0]>=6.8]
    ids=named or tree.query(g,predicate='dwithin',distance=400)
    j=min(ids,key=lambda i:roadset[i].distance(g)+(60 if roads[i][0]<8 else 0)+(400 if prefer and prefer not in names[roads[i][1]] else 0))
    line=roadset[j];dist=line.project(g)
    a=line.interpolate(max(0,dist-5));b=line.interpolate(min(line.length,dist+5))
    p=line.interpolate(dist)
    print(label,names[roads[j][1]],mid(p),roads[j][0])
    return [label,round(p.x,1),round(p.y,1),round(math.atan2(a.x-b.x,a.y-b.y)+(math.pi if reverse else 0),5)]
places=[location(label,x,z,hint) for label,hint,x,z in cfg['places']]
print(len(roads),'roads')

# Drift Park: a 232 x 188 m pad. Keep a configured site, or find open land
# near a main road with a clear straight driveway to the pad's north edge.
raw=[Polygon(q) for t,q in ways if 'building' in t and q[0]==q[-1] and len(q)>3]
raw=[p if p.is_valid else p.buffer(0) for p in raw]
rawTree=sh.STRtree(raw)
heroLine=unary_union([g for g,r in zip(roadset,roads) if cfg['hero'] in names[r[1]]])
quay=None
if cfg.get('quay'):
    lot=list(cfg['lot'])
    e=heroLine.interpolate(heroLine.project(Point(lot[0]-30,lot[1]-94)))
    entrance=[round(e.x,1),round(e.y,1)]
    quay=box(lot[0]-125,lot[1]-103,lot[0]+125,lot[1]+103).union(LineString([entrance,(lot[0]-30,lot[1]-90)]).buffer(11,cap_style=2))
    land=land.union(quay).simplify(2)
    lands=[flat(p.exterior.coords) for p in polys(land) if p.area>4000]
elif cfg['lot']:
    lot=list(cfg['lot']);entrance=list(cfg['entrance'])
else:
    # Dense districts have no open block, so build the pad as a seafront
    # quay in the Atlantic beside the Corniche, reached by a causeway.
    best=None
    for x in range(int(bounds[0])+140,int(bounds[2])-140,20):
        for z in range(int(bounds[1])+140,int(bounds[3])-140,20):
            pad=box(x-125,z-103,x+125,z+103)
            if pad.buffer(12).intersects(land):continue
            top=Point(x-30,z-94)
            gap=heroLine.distance(top)
            if gap>420:continue
            e=heroLine.interpolate(heroLine.project(top))
            drive=LineString([e,top])
            onShore=drive.intersection(land).length
            score=drive.length+3*onShore+.4*abs(x-(bounds[0]+bounds[2])/2)
            if best is None or score<best[0]:best=(score,[x,z],[round(e.x,1),round(e.y,1)])
if not cfg['lot'] and best is None:
    # Inland: the most open block with no street through it; the few small
    # structures on it are cleared, with a driveway to the nearest main road.
    raw_area=lambda pad:sum(raw[k].intersection(pad).area for k in rawTree.query(pad,predicate='intersects'))
    for x in range(int(bounds[0])+160,int(bounds[2])-160,40):
        for z in range(int(bounds[1])+250,int(bounds[3])-160,40):
            pad=box(x-125,z-103,x+125,z+103)
            if not land.contains(pad) or tree.query(pad.buffer(4),predicate='intersects').size:continue
            top=Point(x-30,z-94)
            ids=[j for j in tree.query(top,predicate='dwithin',distance=260) if roads[j][0]>=6.8]
            if not ids:continue
            j=min(ids,key=lambda j:roadset[j].distance(top))
            e=roadset[j].interpolate(roadset[j].project(top))
            score=raw_area(pad)+3*e.distance(top)
            if best is None or score<best[0]:best=(score,[x,z],[round(e.x,1),round(e.y,1)])
    _,lot,entrance=best
elif not cfg['lot']:
    _,lot,entrance=best
    quay=box(lot[0]-125,lot[1]-103,lot[0]+125,lot[1]+103).union(LineString([entrance,(lot[0]-30,lot[1]-90)]).buffer(11,cap_style=2))
    land=land.union(quay).simplify(2)
    lands=[flat(p.exterior.coords) for p in polys(land) if p.area>4000]
print('Drift Park',lot,'entrance',entrance)
keepClear=box(lot[0]-121,lot[1]-99,lot[0]+121,lot[1]+99).union(LineString([entrance,(lot[0]-30,lot[1]-90)]).buffer(9))

buildings=[];parks=[];trees=[];walls=[];beaches=[];builtPolys=[]
important=[]
for t,q in ways:
    if not region.contains(Point(q[0])):continue
    if t.get('barrier')=='city_wall':
        for line in lines(LineString(q).difference(Point(0,0).buffer(.01))):
            walls.append(flat(line.simplify(2).coords,True))
    if q[0]!=q[-1] or len(q)<4:continue
    ispark=t.get('leisure') in ('garden','park','pitch') or t.get('landuse') in ('grass','cemetery','forest')
    if not ('building' in t or ispark or t.get('natural')=='beach'):continue
    poly=Polygon(q)
    if poly.area<40:continue
    if ispark or t.get('natural')=='beach':
        if poly.area>600:
            (parks if ispark else beaches).append(flat(poly.simplify(2.3).exterior.coords))
        continue
    if not poly.is_valid:poly=poly.buffer(0)
    # Keep the small R+2/R+3 houses that make up most of the quarter.
    if poly.geom_type!='Polygon' or poly.area<28:continue
    poly=poly.simplify(.4)
    cx,cz=mid(poly.centroid)
    if poly.intersects(keepClear):continue
    # Leave clearance for wider arcade lanes.
    if not clear(poly,1):
        near=[roadset[j].buffer(roads[j][0]*.5+1.45,quad_segs=2) for j in tree.query(poly,predicate='dwithin',distance=10)]
        if near:poly=poly.difference(unary_union(near))
        if poly.area<30:continue
        poly=max(polys(poly),key=lambda p:p.area).simplify(.5)
    if poly.area<26:continue
    levels=t.get('building:levels','')
    # Height profile: a taller residential front facing the ocean, mid-rise
    # blocks on the main avenues and low R+2/R+3 housing inside the quarter.
    if cz< -480 and cx>-1200:n=2
    elif heroLine.distance(poly)<170:n=random.choice([5,6,6,7,7,8])
    elif any(roads[j][0]>=11 for j in tree.query(poly,predicate='dwithin',distance=22)):n=random.choice([4,5,5,6,7])
    else:n=random.choice([2,3,3,3,4,4,5])
    if poly.area>1600:n=min(n,4)
    if levels.isdigit():n=min(17,max(1,int(levels)))
    # Building type from OSM: 1 mosque, 2 school, 3 shops, 4 house, 0 flats.
    kind=t.get('building','yes')
    am=t.get('amenity','')
    k=1 if kind=='mosque' or am=='place_of_worship' else 2 if kind in ('school','university','college','dormitory') or am in ('school','college','university') else \
      3 if kind in ('retail','commercial','office') or am in ('marketplace','bank') else 4 if kind in ('house','terrace','semidetached_house','detached') else 0
    buildings.append([n,flat(poly.exterior.coords),k] if k else [n,flat(poly.exterior.coords)]);builtPolys.append(poly)
# Keep palms, shade trees and park planting clear of buildings and roads.
built=[Polygon(list(zip(b[1][::2],b[1][1::2]))) for b in buildings]
buildingTree=sh.STRtree(built)
def blocked(p):
    return len(buildingTree.query(p,predicate='dwithin',distance=1.4))>0
for g,(w,n,q,bridge) in zip(roadset,roads):
    if w<6.5 or bridge:continue
    hero=cfg['hero'] in names[n]
    ave=w>=9 or hero
    step=16 if hero else 31 if ave else 52
    for j in range(7,int(g.length),step):
        a=g.interpolate(j);b=g.interpolate(j+2)
        yaw=math.atan2(b.y-a.y,b.x-a.x)
        for side in (-1,1):
            r=(w/2+1.25)*side
            pt=Point(a.x+math.sin(yaw)*r,a.y-math.cos(yaw)*r)
            if (ave or random.random()<.35) and clear(pt,.27) and not blocked(pt) and land.contains(pt) and region.contains(pt):
                trees.append([*mid(pt),int(ave or random.random()<.34)])
for q in parks:
    g=Polygon(list(zip(q[::2],q[1::2])))
    if g.area<1300:continue
    a,b,c,d=g.bounds
    for i in range(min(35,round(g.area/2150))):
        p=Point(random.uniform(a,c),random.uniform(b,d))
        if g.contains(p) and clear(p,1) and not blocked(p):
            trees.append([*mid(p),0])
# Beaches along the Corniche are mapped as relations, which the extract
# skips: derive the sand band between the shore and the first street.
if not beaches:
    # Sand fills the strip from the shore up to the seafront promenade.
    streets=unary_union([g.buffer(r[0]*.5+(11 if cfg['hero'] in names[r[1]] else 3)) for g,r in zip(roadset,roads)])
    built=unary_union([p.buffer(3) for p in builtPolys]) if builtPolys else Point(0,0).buffer(.1)
    shore=LineString(coast).buffer(18)
    sand=land.intersection(LineString(coast).buffer(260)).intersection(region).difference(streets).difference(built)
    if quay is not None:sand=sand.difference(quay.buffer(4))
    beaches=[flat(p.simplify(2).exterior.coords) for p in polys(sand) if p.area>500 and p.intersects(shore)]
print(len(buildings),'buildings',len(trees),'trees',len(walls),'walls',len(beaches),'beaches')
# Baked road silhouettes keep the skyline visible beyond the playable district.
fringe=[]
outside=box(*cfg['scenery']).difference(region)
for t,q in ways:
    if t.get('highway') not in ('primary','secondary','tertiary','trunk','residential'):continue
    for line in lines(LineString(q).intersection(outside)):
        if line.length>52:fringe.append(flat(line.simplify(6).coords,True))
# Street-name boards in French and Arabic for the main avenues.
arabic={}
for t,q in ways:
    if 'highway' in t and t.get('name:ar') and region.intersects(LineString(q)):arabic.setdefault(label(t),t['name:ar'])
length={}
for g,r in zip(roadset,roads):
    if r[0]>=9 or cfg['hero'] in names[r[1]]:length[names[r[1]]]=length.get(names[r[1]],0)+g.length
signs=[[n,n.replace('Avenue ','').replace('Boulevard ','').upper(),arabic[n]] for n in sorted(length,key=length.get,reverse=True) if n in arabic][:28]
print('signs',[a[1] for a in signs])
hero=next((n for n in names if cfg['hero'] in n),'')
out=dict(district=cfg['label'],corniche=hero,signs=signs,airport=list(cfg['airport']),
 fringe=fringe,lot=lot,entrance=entrance,bounds=bounds,lands=lands,loop=loop,roads=roads,names=names,buildings=buildings,parks=parks,trees=trees,places=places,walls=walls,beaches=beaches)
if district=='rabat':
    # Where the menu puts you down in each quarter.
    spot={'yacoub':places[0]}
    for (key,label_,_,hx,hz),place in zip(SPOTS,places[len(DISTRICTS['yacoub']['places']):]):
        if key in spot:continue
        # The most built-up stretch of named main street near the hint.
        near=[(len(buildingTree.query(m,predicate='dwithin',distance=90)),m.x,m.y)
          for g,r in zip(roadset,roads) if r[0]>=6.8 and g.length>40
          for m in [g.interpolate(.5,normalized=True)] if math.dist((m.x,m.y),(hx,hz))<900]
        _,x,z=max(near)
        spot[key]=location(label_,x,z)
    out['quarters']=[[key,title,*spot[key][1:]] for key,title,_ in QUARTERS]
    # The Bou Regreg through the city: stone quays, the marina's pontoons and
    # boats, and the crossings of the little rowing ferries.
    reach=box(500,-1900,3900,1600)
    shoreline=land.boundary.intersection(river.buffer(7)).intersection(reach)
    out['quays']=[flat(l.coords,True) for l in lines(linemerge(list(lines(shoreline)))) if l.length>12]
    marina=next(Polygon(q) for t,q in ways if t.get('leisure')=='marina')
    pontoons=[];berths=[]
    taken=Point(0,0).buffer(.1)
    for line in lines(shoreline.intersection(marina.buffer(25))):
        for d in range(12,int(line.length),30):
            a=line.interpolate(d-4);b=line.interpolate(d+4);p=line.interpolate(d)
            length_=math.dist((a.x,a.y),(b.x,b.y)) or 1
            nx_,nz_=-(b.y-a.y)/length_,(b.x-a.x)/length_
            if not river.contains(Point(p.x+nx_*9,p.y+nz_*9)):nx_,nz_=-nx_,-nz_
            reach_=8
            while reach_<42 and river.buffer(-7).contains(Point(p.x+nx_*(reach_+6),p.y+nz_*(reach_+6))):reach_+=6
            jetty=LineString([(p.x,p.y),(p.x+nx_*reach_,p.y+nz_*reach_)])
            if reach_<20 or jetty.buffer(8).intersects(taken):continue
            taken=taken.union(jetty.buffer(8))
            pontoons.append([round(p.x,1),round(p.y,1),round(p.x+nx_*reach_,1),round(p.y+nz_*reach_,1)])
            for t_ in range(11,reach_,8):
                for side in (-1,1):
                    q_=Point(p.x+nx_*t_-nz_*side*5,p.y+nz_*t_+nx_*side*5)
                    if river.buffer(-2).contains(q_) and random.random()<.8:
                        berths.append([round(q_.x,1),round(q_.y,1),round(math.atan2(-nz_*side,nx_*side),3)])
    ferries=[]
    for z_ in (-1150,-470,180):
        cut=river.intersection(LineString([(500,z_),(3900,z_)]))
        span=max((l for l in lines(cut)),key=lambda l:l.length,default=None)
        if span and span.length>40:
            x0,x1=span.bounds[0],span.bounds[2]
            ferries.append([round(x0+7),z_,round(x1-7),z_])
    out['pontoons']=pontoons;out['berths']=berths;out['ferries']=ferries
    print('quays',len(out['quays']),'pontoons',len(pontoons),'boats',len(berths),'ferries',ferries)
text=json.dumps(out,ensure_ascii=False,separators=(',',':'))
if district=='rabat':(project/'src/rabat.json').write_text(text,encoding='utf8')
else:
    (project/'src/maps').mkdir(exist_ok=True)
    (project/'src/maps'/(district+'.json')).write_text(text,encoding='utf8')
