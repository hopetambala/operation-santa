# Pasadena regional driving graph

Roads © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The bundled derived database is distributed under the same licence in `pasadena.ts`. The generator is `scripts/build-regional-roads.py`.

The Southern California [Geofabrik extract](https://download.geofabrik.de/north-america/us/california/socal.html) used here has replication timestamp 2026-12-12T21:21:21Z. The graph covers 34.04–34.28° N, 118.29–117.91° W, including complete ways crossing the boundary. Use the generator’s extraction command and the same source PBF to regenerate. The graph identifier includes the source-region SHA-256 prefix and profile revision.

The car profile models legal access tags, mapped one-way streets, ordinary roundabouts, physical barriers and node-based turns between distinct ways. Typical speeds by road class estimate travel time. This profile omits live traffic, incident or seasonal closures, conditional and via-way restrictions and complex U-turn restrictions. Pins snap to a routable street vertex within 300 metres. Distances run between those street vertices. Parking and time at the door are added separately.

No router endpoint is used. A local worker prepares directed costs, then the solver selects routes. Only the selected legs, coordinates, timestamps and graph identity are retained in the encrypted season. The dense matrix stays in memory. Map tile imagery and volunteer navigation links have separate network behaviour.
