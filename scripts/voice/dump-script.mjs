// Writes voice/script.json: every line each guru says, by clip key.
import { build } from 'esbuild';
import fs from 'node:fs';
const entry = `import { VOICE_SCRIPT } from './src/data/voiceScript.ts'; export default VOICE_SCRIPT;`;
const out = await build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node' });
const mod = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
fs.writeFileSync('voice/script.json', JSON.stringify(mod.default, null, 1));
