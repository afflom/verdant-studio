// Studio's gate in a worker: studio-gate-core.mjs, answering messages (see that file for the messages).
import { openGate, runGate } from './studio-gate-core.mjs';

let opened = null;
onmessage = async ({ data }) => {
  if (data.start) {
    opened = openGate(data.start, (m) => postMessage(m));
    opened.catch((e) => postMessage({ failed: String(e?.message ?? e) }));
    return;
  }
  try { postMessage({ id: data.id, report: await runGate(await opened, data.id, data.gate) }); }
  catch (e) { postMessage({ id: data.id, error: String(e?.stack ?? e?.message ?? e) }); }
};
