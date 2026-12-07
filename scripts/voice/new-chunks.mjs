import { build } from 'esbuild';
import fs from 'node:fs';
// Usage: node scripts/voice/new-chunks.mjs <keyPrefix> <name>  -> voice/<name>-chunks.json
const [prefix = 'posture_', name = 'posture'] = process.argv.slice(2);
const entry = `import { VOICE_SCRIPT } from './src/data/voiceScript.ts'; export default VOICE_SCRIPT;`;
const out = await build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node' });
const mod = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
const res = {};
for (const [g, lines] of Object.entries(mod.default)) {
  const p = lines.filter(l => l.key.startsWith(prefix));
  const n = Math.ceil(p.length / 9), size = Math.ceil(p.length / n);
  res[g] = [];
  for (let i = 0; i < p.length; i += size) { const c = p.slice(i, i + size); res[g].push({ keys: c.map(l => l.key), prompt: c.map(l => l.text).join(' <break time="1.5s" /> ') }); }
}
fs.writeFileSync(`voice/${name}-chunks.json`, JSON.stringify(res, null, 1));
for (const c of res.anadriya) console.log(c.keys.length, c.prompt.length, '\n', c.prompt, '\n');
