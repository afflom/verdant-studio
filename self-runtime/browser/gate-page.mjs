// Studio's gate as a page of Studio's own history, opened through the forge view:
//   /verdant-engine/forge/view/?capsule=<Studio kappa>&path=self-runtime/browser/gate.html
// prism-code is read from the history that holds it, through the view's capsule path (engine VE-96):
//   ./capsule/<prismpm kappa>/<ref>/sdk/npm/prism-code/{src/,wasm/pinned/}
// so its relative imports resolve inside that history. The gate runs in a worker; prism-code's kernel calls go
// through WebAssembly.promising (JSPI), so a stock browser's worker stack is enough. Exposes
// `verdantStudioGate.run()` → the gate's `{ name, passed, report }` on Studio's head, for an agent driving the tab.
import { startGateWorker, studioGate } from './studio-gate.mjs';

// The prism-code Studio is gated with: stitch://verdant/prismpm, branch claude/browser-kernel-stack, pinned at its head 93a572d8.
export const PRISM_CODE = { capsule: 'f4dcbade5e77a21532188a22bc2f6aece4fbb1a454f152f8cce77d0597f70afc', ref: '93a572d84fa4079bc612e9bed6dc38c4b3c34909' };
const LEXLEAN = 'blake3:4f302c18e02a46b0d015c57bd389a0754b301ec876aa7a637f786c4562274ecb';
const KERNEL = { loader: ['blake3:ec13d669b62c9a0223a937e04c3df18235fa67878ca53ba926f75904fe9c4610', 'identity'], kernel: ['blake3:2f254140590074724ca1a8033080e0ae0834a018e06481ad7ccf7de9b80f175a', 'gzip'], library: ['blake3:f5502e3d8e4fd563f8bd352b427883149abd5dca0e6c47002fe686a5ddeae995', 'gzip'] };

const log = document.getElementById('log');
const q = new URLSearchParams(location.search);
// The view serves this page at .../forge/view/tree/<commit>/self-runtime/browser/gate.html.
const view = new URL(location.href.replace(/\/tree\/[0-9a-f]{40}\/.*$/, '/'));
const pc = new URL(`capsule/${q.get('prismpm') || PRISM_CODE.capsule}/${q.get('ref') || PRISM_CODE.ref}/sdk/npm/prism-code/`, view);
const pinned = (k, encoding) => ({ url: new URL(`wasm/pinned/${k.slice(7, 9)}/${k.slice(9)}`, pc).href, kappa: k, encoding });
const kernelPins = Object.fromEntries(Object.entries(KERNEL).map(([n, [k, e]]) => [n, pinned(k, e)]));
const start = { lexlean: { url: pinned(LEXLEAN, 'gzip').url, pin: { kappa: LEXLEAN, encoding: 'gzip' } }, kernel: URL.createObjectURL(new Blob([JSON.stringify(kernelPins)], { type: 'application/json' })), base: new URL('src/', pc).href };

async function run() {
  const forge = window.parent?.verdantForge ?? globalThis.verdantForge;
  if (!forge) throw new Error('open this page through the forge view, which holds Studio');
  const capsule = q.get('studio') || new URLSearchParams(window.parent.location.search).get('capsule');
  const tree = await forge.tree(capsule, q.get('branch') || 'refs/heads/main');
  const { worker, ready } = startGateWorker(new URL('./studio-gate-worker.mjs', import.meta.url).href, start);
  const gate = studioGate({ worker, ready, onStage: (s) => { log.textContent = `Gate stage: ${s}, on ${tree.commit.slice(0, 12)}`; } });
  const r = await gate(tree);
  log.textContent = `${r.passed ? 'Passed' : 'Refused'}: ${r.report?.theorems?.proved ?? 0}/${r.report?.theorems?.total ?? 0} theorems, on ${tree.commit.slice(0, 12)}`;
  return { commit: tree.commit, ...r };
}
globalThis.verdantStudioGate = { run, prismCode: pc.href };
log.textContent = 'Ready: verdantStudioGate.run() gates Studio\'s head in a worker.';
if (q.has('run')) run().catch((e) => { log.textContent = `Not run: ${e?.message ?? e}`; });
