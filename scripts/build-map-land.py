"""Extract parks, campuses and waterways for the offline street map.
Pipe osmium export -f geojsonseq of the public OSM extract to stdin.
Only public geometry is retained, in integer microdegrees.
"""
import json
import math
import sys


def simplify(line):
    if len(line) < 3:
        return line
    x, y = line[0]
    dx, dy = line[-1][0] - x, line[-1][1] - y
    length = math.hypot(dx, dy)

    def deviation(p):
        if not length:
            return math.dist(p, line[0])
        return abs(dx * (y - p[1]) - dy * (x - p[0])) / length

    height, index = max((deviation(p), i) for i, p in enumerate(line[1:-1], 1))
    if height <= 25:
        return [line[0], line[-1]]
    return simplify(line[:index + 1])[:-1] + simplify(line[index:])


def extract():
    for line in sys.stdin:
        feature = json.loads(line.strip())
        attrs, geometry = feature["properties"], feature["geometry"]
        if geometry["type"] == "MultiPolygon":
            if attrs.get("leisure") in ("park", "golf_course", "garden", "nature_reserve") or attrs.get("landuse") in ("forest", "grass", "cemetery", "recreation_ground"):
                layer = "park"
            elif attrs.get("natural") == "water":
                layer = "water"
            elif attrs.get("amenity") in ("school", "university", "college", "hospital"):
                layer = "campus"
            else:
                continue
            polygons = geometry["coordinates"]
        elif geometry["type"] == "LineString" and attrs.get("waterway") in ("canal", "river", "stream"):
            layer, polygons = "river", [[geometry["coordinates"]]]
        else:
            continue
        for polygon in polygons:
            rings = []
            for ring in polygon:
                points = simplify([[round(x * 1e6), round(y * 1e6)] for x, y in ring])
                if len(points) >= (2 if layer == "river" else 4):
                    rings.append(points)
            if rings:
                yield [layer, rings]


json.dump(list(extract()), sys.stdout, separators=(",", ":"))
