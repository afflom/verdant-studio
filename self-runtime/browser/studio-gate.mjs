// Studio's gate for `verdantForge.write`: `gates: [studioGate({ worker, ready })]`. It is passed the tree the write would
// commit and answers `{ name, passed, report }`; the write commits only when it passed.
//
// What it judges is what `prism-code check` and `build` judge, run in this browser by studio-gate-worker.mjs:
//   - the model under app/, the files a check reads (model-files.mjs: no dot names, no .md/.json/.log except
//     lake-manifest.json, nothing in target/ or node_modules/, not prism.project), checked, proved and built;
//   - the workspace held as text, under the template contract (contract-rules.mjs, checkWorkspace).
// A file that is not UTF-8 is named to the contract as skipped, as textTree takes it, so it is never judged as text.

export const GATE_NAME = 'studio.prism-code';
const SKIPPED_FOLDERS = ['node_modules', 'target', '.git', '.prism', '.lake', '.lexlean', '.claude', '.agents', 'dist', 'build', 'vendor'];
const MODEL_SKIPPED = ['target', 'node_modules'];
// ignoreBOM keeps a leading byte order mark as text, so textTree's bytes are the committed bytes (R6 checksums).
const strict = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

/** Whether `rel`, a path inside app/, is a file the model's check reads (model-files.mjs, modelFiles). */
export function isModelFile(rel) {
  const parts = rel.split('/');
  if (parts.some((p) => p.startsWith('.'))) return false;
  if (parts.slice(0, -1).some((p) => MODEL_SKIPPED.includes(p))) return false;
  if (rel === 'prism.project') return false;
  const name = parts.at(-1);
  return !/\.(md|json|log)$/.test(name) || name === 'lake-manifest.json';
}

/** The worker, started once: `{ lexlean: { url, pin }, kernel: pins.json url, base: prism-code src/ url }`. */
export function startGateWorker(workerUrl, start) {
  const worker = new Worker(workerUrl, { type: 'module' });
  const ready = new Promise((resolve, reject) => {
    const on = ({ data }) => {
      if (data.ready) { worker.removeEventListener('message', on); resolve(data); }
      else if (data.failed) { worker.removeEventListener('message', on); reject(new Error(data.failed)); }
    };
    worker.addEventListener('message', on);
  });
  worker.postMessage({ start });
  return { worker, ready };
}

/**
 * The same gate on this page's own thread, for a page whose thread has the stack Lean's kernel needs for the model
 * (a worker's stack is fixed by the browser). It answers as the worker does, so `studioGate` takes either.
 */
export function startGateInline(coreUrl, start) {
  const target = new EventTarget();
  const emit = (data) => target.dispatchEvent(Object.assign(new Event('message'), { data }));
  const core = import(coreUrl);
  const opened = core.then((c) => c.openGate(start, emit));
  const ready = opened.then(() => ({ ready: true, inline: true }));
  const worker = {
    addEventListener: (t, f) => target.addEventListener(t, f),
    removeEventListener: (t, f) => target.removeEventListener(t, f),
    postMessage: async ({ id, gate }) => {
      try { const c = await core; emit({ id, report: await c.runGate(opened, id, gate) }); }
      catch (e) { emit({ id, error: String(e?.stack ?? e?.message ?? e) }); }
    },
  };
  return { worker, ready };
}

let next = 0;
const ask = (worker, gate, onStage) => new Promise((resolve, reject) => {
  const id = `gate-${++next}`;
  const on = ({ data }) => {
    if (data.id !== id) return;
    if (data.stage) { onStage(data.stage); return; }
    worker.removeEventListener('message', on);
    if (data.error) reject(new Error(data.error)); else resolve(data.report);
  };
  worker.addEventListener('message', on);
  worker.postMessage({ id, gate });
});

/** The gate function. `tree` is write()'s: `read(path) → bytes`, `list(prefix) → paths`. */
export function studioGate({ worker, ready, onStage = () => {} }) {
  return async (tree) => {
    await ready;
    const paths = (await tree.list('')).map((p) => p.replace(/^\/+/, '')).sort();
    const model = {};
    const workspace = {};
    const skipped = [];
    let prefix = null;
    for (const path of paths) {
      const parts = path.split('/');
      const inModel = parts[0] === 'app' && isModelFile(parts.slice(1).join('/'));
      const inWorkspace = !parts.slice(0, -1).some((p) => SKIPPED_FOLDERS.includes(p));
      if (!inModel && !inWorkspace) continue;
      const bytes = await tree.read(path);
      if (inModel) model['/' + parts.slice(1).join('/')] = bytes;
      if (inWorkspace) {
        try { workspace[path] = strict.decode(bytes); } catch { skipped.push(path); }
      }
      if (path === 'app/lexlean.toml') prefix = /^module_prefix\s*=\s*"([^"]+)"/m.exec(new TextDecoder().decode(bytes))?.[1] ?? null;
    }
    if (!model['/lexlean.toml']) return { name: GATE_NAME, passed: false, report: { message: 'The tree holds no app/lexlean.toml, so there is no Studio model to build.' } };
    const report = await ask(worker, { model, workspace, skipped, prefix }, onStage);
    return { name: GATE_NAME, passed: report.passed, report };
  };
}
