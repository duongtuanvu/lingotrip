from pathlib import Path
import importlib.util
import math
import unittest

spec = importlib.util.spec_from_file_location("walk_cycle", Path(__file__).with_name("walk-cycle.py"))
cycle = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cycle)


class GroundContactTest(unittest.TestCase):
    def test_planted_foot_world_y_does_not_move(self):
        for stride in (0.46, 0.8, 1.1):
            for bias in (0.0, 0.5):
                for step in range(3):
                    ys = []
                    for i in range(81):
                        phase = step + bias + i / 200
                        y, lift, contact = cycle.foot_pose(phase, offset=bias, stride=stride)
                        self.assertEqual(lift, 0)
                        self.assertTrue(contact)
                        ys.append(y - stride * phase)
                    self.assertLess(max(ys) - min(ys), 1e-12)

    def test_has_contact_and_no_negative_height(self):
        for t in range(601):
            p = t / 200
            feet = [cycle.foot_pose(p, offset=o) for o in (0, 0.5)]
            self.assertTrue(any(contact for _, _, contact in feet))
            self.assertTrue(all(0 <= lift <= 0.11 for _, lift, _ in feet))
        self.assertAlmostEqual(cycle.foot_pose(0.75, offset=0)[1], 0.11)

    def test_no_visible_position_discontinuity_at_contact_or_loop(self):
        for phase in (0.0, 0.5, 1.0, 1.5, 2.0):
            before = cycle.foot_pose(phase - 1e-8, offset=0)
            after = cycle.foot_pose(phase + 1e-8, offset=0)
            self.assertLess(math.dist(before[:2], after[:2]), 1e-7)

    def test_distance_driven_phase_does_not_advance_on_idle(self):
        self.assertEqual(cycle.phase_for_distance(0.4), 0.5)
        self.assertEqual(cycle.phase_for_distance(0.4), 0.5)
        self.assertEqual(cycle.phase_for_distance(0.8), 1.0)
        for distance, stride in ((-1, 0.8), (None, 0.8), (2, 0), (float("inf"), 0.8)):
            with self.assertRaises((ValueError, TypeError)):
                cycle.phase_for_distance(distance, stride)


if __name__ == "__main__":
    unittest.main()
