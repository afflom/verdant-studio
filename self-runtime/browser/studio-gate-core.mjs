// Studio's gate, in a worker or a page: the check and build `prism-code build` runs, over a tree held in memory, so a change
// that `verdantKernel.write` would make is admitted only when Studio still builds from it (REQ-SELF-HEALING).
//
// Nothing here is Studio's own logic. Every step is a prism-code function a browser can load (prismpm 047c868):
//   - buildFromFiles (journey/build-core.mjs): LexLean checks the model, Lean's kernel proves every theorem, the holo is
//     made from the pinned evaluator guest and replays every acceptance vector;
//   - modelProgram (journey/model-eval.mjs): the acceptance vectors the model states, read from the snapshot the build took;
//   - checkWorkspace (contract-rules.mjs): the template contract's ratchet, R3 theorems and R5 refusals, over text.
// LexLean, the kernel, its library and the guest are each admitted only by the BLAKE3 label prism-code pins.
//
// In:  { start: { lexlean: { url, pin: { kappa, encoding } }, kernel: '<pins.json url>', base: '<prism-code src url/>' } }
//      { id, gate: { model: { '/path': bytes }, workspace: { 'path': text }, skipped: ['path'], prefix } }
// Out: { ready, ms } once, or { failed }; { id, stage } as each stage begins; { id, report } or { id, error }.

let lib = null;
let post = () => {};


async function load(base) {
  const at = (p) => new URL(p, base).href;
  const [toolchain, lexleanCore, proveCore, buildCore, modelGuest, modelEval, contract, opfs, sha] = await Promise.all([
    import(at('journey/toolchain.mjs')), import(at('journey/lexlean-core.mjs')), import(at('journey/prove-core.mjs')),
    import(at('journey/build-core.mjs')), import(at('journey/model-guest.mjs')), import(at('journey/model-eval.mjs')),
    import(at('contract-rules.mjs')), import(at('journey/kappa-opfs.mjs')), import(at('sha256.mjs')),
  ]);
  return { ...toolchain, ...lexleanCore, ...proveCore, ...buildCore, ...modelGuest, ...modelEval, ...contract, ...opfs, ...sha, guestUrl: at(`journey/${modelGuest.EVALUATOR_GUEST.file}`), base };
}

export async function openGate({ lexlean, kernel, base }, onPost = () => {}) {
  post = onPost;
  const started = performance.now();
  lib = await load(base);
  const pins = await (await fetch(kernel)).json();
  const at = (pin) => ({ ...pin, url: new URL(pin.url, kernel).href });
  const admitted = (async () => {
    const response = await fetch(lexlean.url);
    if (!response.ok) throw new Error(`the LexLean executable is not at ${lexlean.url} (${response.status})`);
    return lib.compileAdmitted(response, { label: lexlean.pin.kappa, encoding: lexlean.pin.encoding, what: 'the LexLean executable' });
  })();
  const guest = (async () => {
    const response = await fetch(lib.guestUrl);
    if (!response.ok) throw new Error(`the evaluator guest is not beside prism-code (${response.status})`);
    return lib.admitEvaluator(new Uint8Array(await response.arrayBuffer()));
  })();
  const k = await lib.openKernelFrom({ loader: at(pins.loader), kernel: at(pins.kernel), library: at(pins.library) }, { fetch: (url) => fetch(url), resettable: true });
  const { module } = await admitted;
  const evaluator = await guest;
  // The kernel's verdicts, kept in this origin by the Merkle key of each theorem's declaration and all it rests on
  // (prove-core.mjs proveSnapshot), as model-prove-worker.mjs keeps them: a later gate judges again only what changed.
  // Every kept verdict is one this kernel reached in this origin; none is taken from anywhere else.
  const store = await lib.opfsStore();
  const key = 'sha256:' + await lib.sha256Hex(new TextEncoder().encode(['prism/model-kernel-verdicts/2', pins.loader.kappa, pins.kernel.kappa, pins.library.kappa, lib.LOWERING_LABEL].join('\n')));
  let known = new Map();
  if (!store.off) { try { const name = await store.bound(key); const bytes = name ? await store.get(name) : null; if (bytes) known = new Map(Object.entries(JSON.parse(new TextDecoder().decode(bytes)))); } catch {} }
  const keep = store.off ? null : async (verdicts) => { try { await store.bind(key, await store.put(new TextEncoder().encode(JSON.stringify(Object.fromEntries(verdicts))))); } catch {} };
  post({ ready: true, ms: Math.round(performance.now() - started), remembered: known.size });
  // No kernel-proof record: the gate judges every theorem; the record is a second whole pass a holo carries, and no
  // holo leaves the gate.
  return { module, k, evaluator, prover: lib.kernelProver(k, { known, keep, record: false }) };
}

// The kernel names a theorem with the project's module_prefix; the contract's rows name it Module.name (engine.mjs).
const qualify = (prefix, name) => (prefix && name.startsWith(`${prefix}.`) ? name.slice(prefix.length + 1) : name);

export async function runGate(opened, id, { model, workspace, skipped = [], prefix = null }) {
  const { module, k, evaluator, prover } = await opened;
  const started = performance.now();
  const files = new Map(Object.entries(model).map(([p, b]) => [p, typeof b === 'string' ? new TextEncoder().encode(b) : b]));
  let snapshot = null;
  // The build's own snapshot, taken as it hands the model to the kernel, so the vectors are read without a second run.
  const prove = (input) => { snapshot = input.snapshot; return prover(input); };
  k.reset();
  const built = await lib.buildFromFiles({ files, lexlean: module, evaluator, prove, sources: false, onStage: (stage) => post({ id, stage }) });
  const theorems = built.theorems ?? [];
  const proved = new Map(theorems.map((t) => [qualify(prefix, t.name ?? t.theorem), t]));
  let vectors = null;
  try { vectors = snapshot ? lib.modelProgram(snapshot).application.acceptanceVectors : null; } catch { vectors = null; }
  post({ id, stage: 'contract' });
  const contract = lib.checkWorkspace(workspace, { skipped, proved: built.theorems ? proved : null, vectors });
  const notProved = theorems.filter((t) => !String(t.status).startsWith('proved'));
  const passed = built.ok === true && contract.diagnostics.length === 0 && notProved.length === 0;
  return {
    passed,
    build: { ok: built.ok === true, stage: built.stage, message: built.message, semanticId: built.semanticId ?? null,
      holo: built.holo ? { label: built.holo.label, bytes: built.holo.bytes.length } : null, vectors: built.vectors ?? null,
      diagnostics: (built.diagnostics ?? []).slice(0, 50) },
    theorems: { total: theorems.length, proved: theorems.length - notProved.length, notProved: notProved.slice(0, 50).map((t) => ({ name: t.name, status: t.status })) },
    contract: { applies: contract.applies, spec: contract.spec, judged: contract.judged, diagnostics: contract.diagnostics.slice(0, 50) },
    ms: Math.round(performance.now() - started),
  };
}


/**
 * A recording's answers, replayed against Studio's own holo (replay.mjs experimental_replay): the gate for content
 * Studio.Import admits into another project's history. The holo is built here from Studio's model as the gate builds
 * it, so what admits the records is Studio as it stands at that head, proved and tested in this page.
 */
export async function replayGate(opened, id, { model, recording, prefix = null }) {
  const { module, k, evaluator, prover } = await opened;
  const started = performance.now();
  const files = new Map(Object.entries(model).map(([p, b]) => [p, typeof b === 'string' ? new TextEncoder().encode(b) : b]));
  k.reset();
  const built = await lib.buildFromFiles({ files, lexlean: module, evaluator, prove: prover, sources: false, onStage: (stage) => post({ id, stage }) });
  if (!built.ok || !built.holo) return { passed: false, message: `Studio's holo was not built: ${built.message}` };
  post({ id, stage: 'replay' });
  const r = await new Promise((resolve) => {
    const w = new Worker(new URL('./studio-replay-worker.mjs', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => { w.terminate(); resolve(data); };
    w.onerror = (e) => { w.terminate(); resolve({ error: String(e.message ?? e) }); };
    w.postMessage({ base: lib.base, holo: built.holo.bytes, recording });
  });
  if (r.error) return { passed: false, message: `the replay did not run: ${r.error}` };
  const first = r.first;
  return { passed: r.divergenceCount === 0 && r.events > 0, holo: built.holo.label, events: r.events, divergences: r.divergenceCount, first, ms: Math.round(performance.now() - started) };
}
