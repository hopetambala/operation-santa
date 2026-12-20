"""Build the offline car graph. Input is an osmium complete_ways regional PBF.

osmium extract -s complete_ways -b -118.29,34.04,-117.91,34.28 socal.osm.pbf -o region.osm.pbf
python -m pip install osmium
python scripts/build-regional-roads.py region.osm.pbf YYYY-MM-DD apps/desktop/src/roads/pasadena.ts
"""
import base64
import hashlib
import json
import math
import sys
import osmium

speeds = dict(motorway=55, trunk=40, primary=28, secondary=25, tertiary=22,
              residential=18, unclassified=18, living_street=8, service=8)
for kind in ('motorway', 'trunk', 'primary', 'secondary', 'tertiary'):
    speeds[kind + '_link'] = 18
coords, edges, blocked, snap = {}, [], set(), set()
street_names = {}
restrictions = []
gates = set()
gate_origin = {}
private_links = set()
service_edges = []


def access(tags):
    return next((tags[k] for k in ('motorcar', 'motor_vehicle', 'vehicle', 'access') if k in tags), '')


def terminal(node):
    # Opposite sides of a closed gate are separate dead ends. A car can
    # still turn around on its own side. Real OSM node IDs are positive.
    if node not in gates:
        return node
    tip = -1 - len(gate_origin)
    gate_origin[tip] = node
    coords[tip] = coords[node]
    if node in snap:
        snap.add(tip)
    return tip


class Network(osmium.SimpleHandler):
    def node(self, n):
        if n.tags.get('barrier') in ('bollard', 'block', 'bus_trap', 'cycle_barrier'):
            blocked.add(n.id)
        elif n.tags.get('barrier') in ('gate', 'lift_gate', 'swing_gate') and access(n.tags) not in ('yes', 'permissive', 'public'):
            gates.add(n.id)

    def way(self, w):
        t = w.tags
        kind = t.get('highway')
        if kind not in speeds or t.get('area') == 'yes' or t.get('service') in ('driveway','parking_aisle'):
            return
        permission = access(t)
        if permission in ('no', 'agricultural', 'forestry', 'emergency'):
            return
        nodes = [(n.ref, round(n.lon*1e6), round(n.lat*1e6)) for n in w.nodes]
        if permission == 'private':
            # Geometry for matching addresses only. No traversable edges.
            if kind in ('service', 'residential', 'living_street', 'unclassified'):
                for node, x, y in nodes:
                    coords[node] = [x, y]
                for (a, _, _), (b, _, _) in zip(nodes, nodes[1:]):
                    if a != b and a not in blocked and b not in blocked:
                        private_links.add((min(a,b), max(a,b)))
            return
        if kind not in ('motorway','motorway_link','trunk','trunk_link') and t.get('name'):
            street_names[w.id] = t['name']
        direction = t.get('oneway', 'yes' if t.get('junction') == 'roundabout' or kind == 'motorway' else 'no')
        for node, x, y in nodes:
            coords[node] = [x, y]
            if kind not in ('motorway','motorway_link','trunk','trunk_link') and node not in blocked:
                snap.add(node)
        for (a, ax, ay), (b, bx, by) in zip(nodes, nodes[1:]):
            if a in blocked or b in blocked or a == b:
                continue
            # Decimetres and deciseconds keep the compact integer data reproducible.
            dm = max(1, round(math.hypot((ax-bx)*.0921, (ay-by)*.1112)*10))
            ds = max(1, round(dm/(speeds[kind]*.44704)))
            if kind == 'service' or a in gates or b in gates:
                service_edges.append((len(edges), a, b))
            a, b = terminal(a), terminal(b)
            if direction not in ('-1','reverse'):
                edges.append((a,b,dm,ds,w.id))
            if direction not in ('yes','1','true'):
                edges.append((b,a,dm,ds,w.id))

    def relation(self, r):
        rule = r.tags.get('restriction:motorcar', r.tags.get('restriction',''))
        if r.tags.get('type') != 'restriction' or not rule or 'motorcar' in r.tags.get('except',''):
            return
        members = {m.role:m for m in r.members}
        if all(k in members for k in ('via','from','to')) and members['via'].type == 'n':
            restrictions.append((members['via'].ref,members['from'].ref,members['to'].ref,rule))


filename, date, target = sys.argv[1:]
Network().apply_file(filename, locations=True)
# Split a turn-restricted junction into arrival states. A zero-length edge to
# a departure state exists only for legal turns. Snap only to ordinary nodes.
index = {}
points = []
def vertex(node, role=0, way=0):
    key = node,role,way
    if key not in index:
        index[key]=len(points)
        points.append([*coords[node],int(node in snap and role == 0)])
    return index[key]

rules = {}
for node, origin, dest, rule in restrictions:
    rules.setdefault(node, []).append((origin,dest,rule))
incoming, outgoing = {}, {}
arcs = []
# Ways are contiguous in the packed graph. Store only the arc index where
# a name changes. Zero means unnamed or ineligible for address matching.
names = [''] + sorted(set(street_names.values()))
name_ids = {name: i for i, name in enumerate(names)}
name_runs = []
for a,b,dm,ds,w in edges:
    name_id = name_ids[street_names.get(w, '')]
    if not name_runs or name_runs[-1][1] != name_id:
        name_runs.append([len(arcs)//4, name_id])
    if a in rules:
        outgoing.setdefault(a,set()).add(w)
    if b in rules:
        incoming.setdefault(b,set()).add(w)
    arcs.extend([vertex(a,1,w) if a in rules else vertex(a),
                 vertex(b,-1,w) if b in rules else vertex(b),dm,ds])
if name_runs and name_runs[-1][1]:
    name_runs.append([len(arcs)//4, 0])
for n in rules:
    for origin in incoming.get(n,()):
        for dest in outgoing.get(n,()):
            if any(o==origin and ((rule.startswith('only_') and d!=dest) or
                     (rule.startswith('no_') and d==dest and o!=d)) for o,d,rule in rules[n]):
                continue
            arcs.extend([vertex(n,-1,origin),vertex(n,1,dest),0,0])
# Exclude disconnected parking-lot islands and one-way dead ends from the
# streets a vehicle can depart from and return to. The anchor is a public
# central Pasadena intersection, independent of the season and family pins.
root=min((i for i,p in enumerate(points) if p[2]),key=lambda i:
         (points[i][0]+118144500)**2+(points[i][1]-34147800)**2)
def reachable(reverse):
    adj=[[] for _ in points]
    for i in range(0,len(arcs),4):
        a,b=arcs[i:i+2]
        adj[b if reverse else a].append(a if reverse else b)
    seen={root}
    stack=[root]
    while stack:
        for n in adj[stack.pop()]:
            if n not in seen:
                seen.add(n)
                stack.append(n)
    return seen
connected=reachable(False)&reachable(True)
if len(connected)<len(points)//2:
    raise ValueError('The public anchor is outside the main connected road network.')
for i,p in enumerate(points):
    if i not in connected:
        p[2]=0

# Service spurs cut off by a gate have the same role as private roads.
# Use only the original edge indices, before the turn-state transitions.
for edge, a, b in service_edges:
    u, v = arcs[4*edge:4*edge+2]
    if u not in connected and v not in connected:
        private_links.add((min(a,b), max(a,b)))


def entrance_segments():
    neighbours = {}
    for a, b in private_links:
        neighbours.setdefault(a, set()).add(b)
        neighbours.setdefault(b, set()).add(a)
    entrances = {}
    for (node, _, _), i in index.items():
        original = gate_origin.get(node, node)
        if points[i][2] and original in neighbours:
            entrances.setdefault(original, set()).add(i)

    # Walk each branch up to its public boundary. A disconnected island,
    # two possible gates or a restricted junction cannot identify an entry.
    seen = set()
    rows = []
    for root in sorted(neighbours):
        if root in entrances or root in seen:
            continue
        stack = [root]
        seen.add(root)
        ends = set()
        lines = set()
        while stack:
            u = stack.pop()
            for v in neighbours[u]:
                lines.add((min(u,v), max(u,v)))
                if v in entrances:
                    ends.update(entrances[v])
                elif v not in seen:
                    stack.append(v)
                    seen.add(v)
        if len(ends) == 1:
            entry = ends.pop()
            for a, b in sorted(lines):
                rows.append([*coords[a], *coords[b], entry])
    return rows


segments = entrance_segments()
with open(filename, 'rb') as source:
    version = 'pasadena-car-v1-'+date+'-'+hashlib.sha256(source.read()).hexdigest()[:16]
def pack(rows):
    if not rows:
        return ''
    previous=[0]*len(rows[0])
    output=bytearray()
    for row in rows:
        for i,value in enumerate(row):
            delta=value-previous[i]
            previous[i]=value
            unsigned=2*delta if delta>=0 else -2*delta-1
            while unsigned>=128:
                output.append((unsigned&127)|128)
                unsigned>>=7
            output.append(unsigned)
    return base64.b64encode(output).decode('ascii')

with open(target,'w') as f:
    f.write('// Generated public road data © OpenStreetMap contributors, ODbL 1.0. See README.md.\n')
    for name,value in [('version',version),('points',pack(points)),('arcs',pack([arcs[i:i+4] for i in range(0,len(arcs),4)]))]:
        f.write('export const '+name+':string='+json.dumps(value)+';\n')
    f.write('export const streetNames:string[]='+json.dumps(names,separators=(',',':'))+';\n')
    f.write('export const streetRuns:string='+json.dumps(pack(name_runs))+';\n')
    f.write('export const entrances:string='+json.dumps(pack(segments))+';\n')
print(len(segments),'entrance segments')
print(len(points),'vertices;',len(arcs)//4,'directed edges')
