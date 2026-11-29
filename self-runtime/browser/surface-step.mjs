// Studio.Agent.Interface.Resource (REQ-UI-PRISM, REQ-AGENT-INTERFACE): the view tree of the Studio UI Prism, published
// as MCP resources, made in the page from the tree it is given. It is the browser form of the publish step
// Ops.lex.tex generated as gui-tree.py, and writes the same bytes: each journey's route, views and actions are read
// from the app's own acceptance vectors (the answers its model gives), and its guards from the build rows of its suite
// in model/ids.toml, so nothing here restates the model. The resource list must be a ListResourcesResult, and each
// journey a ReadResourceResult, of the bound MCP-SCHEMA-2026-07-28; a tree that is not is refused with its problems.
//
//   import { surfaceOf, surfaceStep } from './surface-step.mjs';
//   const { ok, problems, puts, journeys } = surfaceOf({ vectors, idsToml, schema, parseRegister });
//
// `vectors` are the model's acceptance vectors, `[{ request: Uint8Array, response: Uint8Array }]`, in the order the
// model states them (prism-code modelProgram(snapshot).application.acceptanceVectors). `parseRegister` is prism-code's
// TOML reader for the register (contract-rules.mjs). The puts are surface/mcp-resources.json and
// surface/gui/<journey>.json, beside the surface/mcp-tools.json the tree already holds.

const TAB = '\t';
const SCHEMA_PATH = 'authorities/MCP-SCHEMA-2026-07-28/schema.json';

// JSON as Python's json.dumps(value, sort_keys=True) writes it: ", " and ": " separators, every key sorted, and every
// character past ASCII written as \uXXXX (UTF-16 code units), so the bytes are those the publish step wrote.
export function pyJson(value) {
  if (value === null) return 'null';
  if (value === true) return 'true';
  if (value === false) return 'false';
  if (typeof value === 'number') {
    if (!Number.isInteger(value)) throw new Error('pyJson writes integers only');
    return String(value);
  }
  if (typeof value === 'string') {
    let out = '"';
    for (let i = 0; i < value.length; i++) {
      const c = value.charCodeAt(i);
      if (c === 0x22) out += '\\"';
      else if (c === 0x5c) out += '\\\\';
      else if (c === 0x0a) out += '\\n';
      else if (c === 0x0d) out += '\\r';
      else if (c === 0x09) out += '\\t';
      else if (c === 0x08) out += '\\b';
      else if (c === 0x0c) out += '\\f';
      else if (c < 0x20 || c > 0x7e) out += '\\u' + c.toString(16).padStart(4, '0');
      else out += value[i];
    }
    return out + '"';
  }
  if (Array.isArray(value)) return '[' + value.map(pyJson).join(', ') + ']';
  const keys = Object.keys(value).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return '{' + keys.map((k) => pyJson(k) + ': ' + pyJson(value[k])).join(', ') + '}';
}

const TYPES = { object: (v) => v !== null && typeof v === 'object' && !Array.isArray(v), array: Array.isArray, string: (v) => typeof v === 'string', boolean: (v) => typeof v === 'boolean', null: (v) => v === null };
const numeric = (v) => typeof v === 'number';
const pyRepr = (v) => (Array.isArray(v) ? '[' + v.map(pyRepr).join(', ') + ']' : typeof v === 'string' ? `'${v}'` : String(v));

// The subset of JSON Schema the publish step checks: $ref, type, enum, const, required, properties,
// additionalProperties and items, with the same problem texts.
function check(defs, value, rule, where, problems) {
  if (rule === null || typeof rule !== 'object' || Array.isArray(rule)) return;
  if ('$ref' in rule) check(defs, value, defs[rule.$ref.split('/').pop()], where, problems);
  let kinds = rule.type;
  if (kinds !== undefined) {
    kinds = Array.isArray(kinds) ? kinds : [kinds];
    const fits = kinds.some((k) => ((k === 'number' || k === 'integer') && numeric(value)) || (k in TYPES && TYPES[k](value)));
    if (!fits) { problems.push(`${where} is not of type ${pyRepr(kinds)}`); return; }
  }
  if ('enum' in rule && !rule.enum.some((e) => JSON.stringify(e) === JSON.stringify(value))) problems.push(`${where} is not one of ${pyRepr(rule.enum)}`);
  if ('const' in rule && JSON.stringify(rule.const) !== JSON.stringify(value)) problems.push(`${where} is not ${pyRepr(rule.const)}`);
  if (TYPES.object(value)) {
    for (const name of rule.required ?? []) if (!(name in value)) problems.push(`${where} lacks ${name}`);
    const known = rule.properties ?? {};
    for (const [name, item] of Object.entries(value)) {
      if (name in known) check(defs, item, known[name], `${where}.${name}`, problems);
      else if (rule.additionalProperties === false) problems.push(`${where} has ${name}, which the schema does not allow`);
      else check(defs, item, rule.additionalProperties, `${where}.${name}`, problems);
    }
  }
  if (Array.isArray(value) && 'items' in rule) value.forEach((item, i) => check(defs, item, rule.items, `${where}[${i}]`, problems));
}

const partition = (s, sep) => { const at = s.indexOf(sep); return at < 0 ? [s, ''] : [s.slice(0, at), s.slice(at + sep.length)]; };

export function surfaceOf({ vectors, idsToml, schema, parseRegister }) {
  const defs = schema.$defs;
  const text = new TextDecoder('utf-8');
  const rows = parseRegister(idsToml).id ?? [];
  const prefix = `studio${TAB}gui${TAB}`;
  const journeys = new Map();
  for (const v of vectors) {
    const request = text.decode(v.request);
    if (!request.startsWith(prefix)) continue;
    const route = request.slice(prefix.length).split(TAB)[0];
    if (!journeys.has(route)) journeys.set(route, { route: prefix + route + TAB, views: [], actions: new Map() });
    const entry = journeys.get(route);
    for (const line of text.decode(v.response).split('\n')) {
      const [kind, rest] = partition(line, ' ');
      const [name, said] = partition(rest, ': ');
      if (kind === 'journey') { entry.journey = name; entry.title = said; }
      else if (kind === 'view' && !entry.views.includes(name)) entry.views.push(name);
      else if (kind === 'action') {
        if (!entry.actions.has(name)) entry.actions.set(name, []);
        const states = entry.actions.get(name);
        const state = said.split(',')[0];
        if (!states.includes(state)) states.push(state);
      }
    }
  }
  const problems = [];
  const resources = [];
  const reads = new Map();
  const sorted = [...journeys].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  for (const [route, entry] of sorted) {
    const suite = `gui-${route}`;
    const rules = rows.filter((r) => r.suite === suite && r.level === 'build').map((r) => ({ id: r.id, statement: r.statement }));
    const journey = entry.journey ?? route;
    const tree = { journey, title: entry.title ?? '', route: entry.route, views: entry.views, actions: [...entry.actions].map(([name, states]) => ({ name, states: [...states].sort() })), rules };
    if (!tree.views.length || !tree.actions.length || !rules.length) problems.push(`${journey} needs a view, an action and a build rule of suite ${suite}`);
    const uri = `verdant-studio://gui/${journey}`;
    resources.push({ uri, name: journey, title: tree.title, mimeType: 'application/json', description: `The ${journey} journey of the Studio UI Prism: its route, views, actions and guards` });
    reads.set(journey, { cacheScope: 'public', resultType: 'complete', ttlMs: 0, contents: [{ uri, mimeType: 'application/json', text: pyJson(tree) }] });
  }
  const listing = { cacheScope: 'public', resultType: 'complete', ttlMs: 0, resources };
  check(defs, listing, defs.ListResourcesResult, 'resources-list', problems);
  for (const [journey, read] of reads) check(defs, read, defs.ReadResourceResult, `resources-read ${journey}`, problems);
  if (!resources.length) problems.push('the app answers no journey of the Studio UI Prism');
  const enc = new TextEncoder();
  const puts = [{ path: 'surface/mcp-resources.json', bytes: enc.encode(pyJson(listing)) }, ...[...reads].map(([journey, read]) => ({ path: `surface/gui/${journey}.json`, bytes: enc.encode(pyJson(read)) }))];
  return { ok: problems.length === 0, problems, puts: problems.length ? [] : puts, journeys: [...reads.keys()].sort() };
}

// A queue step: reads the tree's model through prism-code (lexleanSnapshot, then modelProgram for the vectors), and
// refuses when the view tree has a problem, so a surface that does not meet the schema never lands.
export function surfaceStep({ lexlean, lexleanSnapshot, modelProgram, parseRegister, isModelFile }) {
  return async (tree) => {
    const files = new Map();
    for (const p of await tree.list('')) if (p.startsWith('app/') && isModelFile(p.slice(4))) files.set('/' + p.slice(4), await tree.read(p));
    const snap = await lexleanSnapshot(lexlean, files);
    if (!snap.ok) throw new Error(`the model does not check: ${snap.message ?? 'no snapshot'}`);
    const vectors = modelProgram(snap.snapshot).application.acceptanceVectors;
    const dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
    const out = surfaceOf({ vectors, idsToml: dec.decode(await tree.read('model/ids.toml')), schema: JSON.parse(dec.decode(await tree.read(SCHEMA_PATH))), parseRegister });
    if (!out.ok) throw new Error(`the GUI view tree ${out.problems.join('; the GUI view tree ')}`);
    return { message: `verdant_studio surface: the Studio UI Prism's journeys as MCP resources (${out.journeys.join(', ')}), valid against MCP-SCHEMA-2026-07-28`, puts: out.puts };
  };
}
