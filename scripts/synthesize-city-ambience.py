"""Generate original, circular ambient beds. No recordings or speech are used."""
import argparse
import io
from pathlib import Path
import subprocess
import wave

import numpy as np

sample_rate = 22050
length = 12
size = sample_rate * length
time = np.arange(size) / sample_rate
freq = np.fft.rfftfreq(size, 1 / sample_rate)


def track(kind, seed):
    rng = np.random.default_rng(seed)

    def band(low, high):
        mask = (freq / np.maximum(low, freq)) ** 4 / (1 + (freq / high) ** 4)
        amp = np.fft.rfft(rng.standard_normal(size)) * mask
        wave = np.fft.irfft(amp, n=size)
        return wave / np.std(wave)

    def envelope(at, width):
        elapsed = (time - at + length / 2) % length - length / 2
        return np.exp(-0.5 * (elapsed / width) ** 2)

    if kind == "street":
        bed = 0.014 * band(45, 155) + 0.006 * band(180, 640)
        for at, width in [(2.3, 1), (8.2, 1.45)]:
            bed += 0.022 * envelope(at, width) * band(75, 310)
        bed += 0.009 * envelope(5.4, .55) * band(550, 1200)
    elif kind == "courtyard":
        bed = 0.012 * band(120, 780) + 0.006 * band(720, 1850)
        for at, frequency in [(2, 1420), (2.36, 1720), (7.1, 1250), (7.5, 1620)]:
            bed += 0.013 * envelope(at, .06) * np.sin(2 * np.pi * frequency * time)
    elif kind == "dining":
        bed = 0.012 * band(100, 390) + 0.004 * band(490, 950)
        for at, frequency in [(1.6, 960), (4.8, 1240), (8, 1150), (10.3, 860)]:
            bed += 0.017 * envelope(at, .045) * np.sin(2 * np.pi * frequency * time)
            bed += 0.009 * envelope(at, .03) * band(900, 2500)
    elif kind == "rain":
        # A soft, continuous patter. The filtered circular noise and envelopes
        # are synthesized from scratch; no field recording or thunder sample.
        bed = 0.010 * band(290, 930) + 0.013 * band(850, 3050)
        for at, width in [(1.3, .12), (3.6, .092), (6.2, .13), (8.4, .11), (10.88, .086)]:
            bed += 0.012 * envelope(at, width) * band(1000, 4500)
    else:
        bed = 0.010 * band(55, 230) + 0.004 * band(260, 760)
        for at in [3.5, 4, 9.1, 9.5]:
            bed += 0.014 * envelope(at, .08) * band(150, 650)
    return (np.clip(bed, -.42, .42) * 32767).astype("<i2")


if __name__ == "__main__":
    tracks = ["street", "courtyard", "dining", "interior", "rain"]
    parser = argparse.ArgumentParser()
    parser.add_argument("--track", choices=tracks, action="append")
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    target = args.out or Path(__file__).resolve().parents[1] / "apps/web/public/audio/ambience"
    target.mkdir(parents=True, exist_ok=True)
    for i, name in enumerate(tracks):
        if args.track and name not in args.track:
            continue
        container = io.BytesIO()
        with wave.open(container, "wb") as wav:
            wav.setparams((1, 2, sample_rate, 0, "NONE", "not compressed"))
            wav.writeframes(track(name, 2705 + i).tobytes())
        subprocess.run(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", "pipe:0",
             "-c:a", "libmp3lame", "-b:a", "40k", "-map_metadata", "-1", str(target / f"{name}.mp3")],
            input=container.getvalue(), check=True,
        )
