"""Run with python scripts/test_regional_roads.py in the generator's osmium environment."""
import runpy
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


class PublicApproachTest(unittest.TestCase):
    def test_single_entrance_and_barriers(self):
        # Public loop 1-6. Two service lanes have gates (one explicitly
        # public), a private spur ends at a bollard, and a private lane
        # with two entrances would provide an illegal shortcut.
        tags = {7: {'barrier': 'gate'}, 10: {'barrier': 'bollard'},
                12: {'barrier': 'gate', 'motor_vehicle': 'yes'}}
        ways = [
            ([1, 2, 3, 4, 5, 6, 1], 'residential', ''),
            ([1, 7, 8], 'service', ''),
            ([2, 9, 10, 5], 'residential', 'private'),
            ([3, 11, 6], 'service', 'private'),
            ([4, 12, 13], 'service', ''),
            ([5, 14], 'service', 'no'),
            ([15, 16], 'service', 'private'),
        ]
        xml = ['<osm version="0.6">']
        for i in range(1, 17):
            xml.append(f'<node id="{i}" lat="34.1478" lon="{-118.1445+(i-1)*.001}">')
            xml.extend(f'<tag k="{k}" v="{v}"/>' for k, v in tags.get(i, {}).items())
            xml.append('</node>')
        for i, (refs, kind, permission) in enumerate(ways, 1):
            xml.append(f'<way id="{i}"><tag k="highway" v="{kind}"/>')
            if permission:
                xml.append(f'<tag k="access" v="{permission}"/>')
            xml.extend(f'<nd ref="{ref}"/>' for ref in refs)
            xml.append('</way>')
        xml.append('</osm>')
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp, 'synthetic.osm')
            source.write_text(''.join(xml))
            script = str(Path(__file__).with_name('build-regional-roads.py'))
            with patch.object(sys, 'argv', [script, str(source), 'demo', str(Path(tmp, 'graph.ts'))]):
                data = runpy.run_path(script)
        coords, points = data['coords'], data['points']
        mapped = [(*row[:4], *points[row[4]][:2]) for row in data['segments']]
        self.assertCountEqual(mapped, [(*coords[7], *coords[8], *coords[7]),
                                       (*coords[2], *coords[9], *coords[2])])
        reachable = [points[i][:2] for i in data['connected']]
        self.assertIn(coords[13], reachable)
        self.assertNotIn(coords[8], reachable)
        self.assertNotIn(coords[9], reachable)
        self.assertNotIn(coords[11], reachable)
        self.assertEqual(reachable.count(coords[7]), 1)


if __name__ == '__main__':
    unittest.main()
