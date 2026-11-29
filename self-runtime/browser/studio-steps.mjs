// The queued Studio changes (self-runtime/QUEUE.md), produced in the browser over the tree `verdantKernel.write`
// commits to. Each step reads the current head and answers `{ message, puts: [{ path, bytes }] }`, so a step is made
// again on whatever head it lands on, never applied as a stale patch.
//
// The rows each construct states are data, in studio-constructs.json. What this file does is lay them into the
// model the way the template contract (R1 to R6) needs them: the module, its route in Contract.lex.tex, its
// acceptance vectors, its stratum row, its model/ids.toml rows and its feature scenarios.

import { viewsStep } from './views-step.mjs';

const enc = new TextEncoder();
const dec = new TextDecoder();
const hexs = (s) => '0x' + Array.from(enc.encode(s), (b) => b.toString(16).padStart(2, '0')).join('');
const lit = (s) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t');
const ESCAPES = { '\\': '\\', '"': '"', "'": "'", n: '\n', t: '\t', r: '\r', 0: '\0' };
const unescape = (s) => s.replace(/\\(.)/g, (_, c) => {
  if (!(c in ESCAPES)) throw new Error(`H"..." holds the escape \\${c}, which this writer does not read`);
  return ESCAPES[c];
});
// H"text" in a template is the text's bytes as a hex literal, which LexLean reads as Bytes.
const conv = (t) => t.replace(/H"((?:[^"\\]|\\.)*)"/g, (_, body) => hexs(unescape(body)));
const once = (text, old, what) => {
  const at = text.indexOf(old);
  if (at < 0 || text.indexOf(old, at + 1) >= 0) throw new Error(`${what}: expected exactly one ${JSON.stringify(old.slice(0, 60))}`);
  return at;
};
const replaceAll = (text, old, next) => text.split(old).join(next);
// JSON as model/strata.json keeps it: compact, every character past ASCII written as \uXXXX.
const asciiJson = (value) => JSON.stringify(value).replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

async function text(tree, path) {
  const bytes = await tree.read(path);
  if (bytes == null) throw new Error(`the tree holds no ${path}`);
  return dec.decode(bytes);
}

/** A tree with puts laid over it, so the next step reads what the last one wrote. */
export function overlay(tree, puts) {
  const held = new Map(puts.map((p) => [p.path, p.bytes]));
  return {
    read: async (path) => (held.has(path) ? held.get(path) : tree.read(path)),
    list: async (prefix = '') => [...new Set([...(await tree.list(prefix)), ...[...held.keys()].filter((p) => p.startsWith(prefix))])].sort(),
  };
}

const ROUTE_ANCHOR = '(if (routed value ' + hexs('studio\tinstance\t') + ')';
const VECTOR_ANCHOR = '(nil Foundation.View.Text.V1.Model::AcceptanceVector)';
const vector = (request, response) => `(cons (record Foundation.View.Text.V1.Model::AcceptanceVector {request := ${hexs(request)}, response := ${hexs(response)}})`;

// The dispatch body gains one closing paren for each route put before the instance route.
function closeDispatch(c) {
  const k = c.indexOf('name: dispatch');
  const b = c.indexOf('body:', k);
  const e = c.indexOf('\n', b);
  const line = c.slice(b, e);
  return c.slice(0, e).replace(/,+$/, '') + ')' + (line.endsWith(',') ? ',' : '') + c.slice(e);
}

/** A construct: one new module of request/answer theorems, routed as studio TAB <route> TAB ... */
export function constructStep(spec) {
  return async (tree) => {
    const M = spec.module + '.';
    const rows = spec.rows;
    const theorems = rows.map((r) => `\ntheorem{\n  name: ${r.name},\n  parameters: [],\n  statement: ((request H"${lit(r.request)}") = H"${lit(r.response)}"),\n  proof: decide{},\n  axioms: [Quot.sound, propext]\n}\n`).join('');
    const module = conv(spec.template + theorems + '\\end{semanticmodule}\n\\end{lexlean}\n');

    const rawStrata = await text(tree, 'model/strata.json');
    const strata = JSON.parse(rawStrata);
    let i = -1;
    strata.forEach((e, k) => { if (e.path.startsWith('app/src/Studio/')) i = k; });
    if (i < 0) throw new Error('model/strata.json has no Studio module to follow');
    strata.splice(i + 1, 0, { path: spec.path, role: spec.role, stratum: 7 });

    let c = await text(tree, 'app/src/Contract.lex.tex');
    once(c, ROUTE_ANCHOR, 'Contract.lex.tex');
    const pre = hexs(`studio\t${spec.route}\t`);
    c = replaceAll(c, ROUTE_ANCHOR, `(if (routed value ${pre}) then (${spec.module}::request (routedValue value ${pre})) else ${ROUTE_ANCHOR}`);
    c = closeDispatch(c);
    once(c, '\\importmodule{Studio.Runtime}', 'Contract.lex.tex');
    c = c.replace('\\importmodule{Studio.Runtime}', () => `\\importmodule{Studio.Runtime}\n\\importmodule{${spec.module}}`);
    const prefix = rows.map((r) => vector(`studio\t${spec.route}\t${r.request}`, r.response) + ' ').join('');
    c = replaceAll(c, VECTOR_ANCHOR, prefix + VECTOR_ANCHOR + ')'.repeat(rows.length));

    let ids = (await text(tree, 'model/ids.toml')).replace(/\n+$/, '') + '\n';
    const given = `    Given the ${spec.noun} model in ${spec.path}`;
    const feature = [...spec.featureHead];
    for (const r of rows) {
      ids += `\n[[id]]\nid = "${r.id}"\nlevel = "build"\nsuite = "${spec.suite}"\nstatement = "${r.statement}"\ntheorems = ["${M}${r.name}"]\n`;
      if (r.rejects) ids += `failure = "${r.response}"\nnegative = "${r.id}"\n`;
      feature.push(`  @${r.id} @build${r.rejects ? ' @rejects' : ''}`, '  Scenario: ' + r.statement, given, "    When prism-code check has Lean's kernel prove " + M + r.name, '    Then ' + r.then, '    And prism-code build replays that request, answered with that answer', '');
    }
    if (spec.extra) {
      const x = spec.extra;
      ids += `\n[[id]]\nid = "${x.id}"\nlevel = "build"\nsuite = "${spec.suite}"\nstatement = "${x.statement}"\ntheorems = [${x.theorems.map((t) => `"${M}${t}"`).join(', ')}]\n`;
      feature.push(`  @${x.id} @build`, '  Scenario: ' + x.statement, given, "    When prism-code check has Lean's kernel prove " + x.theorems.map((t) => M + t).join(' and '), '    Then ' + x.then);
    }
    const puts = [
      [spec.path, module],
      ['model/strata.json', asciiJson(strata) + (rawStrata.endsWith('\n') ? '\n' : '')],
      ['app/src/Contract.lex.tex', c],
      ['model/ids.toml', ids],
      [`features/suites/${spec.suite}.feature`, feature.join('\n').replace(/\n+$/, '') + '\n'],
    ];
    const ids_ = [...rows.map((r) => r.id), ...(spec.extra ? [spec.extra.id] : [])].sort((x, y) => +x.slice(3) - +y.slice(3));
    return { message: `verdant_studio ${spec.module} (${ids_[0]}..${ids_.at(-1)})`, puts: puts.map(([path, t]) => ({ path, bytes: enc.encode(t) })) };
  };
}

// Studio.Project: the maintainer is the Genesis Owner's Prism ID, and a linked identity only mirrors
// (REQ-PRISM-ID-PRIMARY; VS-38, VS-39, VS-277, VS-278).
const REF_NOT = 'refused: {g} is not a Prism ID, and the maintainer of {p} is the Prism ID of its Genesis Owner, who bootstraps it with no GitHub account (VE-70), so an identity linked to a Prism ID, such as a GitHub login, gives no authority in Verdant';
const LINK = '{i} links its {sv} identity {l}, which only pushes and pulls the {sv} mirror of {p} and its content feeds, and gives no access to or authority in Verdant';
const REF_LINK = 'refused: the {sv} identity {l} can be linked only to a Prism ID, and {i} is not one, because Verdant depends only on Verdant';
const fill = (tmpl, v) => tmpl.replace(/\{(\w+)\}/g, (_, k) => v[k]);
const parts = (tmpl, names) => tmpl.split(/(\{\w+\})/).filter(Boolean).map((t) => (t.startsWith('{') ? names[t.slice(1, -1)] : hexs(t)));
const cat = (xs) => xs.slice(0, -1).reduceRight((e, x) => `(prim append ${x} ${e} : Bytes)`, xs.at(-1));
const INV = '0x696e76616c69642072657175657374';
const slice = (s, from, to) => { const a = s.indexOf(from); const b = s.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`Project.lex.tex: no ${from.trim()} before ${to.trim()}`); return [a, b]; };

const PROJECT_DEFINITIONS = `definition{
  name: prismIdName,
  parameters: [name : Bytes],
  result: Bool,
  body: (((prim length 0x707269736d3a : Nat) <? (prim length name : Nat)) && (Studio.Runtime::sameFrom name 0x707269736d3a 0 (prim length 0x707269736d3a : Nat))),
  axioms: [Quot.sound, propext]
}

definition{
  name: notPrismIdRefusal,
  parameters: [studioProject : Bytes, genesis : Bytes],
  result: Bytes,
  body: ${cat(parts(REF_NOT, { g: 'genesis', p: 'studioProject' }))}
}

definition{
  name: maintainer,
  parameters: [studioProject : Bytes, genesis : Bytes],
  result: Bytes,
  body: (if (prismIdName genesis) then (maintainerAnswer studioProject genesis) else (notPrismIdRefusal studioProject genesis)),
  axioms: [Quot.sound, propext]
}

definition{
  name: linkAnswer,
  parameters: [studioProject : Bytes, identity : Bytes, service : Bytes, login : Bytes],
  result: Bytes,
  body: ${cat(parts(LINK, { i: 'identity', sv: 'service', l: 'login', p: 'studioProject' }))}
}

definition{
  name: linkRefusal,
  parameters: [identity : Bytes, service : Bytes, login : Bytes],
  result: Bytes,
  body: ${cat(parts(REF_LINK, { i: 'identity', sv: 'service', l: 'login' }))}
}

definition{
  name: linkRequest,
  parameters: [studioProject : Bytes, identity : Bytes, service : Bytes, login : Bytes],
  result: Bytes,
  body: (if (prismIdName identity) then (linkAnswer studioProject identity service login) else (linkRefusal identity service login)),
  axioms: [Quot.sound, propext]
}

`;

const PROJECT_REQUEST = `definition{
  name: request,
  parameters: [value : Bytes],
  result: Bytes,
  body: (match (Studio.Runtime::split value 9)
    | List.cons verb more => (match more
      | List.cons studioProject more2 => (match more2
        | List.cons subject more3 => (if (Studio.Runtime::same verb 0x6d61696e7461696e6572) then (match more3
          | List.nil => (maintainer studioProject subject)
          | List.cons extra others => INV) else (if (Studio.Runtime::same verb 0x6c696e6b) then (match more3
          | List.cons service more4 => (match more4
            | List.cons login more5 => (match more5
              | List.nil => (linkRequest studioProject subject service login)
              | List.cons extra others => INV)
            | List.nil => INV)
          | List.nil => INV) else (if (Studio.Runtime::same verb 0x616363657373) then (match more3
          | List.cons requester more4 => (match more4
            | List.cons scope more5 => (match more5
              | List.nil => (access studioProject subject requester scope)
              | List.cons extra others => INV)
            | List.nil => INV)
          | List.nil => INV) else INV)))
        | List.nil => INV)
      | List.nil => INV)
    | List.nil => INV),
  axioms: [Quot.sound, propext]
}

`.replace(/INV/g, INV);

const thm = (name, req, rhs) => `theorem{\n  name: ${name},\n  parameters: [],\n  statement: ((request ${hexs(req)}) = ${rhs}),\n  proof: decide{},\n  axioms: []\n}\n`;

const VS38 = `id = "VS-38"\nlevel = "build"\nsuite = "project"\nstatement = "A Verdant Studio project's maintainer, by Studio.Project, is the Prism ID of its Genesis Owner, who bootstraps it with a non-extractable Prism ID and no GitHub account (VE-70 genesisBootstrapValid), because the Prism ID is Verdant's only primary identity (REQ-PRISM-ID-PRIMARY)"\ntheorems = ["Studio.Project.the_genesis_owners_prism_id_maintains_the_project"]\n`;
const VS39 = `id = "VS-39"\nlevel = "build"\nsuite = "project"\nstatement = "Verdant depends only on Verdant, so Studio.Project refuses a maintainer named by anything but a Prism ID, such as a GitHub login, naming it and the project (REQ-PRISM-ID-PRIMARY)"\ntheorems = ["Studio.Project.refuses_a_maintainer_that_is_not_a_prism_id"]\nfailure = "${fill(REF_NOT, { g: 'afflom', p: 'verdant-studio' })}"\nnegative = "VS-39"\n`;
const VS277_278 = `[[id]]\nid = "VS-277"\nlevel = "build"\nsuite = "project"\nstatement = "A GitHub, Google or other identity is linked to a Prism ID, by Studio.Project, as W3C PROV-O wasAttributedTo, only to push and pull that service's mirror and content feeds, and it gives no access to or authority in Verdant (REQ-PRISM-ID-PRIMARY)"\ntheorems = ["Studio.Project.a_linked_identity_only_mirrors"]\n\n[[id]]\nid = "VS-278"\nlevel = "build"\nsuite = "project"\nstatement = "Studio.Project refuses to link a service identity to anything but a Prism ID, naming the identity, the service and what it was to be linked to (REQ-PRISM-ID-PRIMARY)"\ntheorems = ["Studio.Project.refuses_to_link_an_identity_to_no_prism_id"]\nfailure = "${fill(REF_LINK, { i: 'alex', sv: 'github', l: 'afflom' })}"\nnegative = "VS-278"\n\n`;

const OLD_INTRO = "  The app answers studio TAB project TAB maintainer TAB PROJECT TAB OWNER TAB PRISMID=LOGIN...\n  with the project's maintainer, and";
const NEW_INTRO = "  The app answers studio TAB project TAB maintainer TAB PROJECT TAB GENESIS with the project's\n  maintainer, studio TAB project TAB link TAB PROJECT TAB PRISMID TAB SERVICE TAB LOGIN with what a\n  linked identity may do, and";
const SCEN_38_39 = `  @VS-38 @build
  Scenario: A Verdant Studio project's maintainer, by Studio.Project, is the Prism ID of its Genesis Owner, who bootstraps it with a non-extractable Prism ID and no GitHub account (VE-70 genesisBootstrapValid), because the Prism ID is Verdant's only primary identity (REQ-PRISM-ID-PRIMARY)
    Given the project model in app/src/Studio/Project.lex.tex
    When prism-code check has Lean's kernel prove Studio.Project.the_genesis_owners_prism_id_maintains_the_project
    Then the Genesis Owner prism:alex maintains verdant-studio
    And prism-code build replays that maintainer request, answered maintainer of verdant-studio: prism:alex

  @VS-39 @build @rejects
  Scenario: Verdant depends only on Verdant, so Studio.Project refuses a maintainer named by anything but a Prism ID, such as a GitHub login, naming it and the project (REQ-PRISM-ID-PRIMARY)
    Given the project model in app/src/Studio/Project.lex.tex
    When prism-code check has Lean's kernel prove Studio.Project.refuses_a_maintainer_that_is_not_a_prism_id
    Then the GitHub login afflom named as the maintainer of verdant-studio is answered with the refusal that names both
    And prism-code build replays that maintainer request, answered with that refusal

`;
const SCEN_277_278 = `  @VS-277 @build
  Scenario: A GitHub, Google or other identity is linked to a Prism ID, by Studio.Project, as W3C PROV-O wasAttributedTo, only to push and pull that service's mirror and content feeds, and it gives no access to or authority in Verdant (REQ-PRISM-ID-PRIMARY)
    Given the project model in app/src/Studio/Project.lex.tex
    When prism-code check has Lean's kernel prove Studio.Project.a_linked_identity_only_mirrors
    Then the github identity afflom linked to prism:alex only pushes and pulls the github mirror of verdant-studio and its content feeds
    And prism-code build replays that link request, answered with what the link may do

  @VS-278 @build @rejects
  Scenario: Studio.Project refuses to link a service identity to anything but a Prism ID, naming the identity, the service and what it was to be linked to (REQ-PRISM-ID-PRIMARY)
    Given the project model in app/src/Studio/Project.lex.tex
    When prism-code check has Lean's kernel prove Studio.Project.refuses_to_link_an_identity_to_no_prism_id
    Then the github identity afflom linked to alex, which is no Prism ID, is answered with the refusal
    And prism-code build replays that link request, answered with that refusal

`;

export function prismIdStep() {
  return async (tree) => {
    const P = 'app/src/Studio/Project.lex.tex';
    let s = await text(tree, P);
    let [a, b] = slice(s, 'definition{\n  name: maintainerOf,', 'definition{\n  name: maintainerAnswer,');
    s = s.slice(0, a) + s.slice(b);
    [a, b] = slice(s, 'definition{\n  name: maintainer,', 'definition{\n  name: isolationRefusal,');
    s = s.slice(0, a) + PROJECT_DEFINITIONS + s.slice(b);
    const r0 = s.indexOf('definition{\n  name: request,');
    const oldRequest = s.slice(r0, s.indexOf('theorem{', r0));
    s = replaceAll(s, oldRequest, PROJECT_REQUEST);
    [a, b] = slice(s, 'theorem{\n  name: the_owners_linked_prism_id_maintains_the_project,', 'theorem{\n  name: refuses_a_request_about_another_project,');
    const T = [
      ['the_genesis_owners_prism_id_maintains_the_project', 'maintainer\tverdant-studio\tprism:alex', `(maintainerAnswer ${hexs('verdant-studio')} ${hexs('prism:alex')})`],
      ['refuses_a_maintainer_that_is_not_a_prism_id', 'maintainer\tverdant-studio\tafflom', `(notPrismIdRefusal ${hexs('verdant-studio')} ${hexs('afflom')})`],
      ['a_linked_identity_only_mirrors', 'link\tverdant-studio\tprism:alex\tgithub\tafflom', `(linkAnswer ${hexs('verdant-studio')} ${hexs('prism:alex')} ${hexs('github')} ${hexs('afflom')})`],
      ['refuses_to_link_an_identity_to_no_prism_id', 'link\tverdant-studio\talex\tgithub\tafflom', `(linkRefusal ${hexs('alex')} ${hexs('github')} ${hexs('afflom')})`],
    ];
    s = s.slice(0, a) + T.map((t) => thm(...t)).join('\n') + '\n' + s.slice(b);

    const C = 'app/src/Contract.lex.tex';
    let c = await text(tree, C);
    const vec = (req, resp) => vector('studio\tproject\t' + req, resp);
    const ms = [...c.matchAll(/\(cons \(record Foundation\.View\.Text\.V1\.Model::AcceptanceVector \{request := 0x73747564696f0970726f6a656374096d61696e[^}]*\}\)/g)];
    if (ms.length !== 2) throw new Error(`Contract.lex.tex: expected two maintainer vectors, found ${ms.length}`);
    const V = [
      ['maintainer\tverdant-studio\tprism:alex', 'maintainer of verdant-studio: prism:alex'],
      ['maintainer\tverdant-studio\tafflom', fill(REF_NOT, { g: 'afflom', p: 'verdant-studio' })],
      ['link\tverdant-studio\tprism:alex\tgithub\tafflom', fill(LINK, { i: 'prism:alex', sv: 'github', l: 'afflom', p: 'verdant-studio' })],
      ['link\tverdant-studio\talex\tgithub\tafflom', fill(REF_LINK, { i: 'alex', sv: 'github', l: 'afflom' })],
    ];
    const [first, second] = ms;
    const end = (m) => m.index + m[0].length;
    c = c.slice(0, first.index) + vec(...V[0]) + c.slice(end(first), second.index) + vec(...V[1]) + '\n    ' + vec(...V[2]) + '\n    ' + vec(...V[3]) + c.slice(end(second));
    const e = c.indexOf(VECTOR_ANCHOR) + VECTOR_ANCHOR.length;
    c = c.slice(0, e) + '))' + c.slice(e);

    let t = await text(tree, 'model/ids.toml');
    const setrow = (vid, fields) => { const x = t.indexOf(`id = "${vid}"\n`); const y = t.indexOf('\n[[id]]', x); if (x < 0 || y < 0) throw new Error(`ids.toml has no row ${vid}`); t = t.slice(0, x) + fields + t.slice(y); };
    setrow('VS-38', VS38);
    setrow('VS-39', VS39);
    let x = t.indexOf('id = "VS-42"\n');
    x = t.lastIndexOf('[[id]]', x - '[[id]]'.length);
    t = t.slice(0, x) + VS277_278 + t.slice(x);

    const F = 'features/suites/project.feature';
    let f = await text(tree, F);
    f = replaceAll(f, OLD_INTRO, NEW_INTRO);
    let fa = f.indexOf('  @VS-38'); const fb = f.indexOf('  @VS-40');
    f = f.slice(0, fa) + SCEN_38_39 + f.slice(fb);
    fa = f.indexOf('  @VS-42');
    f = f.slice(0, fa) + SCEN_277_278 + f.slice(fa);
    return { message: 'verdant_studio Studio.Project: the maintainer is the Genesis Owner Prism ID; linked identities only mirror (VS-38, VS-39, VS-277, VS-278)', puts: [[P, s], [C, c], ['model/ids.toml', t], [F, f]].map(([path, v]) => ({ path, bytes: enc.encode(v) })) };
  };
}

/** Rows appended to the queue files the stage ops admit from (model/queue/*.jsonl). */
export function queueStep(rows, message) {
  return async (tree) => {
    const puts = [];
    for (const [path, lines] of Object.entries(rows)) {
      if (!lines.length) continue;
      const was = await tree.read(path);
      const head = was ? dec.decode(was) : '';
      const body = head + (head && !head.endsWith('\n') ? '\n' : '') + lines.map((l) => l.replace(/\n+$/, '') + '\n').join('');
      puts.push({ path, bytes: enc.encode(body) });
    }
    return { message, puts };
  };
}

/**
 * A step followed by CONFORMANCE.md made again from the register it leaves (R1), with prism-code's own
 * `conformanceDocumentOf` (contract-rules.mjs), so the generated document never trails model/ids.toml.
 */
export function withConformance(step, conformanceDocumentOf) {
  return async (tree) => {
    const made = await step(tree);
    const after = overlay(tree, made.puts);
    const held = {};
    for (const f of ['model/ids.toml', 'model/authorities.toml', 'model/ledger.toml']) {
      const b = await after.read(f);
      held[f] = b == null ? null : dec.decode(b);
    }
    const doc = conformanceDocumentOf({ text: (p) => (p in held ? held[p] : null) });
    const puts = made.puts.filter((p) => p.path !== 'CONFORMANCE.md');
    const was = await tree.read('CONFORMANCE.md');
    if (was == null || dec.decode(was) !== doc) puts.push({ path: 'CONFORMANCE.md', bytes: enc.encode(doc) });
    return { ...made, puts };
  };
}

/** Files Studio keeps as they are given, `{ path: bytes }`, such as the GitHub import adapter. */
export function filesStep(files, message) {
  return async () => ({ message, puts: Object.entries(files).map(([path, bytes]) => ({ path, bytes: typeof bytes === 'string' ? enc.encode(bytes) : bytes })) });
}

/** The queue in order (QUEUE.md steps 1 to 8, then the import adapter), from studio-inputs.json and studio-constructs.json. */
export function queuedSteps(constructs, inputs = null, adapter = null, conformanceDocumentOf = null) {
  const steps = [
    ...(inputs ? [['inputs', queueStep(inputs, 'verdant_studio queue the decisions and admissions of the self-runtime constructs')]] : []),
    ['prism-id', prismIdStep()],
    ['change', constructStep(constructs.change)],
    ['kernel', constructStep(constructs.kernel)],
    ['conversation', constructStep(constructs.conversation)],
    ['review', constructStep(constructs.review)],
    ['revision', constructStep(constructs.revision)],
    ...(constructs.views ? [['views', viewsStep(constructs.views.template)]] : []),
    ['import', constructStep(constructs.import)],
    ...(adapter ? [['import-adapter', filesStep(adapter, 'verdant_studio the GitHub import adapter for Studio.Import (forge/import/ADAPTER.md)')]] : []),
  ];
  return conformanceDocumentOf ? steps.map(([name, step]) => [name, withConformance(step, conformanceDocumentOf)]) : steps;
}
