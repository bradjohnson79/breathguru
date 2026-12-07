import json, subprocess, os, numpy as np
chunks = json.load(open('../../voice/chunks.json'))
segs = json.load(open('voice/segs.json'))
OUT='../../assets/voices'
env = {}
PAD_IN, PAD_OUT = 0.06, 0.12
for g, cs in chunks.items():
    os.makedirs(f'{OUT}/{g}', exist_ok=True)
    rms_all = {}
    for i, c in enumerate(cs):
        r = segs[f'{g}_{i}']; src=f'voice/raw/{g}_{i}_{r["take"]}.mp3'
        for key,(s,e) in zip(c['keys'], r['segs']):
            s0=max(0,s-PAD_IN); d=(e+PAD_OUT)-s0
            dst=f'{OUT}/{g}/{key}.mp3'
            subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',f'{s0:.3f}','-t',f'{d:.3f}','-i',src,'-af','afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse','-ac','1','-ar','44100','-b:a','64k',dst],check=True)
            pcm = subprocess.run(['ffmpeg','-loglevel','error','-i',dst,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True,check=True).stdout
            a = np.frombuffer(pcm, dtype=np.float32); hop=16000//30
            fr = [float(np.sqrt(np.mean(a[k:k+hop]**2))) for k in range(0, len(a), hop)]
            rms_all[key]=fr
    ref = np.percentile(np.concatenate([np.array(v) for v in rms_all.values()]), 98)
    env[g] = {k: ''.join(str(min(9, int(round(9*min(1, x/ref)**0.8)))) if x/ref>0.06 else '0' for x in v) for k,v in rms_all.items()}
json.dump(env, open('voice/env.json','w'))
print({g: len(v) for g,v in env.items()})
print(env['anadriya']['welcome_0'])
