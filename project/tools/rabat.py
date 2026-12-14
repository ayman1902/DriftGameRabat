"""Rebuild the offline Rabat road network from the cropped Geofabrik extract."""
import json,math,random
from pathlib import Path
import shapely as sh
from shapely.ops import polygonize,linemerge,unary_union
from shapely.geometry import Point,Polygon,box,LineString
import networkx as nx
random.seed(807)
project=Path(__file__).resolve().parents[1]
ways=json.loads((project.parent/'output/rabat.json').read_text(encoding='utf8'))
bounds=[-3010,1290,-240,4120]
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
coast=max(linemerge([LineString(q) for t,q in ways if t.get("natural")=="coastline"]).geoms,key=lambda l:l.length)
coast=list(coast.coords)
if coast[0][0]<0:coast.reverse()
sea=Polygon(coast+[(-10100,8900),(-10100,-8900),(4700,-8900)]).buffer(0)
river=next(Polygon(q).buffer(0) for t,q in ways if t.get('water')=='river')
land=box(-8400,-7800,8400,8400).difference(sea.union(river.buffer(2))).simplify(3)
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
waypoints=[snap(*a) for a in [(-1230,2560),(-1530,1888),(-1985,2390),(-2170,3150),(-1530,3700),(-815,3100),(-1230,2560)]]
path=[]
for a,b in zip(waypoints,waypoints[1:]):
    nodes=nx.shortest_path(graph,a,b,weight='weight')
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
    ids=tree.query(Point(x,z),predicate='dwithin',distance=190)
    g=Point(x,z)
    j=min(ids,key=lambda i:roadset[i].distance(g)+(60 if roads[i][0]<8 else 0)+(120 if prefer and prefer not in names[roads[i][1]] else 0))
    line=roadset[j];dist=line.project(g)
    a=line.interpolate(max(0,dist-5));b=line.interpolate(min(line.length,dist+5))
    p=line.interpolate(dist)
    print(label,names[roads[j][1]],mid(p),roads[j][0])
    return [label,round(p.x,1),round(p.y,1),round(math.atan2(a.x-b.x,a.y-b.y)+(math.pi if reverse else 0),5)]
places=[location('Fal Ould Oumeir',-1230,2560,'Oumeir'),location('Av. de France',-930,2350,'France'),
 location('Ibn Sina',-1505,2150,'Ibn Sina'),location('Nations Unies',-1144,3327,'Nations Unies'),
 location('Hassan II',-2270,2410,'Hassan II'),location('Ibn Rochd',-1880,3432,'Ibn Rochd')]
print(len(roads),'roads')

buildings=[];parks=[];trees=[];walls=[];beaches=[]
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
    if poly.geom_type!='Polygon' or poly.area<47:continue
    poly=poly.simplify(.53)
    cx,cz=mid(poly.centroid)
    if poly.intersects(box(-1071,3779,-829,3981)):continue
    # Leave clearance for wider arcade lanes.
    if not clear(poly,1):
        near=[roadset[j].buffer(roads[j][0]*.5+1.45,quad_segs=2) for j in tree.query(poly,predicate='dwithin',distance=10)]
        if near:poly=poly.difference(unary_union(near))
        if poly.area<75:continue
        poly=max(polys(poly),key=lambda p:p.area).simplify(.65)
    if poly.area<60:continue
    levels=t.get('building:levels','')
    n=2 if cz< -480 else random.choice([3,4,4,5,6])
    if poly.area>1600:n=3
    if levels.isdigit():n=min(17,max(1,int(levels)))
    buildings.append([n,flat(poly.exterior.coords)])
# Keep palms, shade trees and park planting clear of buildings and roads.
built=[Polygon(list(zip(q[::2],q[1::2]))) for n,q in buildings]
buildingTree=sh.STRtree(built)
def blocked(p):
    return len(buildingTree.query(p,predicate='dwithin',distance=1.4))>0
for g,(w,n,q,bridge) in zip(roadset,roads):
    if w<6.5 or bridge:continue
    ave=w>=9 or 'Oumeir' in names[n]
    step=23 if ave else 34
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
print(len(buildings),'buildings',len(trees),'trees',len(walls),'walls')
# Baked road silhouettes keep the skyline visible beyond the playable district.
fringe=[]
outside=box(-5700,-1300,2450,5970).difference(region)
for t,q in ways:
    if t.get('highway') not in ('primary','secondary','tertiary','trunk','residential'):continue
    for line in lines(LineString(q).intersection(outside)):
        if line.length>52:fringe.append(flat(line.simplify(6).coords,True))
out=dict(fringe=fringe,lot=[-950,3880],entrance=[-1013.8,3740.3],bounds=bounds,lands=lands,loop=loop,roads=roads,names=names,buildings=buildings,parks=parks,trees=trees,places=places,walls=walls,beaches=beaches)
(project/'src/rabat.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf8')
