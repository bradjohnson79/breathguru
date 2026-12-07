# Splits new batches (e.g. voice/raw/post_<guru>_<i><take>.mp3) into one clip per line
# and merges their lip-sync envelopes into voice/envelopes.json. Run from the repo root.
import json, shutil, subprocess, re, os, sys, numpy as np
# Usage: python3 scripts/voice/split-new.py <name>  (reads voice/<name>-chunks.json and voice/raw/<prefix>_<guru>_<i><take>.mp3)
NAME = sys.argv[1] if len(sys.argv) > 1 else 'posture'
RAW = {'posture': 'post'}.get(NAME, NAME)
chunks = json.load(open(f'voice/{NAME}-chunks.json'))
FORCE = {}  # e.g. {'anadriya_3': 'a'} to pin a take
def sil(path):
    out = subprocess.run(['ffmpeg','-hide_banner','-i',path,'-af','silencedetect=noise=-42dB:d=0.2','-f','null','-'],capture_output=True,text=True).stderr
    dur = re.search(r'Duration: (\d+):(\d+):([\d.]+)', out); dur = int(dur[1])*3600+int(dur[2])*60+float(dur[3])
    st = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', out)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
    en += [dur]*(len(st)-len(en))
    return dur, list(zip(st, en))
env = json.load(open('voice/envelopes.json'))
PAD_IN, PAD_OUT = 0.06, 0.12
for g, cs in chunks.items():
    rms = {}
    for i, c in enumerate(cs):
        n = len(c['keys']); best = None
        for take in FORCE.get(f'{g}_{i}', os.environ.get('TAKES', 'ab')):
            path = f'voice/raw/{RAW}_{g}_{i}{take}.mp3'
            dur, ss = sil(path)
            inner = [(s,e) for s,e in ss if s > 0.05 and e < dur - 0.05]
            if len(inner) < n-1: continue
            ranked = sorted(inner, key=lambda x: x[1]-x[0], reverse=True)
            chosen = sorted(ranked[:n-1]); rest = ranked[n-1:]
            minc = min([e-s for s,e in chosen] or [9]); maxr = max([e-s for s,e in rest] or [0])
            start = ss[0][1] if ss and ss[0][0] <= 0.05 else 0.0
            end = ss[-1][0] if ss and ss[-1][1] >= dur - 0.05 else dur
            b = [start]+[x for s,e in chosen for x in (s,e)]+[end]
            segs = [(b[2*k], b[2*k+1]) for k in range(n)]
            if not best or minc-maxr > best[0]: best = (minc-maxr, take, minc, maxr, segs, path)
        print(g, i, best[1], 'minChosen %.2f maxOther %.2f' % (best[2], best[3]), ' '.join('%.1f' % (e-s) for s,e in best[4]))
        for key, (s, e) in zip(c['keys'], best[4]):
            s0 = max(0, s-PAD_IN); d = (e+PAD_OUT)-s0
            dst = f'assets/voices/{g}/{key}.mp3'
            subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',f'{s0:.3f}','-t',f'{d:.3f}','-i',best[5],'-af','afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse','-ac','1','-ar','44100','-b:a','64k',dst], check=True)
            pcm = subprocess.run(['ffmpeg','-loglevel','error','-i',dst,'-ac','1','-ar','16000','-f','f32le','-'], capture_output=True, check=True).stdout
            a = np.frombuffer(pcm, dtype=np.float32); hop = 16000//30
            rms[key] = [float(np.sqrt(np.mean(a[k:k+hop]**2))) for k in range(0, len(a), hop)]
            # Lines shared word for word by other lessons are recorded once and copied.
            for alias in c.get('aliases', {}).get(key, []):
                shutil.copyfile(dst, f'assets/voices/{g}/{alias}.mp3')
                rms[alias] = rms[key]
    ref = np.percentile(np.concatenate([np.array(v) for v in rms.values()]), 98)
    for k, v in rms.items():
        env[g][k] = ''.join(str(min(9, int(round(9*min(1, x/ref)**0.8)))) if x/ref > 0.06 else '0' for x in v)
json.dump(env, open('voice/envelopes.json', 'w'))
