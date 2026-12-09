"""Geometry reference for the original 2.5D walk atlas; no generation API."""

from math import floor, isfinite, pi, sin


def foot_pose(phase, *, offset, stride=0.8, lift=0.11, base_forward=-0.055):
    """Return lateral-independent local Y, floor lift Z and contact state.

    Forward is -Y. One phase unit is a complete stride. The world/root has
    advanced -stride * phase; use unwrapped phase or real traveled distance.
    """
    if not all(map(isfinite, (phase, offset, stride, lift, base_forward))):
        raise ValueError("stride parameters must be finite")
    if stride <= 0 or lift < 0:
        raise ValueError("stride must be positive; lift must not be negative")
    local = phase - offset
    local -= floor(local)
    back = stride / 4
    if local <= 0.5:
        return base_forward - back + stride * local, 0.0, True
    swing = (local - 0.5) * 2
    blend = swing * swing * (3 - 2 * swing)
    return base_forward + back * (1 - 2 * blend), lift * sin(pi * swing) ** 2, False


def phase_for_distance(distance, stride=0.8):
    if not isfinite(distance) or not isfinite(stride) or distance < 0 or stride <= 0:
        raise ValueError("invalid grounded distance or stride")
    return distance / stride
