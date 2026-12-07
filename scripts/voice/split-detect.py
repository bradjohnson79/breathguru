import json, subprocess, re
chunks = json.load(open('../../voice/chunks.json'))
def sil(path):
    out = subprocess.run(['ffmpeg','-hide_banner','-i',path,'-af','silencedetect=noise=-42dB:d=0.2','-f','null','-'],capture_output=True,text=True).stderr
    dur = re.search(r'Duration: (\d+):(\d+):([\d.]+)', out); dur = int(dur[1])*3600+int(dur[2])*60+float(dur[3])
    st = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', out)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
    en += [dur]*(len(st)-len(en))
    return dur, list(zip(st, en))
res = {}
for g, cs in chunks.items():
    for i, c in enumerate(cs):
        n = len(c['keys']); best=None
        for take in ({'anadriya_3':'a'}.get(f'{g}_{i}') or 'ab'):
            dur, ss = sil(f'voice/raw/{g}_{i}_{take}.mp3')
            inner = [(s,e) for s,e in ss if s > 0.05 and e < dur - 0.05]
            if len(inner) < n-1: continue
            ranked = sorted(inner, key=lambda x: x[1]-x[0], reverse=True)
            chosen = sorted(ranked[:n-1]); rest = ranked[n-1:]
            minc = min(e-s for s,e in chosen); maxr = max([e-s for s,e in rest] or [0])
            start = ss[0][1] if ss and ss[0][0] <= 0.05 else 0.0
            end = ss[-1][0] if ss and ss[-1][1] >= dur - 0.05 else dur
            bounds=[start]+[x for s,e in chosen for x in (s,e)]+[end]
            segs=[(bounds[2*k],bounds[2*k+1]) for k in range(n)]
            score = minc - maxr
            if not best or score > best[0]: best=(score, take, minc, maxr, segs)
        res[f'{g}_{i}']={'take':best[1],'segs':best[4]}
        print(g,i,best[1],'minChosen %.2f maxOther %.2f'%(best[2],best[3]), ' '.join('%.2f'%(e-s) for s,e in best[4]))
json.dump(res, open('voice/segs.json','w'))
