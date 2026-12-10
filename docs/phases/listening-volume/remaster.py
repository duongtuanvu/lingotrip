import array, hashlib, json, math, re, statistics, subprocess, sys
from pathlib import Path

original = Path(sys.argv[1])
target = Path(sys.argv[2])
if target.resolve() == original.resolve():
    raise SystemExit("Output must be separate from the original recordings")
target.mkdir(parents=True, exist_ok=True)
filters = "aresample=176400,volume=2,alimiter=limit=0.84:attack=0.6:release=16:level=false:latency=true,aresample=44100"

def run(*args):
    return subprocess.check_output(args, stderr=subprocess.STDOUT).decode()

def measure(path):
    s=run("ffmpeg","-hide_banner","-nostats","-i",str(path),"-af","ebur128=peak=true,astats","-f","null","-")
    rms = float(re.findall(r"RMS level dB: (-?\d+(?:\.\d+)?)",s)[-1])
    peak = float(re.findall(r"Peak:\s+(-?\d+(?:\.\d+)?) dBFS",s)[-1])
    ticks = int(re.findall(r"Number of samples: (\d+)",s)[-1])
    loudness = re.findall(r"I:\s+(-?\d+(?:\.\d+)?) LUFS",s)[-1]
    return {"rms":round(rms,3),"peak":peak,"ticks":ticks,"lufs":float(loudness)}

def pcm(path):
    signal = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a:0", "-f", "f32le", "-"]
    )
    samples = array.array("f", signal)
    if sys.byteorder != "little":
        samples.byteswap()
    return samples

def shape_agreement(original, remake):
    a, b = pcm(original), pcm(remake)
    if len(a) != len(b):
        raise RuntimeError("Decoded sample count changed")
    return sum(x*y for x,y in zip(a,b)) / math.sqrt(sum(x*x for x in a)*sum(y*y for y in b))

results=[]
for path in sorted(original.glob("*.mp3")):
    out = target/path.name
    attenuation = 0.0
    before = measure(path)
    for n in range(8):
        run("ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(path),"-map","0:a:0","-af",
            filters + f",volume={attenuation:.2f}dB",
            "-c:a","libmp3lame","-b:a","80k","-ac","1","-ar","44100",str(out))
        after = measure(out)
        if after["peak"] <= -1.0:
            break
        attenuation -= after["peak"] + 1.15
    else:
        raise RuntimeError(f"Failed decoded true-peak check: {path.name}")
    if before["ticks"] != after["ticks"] or after["rms"] <= before["rms"]:
        raise RuntimeError(f"Duration changed or no useful boost: {path.name}")
    agreement = shape_agreement(path, out)
    if agreement < 0.95:
        raise RuntimeError(f"Unexpected waveform change: {path.name}")
    results.append({"track":path.name,"zeroLagWaveformSimilarity":round(agreement,4),"original":before,"remastered":after,
                    "gain":round(after["rms"]-before["rms"],3),
                    "loudnessGain":round(after["lufs"]-before["lufs"],2),
                    "postLimiterAttenuationDb":round(attenuation,2),
                    "beforeSha256":hashlib.sha256(path.read_bytes()).hexdigest(),
                    "afterSha256":hashlib.sha256(out.read_bytes()).hexdigest(),
                    "beforeBytes":path.stat().st_size,"afterBytes":out.stat().st_size})
print(json.dumps(results,indent=2,ensure_ascii=False))
print("RMS gain:",*[round(f(i["gain"] for i in results),3) for f in (min,statistics.mean,max)],file=sys.stderr)
print("LUFS gain:",*[round(f(i["loudnessGain"] for i in results),3) for f in (min,statistics.mean,max)],file=sys.stderr)
print("Peaks/slip:",max(i["remastered"]["peak"] for i in results),
      [i["remastered"]["ticks"]-i["original"]["ticks"] for i in results],file=sys.stderr)
print("Bytes:",sum(i["beforeBytes"] for i in results),sum(i["afterBytes"] for i in results),file=sys.stderr)
