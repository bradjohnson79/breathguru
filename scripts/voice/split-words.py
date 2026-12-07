# Splits a batch on ElevenLabs' word timestamps instead of silences (better for short, soft
# syllables like "Aaah." that fall under the silence threshold). Takes the poll results JSON
# files saved from creative_get_flow_run_status and uses the same take the URL list named.
# Usage: python3 scripts/voice/split-words.py <name> <take-choice.json> <poll.json>...
import json, re, shutil, subprocess, sys, numpy as np
NAME, CHOICE, polls = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3:]
chunks = json.load(open(f'voice/{NAME}-chunks.json'))
VO = {'ekQk7Jd05YIqK9EiACpP': 'anadriya', 'YNLjIhmtJGwlU2NyHsiJ': 'rishi', 'Sjuyuep88BdmMqKyUhIy': 'anand'}
norm = lambda s: re.sub(r'\s+', ' ', s).strip()
lit = lambda x: x if not isinstance(x, str) else eval(x)
media = {}
for f in polls:
    for m in json.load(open(f))['media']:
        g = VO[lit(m['voice'])['voice_id']]
        i = next(i for i, c in enumerate(chunks[g]) if norm(c['prompt']) == norm(m['prompt']))
        media.setdefault((g, i), []).append(m)
env = json.load(open('voice/envelopes.json'))
for g, cs in chunks.items():
    rms = {}
    for i, c in enumerate(cs):
        ms = sorted(media[(g, i)], key=lambda m: m['generation_id'])
        take = CHOICE.get(f'{g}_{i}', 'a')
        m = ms['ab'.index(take)]
        words = [w for w in lit(m['words']) if w['type'] == 'word']
        # The break tags come back as words ('<break', 'time=..', '/>'): group the words between them.
        groups, cur, skip = [], [], 0
        for w in words:
            if w['text'].startswith('<break'): groups.append(cur); cur = []; skip = 2; continue
            if skip: skip -= 1; continue
            cur.append(w)
        groups.append(cur)
        assert len(groups) == len(c['keys']) and all(groups), (g, i, len(groups))
        spans = [(gr[0]['start'], gr[-1]['end']) for gr in groups]
        src = f'voice/raw/{NAME}_{g}_{i}{take}.mp3'
        out = []
        for j, (key, (s, e)) in enumerate(zip(c['keys'], spans)):
            prev_e = spans[j - 1][1] if j else 0
            next_s = spans[j + 1][0] if j + 1 < len(spans) else e + 1
            s0 = max((s + prev_e) / 2 if j else 0, s - 0.15)
            e1 = min((e + next_s) / 2, e + 0.45)
            out.append('%.1f' % (e1 - s0))
            dst = f'assets/voices/{g}/{key}.mp3'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{s0:.3f}', '-t', f'{e1 - s0:.3f}', '-i', src, '-af', 'afade=t=in:d=0.02,areverse,afade=t=in:d=0.06,areverse', '-ac', '1', '-ar', '44100', '-b:a', '64k', dst], check=True)
            pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', dst, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
            a = np.frombuffer(pcm, dtype=np.float32); hop = 16000 // 30
            rms[key] = [float(np.sqrt(np.mean(a[q:q + hop] ** 2))) for q in range(0, len(a), hop)]
            for alias in c.get('aliases', {}).get(key, []):
                shutil.copyfile(dst, f'assets/voices/{g}/{alias}.mp3'); rms[alias] = rms[key]
        print(g, i, take, ' '.join(out))
    ref = np.percentile(np.concatenate([np.array(v) for v in rms.values()]), 98)
    for k, v in rms.items():
        env[g][k] = ''.join(str(min(9, int(round(9 * min(1, x / ref) ** 0.8)))) if x / ref > 0.06 else '0' for x in v)
json.dump(env, open('voice/envelopes.json', 'w'))
