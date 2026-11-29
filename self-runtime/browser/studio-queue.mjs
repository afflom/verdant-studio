// Dispatch the queued Studio changes (QUEUE.md) through the forge service's `verdantForge.write` (/forge/ on the kernel origin), one commit per step, each made on the
// head the last one left and admitted only when Studio's gate passed on the tree it would commit.
//
//   import { dispatchQueue } from './studio-queue.mjs';
//   const out = await dispatchQueue({ forge: window.verdantForge, pin, gate, constructs, inputs, author });
//
// `forge.tree(capsuleKappa, branch)` gives `{ commit, read(path) → Uint8Array | null, list(prefix) → paths }` for a head,
// the same shape the gate is passed. `author` is "<name> <<address>>"; `time` is unix seconds. The history must already
// be held in this origin's OPFS (pin.json and data shards 0..k-1). A step whose write is
// refused stops the queue, and what the gate said is returned, so nothing after it lands on a head that lacks it.
// Commits are unsigned until the Genesis Owner's Prism ID exists (VE-88 signPin); write() keeps the parent kappa.

import { overlay, queuedSteps } from './studio-steps.mjs';

// With `combine`, every step is made in order over the last one's output and the whole queue is one commit, judged
// once by the gate on the tree it leaves: one new capsule instead of one for each step.
export async function dispatchQueue({ forge, pin, gate, constructs, inputs = null, adapter = null, extra = null, conformanceDocumentOf = null, author, sign = undefined, now = () => Math.floor(Date.now() / 1000), branch = 'refs/heads/main', only = null, combine = false, onStep = () => {} }) {
  const done = [];
  let head = pin.capsuleKappa;
  if (combine) {
    let tree = await forge.tree(head, branch);
    const all = new Map();
    const messages = [];
    const steps = [...queuedSteps(constructs, inputs, adapter, conformanceDocumentOf), ...(extra ?? [])];
    for (const [name, step] of steps) {
      if (only && !only.includes(name)) continue;
      onStep({ name, stage: 'produce', head });
      const { message, puts } = await step(tree);
      for (const p of puts) all.set(p.path, p.bytes);
      tree = overlay(tree, puts);
      messages.push(`- ${message}`);
    }
    const puts = [...all].map(([path, bytes]) => ({ path, bytes }));
    const message = `verdant_studio self-runtime constructs, in queue order\n\n${messages.join('\n')}`;
    onStep({ name: 'combined', stage: 'write', head, files: puts.map((p) => p.path) });
    const r = await forge.write({ capsuleKappa: head, branch, puts, deletes: [], message, author, time: now(), gates: [gate], ...(sign ? { sign } : {}) });
    if (!r.ok) return { ok: false, done, stopped: 'combined', gates: r.gates };
    done.push({ name: 'combined', message, commit: r.commit, parentCapsuleKappa: r.parentCapsuleKappa, capsuleKappa: r.pin.capsuleKappa, signature: r.signature ?? null, pin: r.pin, gates: r.gates });
    return { ok: true, done, head: r.pin.capsuleKappa };
  }
  for (const [name, step] of queuedSteps(constructs, inputs, adapter, conformanceDocumentOf)) {
    if (only && !only.includes(name)) continue;
    onStep({ name, stage: 'produce', head });
    const { message, puts } = await step(await forge.tree(head, branch));
    onStep({ name, stage: 'write', head, files: puts.map((p) => p.path) });
    const r = await forge.write({ capsuleKappa: head, branch, puts, deletes: [], message, author, time: now(), gates: [gate], ...(sign ? { sign } : {}) });
    if (!r.ok) return { ok: false, done, stopped: name, gates: r.gates };
    done.push({ name, message, commit: r.commit, parentCapsuleKappa: r.parentCapsuleKappa, capsuleKappa: r.pin.capsuleKappa, signature: r.signature ?? null });
    head = r.pin.capsuleKappa;
    onStep({ name, stage: 'written', head, commit: r.commit });
  }
  return { ok: true, done, head };
}
