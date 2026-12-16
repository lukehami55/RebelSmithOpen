import unittest

from road_details import nodes, update, ways


class TestRoadDetails(unittest.TestCase):
    def test_shared_profile_and_border(self):
        hpms = [[0, 10, 20, 30, 0], [20, 30, 40, 50, 1]]
        base = dict(o=[{'lanes': '2'}, {'highway': 'turning_circle'}], h=[[1], [2]],
                    w=[[7, 0, hpms], [4, 0, -1]], n=[100, 200, 1], i=[[0, [3, 4]]])
        layer = dict(o=[{'embankment': 'yes', 'surface': 'concrete'}, {'tunnel': 'yes'},
                        {'highway': 'turning_circle', 'diameter': '60 ft'}, {'highway': 'turning_loop'}],
                     w=[[7, 0, -1], [3, 1, -1]], n=[100, 200, 2, 5, -3, 3])
        update(base, [layer, layer])
        roads = dict(ways(base))
        self.assertEqual(sorted(roads), [7, 10, 11])
        self.assertEqual(roads[7][1], hpms)
        self.assertEqual(base['o'][roads[7][0]], {'surface': 'concrete', 'lanes': '2', 'embankment': 'yes'})
        self.assertEqual(base['o'][roads[10][0]], {'tunnel': 'yes'})
        self.assertEqual(base['o'][roads[11][0]], {'lanes': '2'})
        self.assertEqual(base['i'], [[0, [3, 4]]])
        pins = dict(nodes(base))
        self.assertEqual(len(pins), 2)
        self.assertEqual(base['o'][pins[(100, 200, 'turning_circle')]]['diameter'], '60 ft')
        self.assertIn((105, 197, 'turning_loop'), pins)

    def test_tactile_negative_serializes_on_the_matching_crossing_only(self):
        base = dict(o=[{'highway': 'crossing', 'crossing': 'traffic_signals'}],
                    w=[], n=[3, 4, 0, 10, 0, 0])
        update(base, [dict(o=[{'highway': 'crossing', 'tactile_paving': 'no'}], w=[], n=[3, 4, 0])])
        a, b = (base['o'][i] for _, i in nodes(base))
        self.assertEqual(a, {**b, 'tactile_paving': 'no'})
        self.assertNotIn('tactile_paving', b)


if __name__ == '__main__':
    unittest.main()
