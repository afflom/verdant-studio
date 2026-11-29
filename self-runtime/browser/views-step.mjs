// QUEUE.md step 9: Studio's forge views (VS-320..359), Studio.Gui.Inbox, Change, History, Code, Chat and Forge,
// made in the browser over the head the queue left. Same shape as studio-steps.mjs: viewsStep(template)(tree) answers
// { message, puts: [{ path, bytes }] }, where template is the text of forge/views/Views.tmpl.
//
// The expected answers come from a mirror of the model; prism-code check proves each one in Lean's kernel, so a mirror
// that drifts from the model fails the gate instead of passing. CONFORMANCE.md is left to the dispatcher.

const enc = new TextEncoder();
const dec = new TextDecoder();
const hexs = (s) => '0x' + Array.from(enc.encode(s), (b) => b.toString(16).padStart(2, '0')).join('');
const lit = (s) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t');
const ESCAPES = { '\\': '\\', '"': '"', "'": "'", n: '\n', t: '\t', r: '\r', 0: '\0' };
const unescape = (s) => s.replace(/\\(.)/g, (_, c) => {
  if (!(c in ESCAPES)) throw new Error(`H"..." holds the escape \\${c}, which this writer does not read`);
  return ESCAPES[c];
});
const conv = (t) => t.replace(/H"((?:[^"\\]|\\.)*)"/g, (_, body) => hexs(unescape(body)));
const count = (text, s) => text.split(s).length - 1;
const replaceOne = (text, old, next, what) => {
  if (count(text, old) !== 1) throw new Error(`${what}: expected exactly one ${JSON.stringify(old.slice(0, 60))}`);
  return text.split(old).join(next);
};
const asciiJson = (value) => JSON.stringify(value).replace(/[\u0080-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
async function text(tree, path) {
  const bytes = await tree.read(path);
  if (bytes == null) throw new Error(`the tree holds no ${path}`);
  return dec.decode(bytes);
}
const rq = (...f) => f.join('\t');
const INV = 'invalid request';
const CONFORMS = 'conforms to WCAG 2.2 success criteria 2.4.2 Page Titled, 2.4.6 Headings and Labels, 3.3.1 Error Identification and 4.1.2 Name, Role, Value';

// ---- mirror of the model ----
const prism = (n) => n.startsWith('prism:') && n.length > 6;
const number = (v) => (v === '' || (v.length > 1 && v[0] === '0') || !/^[0-9]+$/.test(v) ? null : parseInt(v, 10));
const objname = (v) => (v.length === 40 || v.length === 64) && /^[0-9a-f]+$/.test(v);
const rng = (s, c) => (c === 1 ? String(s) : `${s},${c}`);
const anchor = (p, s, c) => (c === 0 ? `${p}#line=${s},${s}` : `${p}#line=${s - 1},${s - 1 + c}`);

function inbox(viewer, admins, entries) {
  let o = 'journey inbox: Changes addressed to you for a verdict, newest first, the ActivityPub inbox of your Prism ID as an ActivityStreams 2.0 OrderedCollection';
  if (!prism(viewer)) return o + '\nview inboxRefused: refused: ' + viewer + ' is not a Prism ID, and an inbox belongs to a Prism ID, never to a linked identity such as a GitHub login (REQ-PRISM-ID-PRIMARY)';
  o += admins.split(',').includes(viewer) ? "\nview inboxStanding: ADMIN, your verdicts count toward the quorum of the project's admins (VE-70 quorumThresholdValid)" : '\nview inboxStanding: NOT AN ADMIN, your verdicts are recorded as comments and count toward no quorum (VE-70)';
  if (entries === '') return o + '\nview inboxEmpty: NOTHING WAITING, no change is addressed to you for a verdict';
  const st = { none: 'awaits your verdict', comment: 'awaits your verdict, and you commented on it', approve: 'you approved it', reject: 'you rejected it' };
  for (const e of entries.split(',')) {
    const f = e.split('=');
    const ref = '\nview inboxRefused: refused: ' + e + ' names no change, its current revision and your verdict on it, written CHANGE=REVISION=none, comment, approve or reject';
    if (f.length !== 3 || number(f[1]) === null || number(f[1]) === 0 || f[0] === '' || !(f[2] in st) || !Object.hasOwn(st, f[2])) { o += ref; continue; }
    o += '\nview inboxItem ' + f[0] + ': revision ' + f[1] + ', ' + st[f[2]] + '\naction open ' + f[0] + ': enabled';
  }
  return o;
}

const CJ = 'journey change: Read and judge a change, its revisions as pushed git commits and its hunks against its base in the git diff format';
const acts = (c, a, j) => { const e = (b) => (b ? ': enabled' : ': disabled'); return '\naction comment' + e(c) + '\naction annotate' + e(a) + '\naction approve' + e(j) + '\naction reject' + e(j); };
const unesc = (l) => l.replace(/%09|%25/g, (m) => (m === '%09' ? '\t' : '%'));
function diffbody(hunks) {
  let o = ''; let path = ''; let on = 0; let nn = 0; let ol = 0; let nl = 0;
  const short = () => o + '\nview hunkRefused: refused: the hunk of ' + path + ' ends before the old and new line counts its header gives (unified diff format)';
  const outside = (line) => o + '\nview hunkRefused: refused: the line ' + line + ' falls outside the old and new line counts of its hunk header (unified diff format)';
  for (const line of hunks.split('\n')) {
    if (line === '') { if (ol === 0 && nl === 0) continue; return short(); }
    const c = line[0];
    if (c === ' ') { if (ol === 0 || nl === 0) return outside(line); o += `\nview kept ${nn}: ${unesc(line)}`; on++; nn++; ol--; nl--; }
    else if (c === '-') { if (ol === 0) return outside(line); o += `\nview removed ${on}: ${unesc(line)}`; on++; ol--; }
    else if (c === '+') { if (nl === 0) return outside(line); o += `\nview added ${nn}: ${unesc(line)}`; nn++; nl--; }
    else if (c === '\\') { o += '\nview noNewline: ' + line; }
    else {
      if (ol || nl) return short();
      const f = line.split(':');
      const hr = '\nview hunkRefused: refused: ' + line + ' is no hunk header, written PATH:OLDSTART:OLDCOUNT:NEWSTART:NEWCOUNT, and no line of a hunk, which begins with a space, - or + (unified diff format)';
      if (f.length !== 5) return o + hr;
      const n = f.slice(1).map(number);
      if (n.includes(null)) return o + hr;
      const [os, oc, ns, nc] = n;
      if ((os === 0 && oc !== 0) || (ns === 0 && nc !== 0) || f[0] === '') return o + "\nview hunkRefused: refused: a hunk's lines are numbered from 1, so a range starts at 0 only when it is empty (unified diff format)";
      path = f[0];
      o += '\nview hunk ' + path + ': @@ -' + rng(os, oc) + ' +' + rng(ns, nc) + ' @@, its new lines at ' + anchor(path, ns, nc) + ' (RFC 5147)';
      on = os; nn = ns; ol = oc; nl = nc;
    }
  }
  if (ol || nl) return short();
  return o;
}
function change(viewer, admins, ch, base, heads, shown, hunks) {
  const ref = (t) => CJ + '\nview changeRefused: refused: ' + t + acts(false, false, false);
  if (!prism(viewer)) return ref(viewer + ' is not a Prism ID, and every reviewer is named by its Prism ID, never by a linked identity such as a GitHub login (REQ-PRISM-ID-PRIMARY)');
  const hs = heads.split(',');
  for (const h of [base, ...hs]) if (!objname(h)) return ref(h + ' is not a git object name, 40 hexadecimal digits under SHA-1 or 64 under SHA-256, so it names no commit of the change (git object format)');
  const s = number(shown);
  if (s === null) return INV;
  if (s === 0) return ref('revision ' + shown + ' is no revision of change ' + ch + ', whose revisions are numbered from 1');
  if (s > hs.length) return ref('revision ' + shown + ' is no revision of change ' + ch + `, which has ${hs.length} revisions`);
  const t = hs.length; const admin = admins.split(',').includes(viewer);
  let o = CJ + `\nview changeTitle: change ${ch}, revision ${s} of ${t} at commit ${hs[s - 1]}, against its base ${base}`;
  if (s !== t) o += `\nview changeSuperseded: SUPERSEDED, revision ${t} supersedes revision ${s}, so verdicts on it are recorded and not counted (VE-70 signingRequestAdmissible)`;
  if (!admin) o += '\nview changeStanding: NOT AN ADMIN, your verdicts count toward no quorum, so approve and reject are disabled and your remarks are comments (VE-70)';
  hs.forEach((h, k) => { o += `\nview revision ${k + 1}: commit ${h}${k + 1 === t ? ', current' : ''}`; });
  const d = diffbody(hunks); const ok = !d.includes('\nview hunkRefused');
  return o + d + acts(true, hunks !== '' && ok, admin && s === t && ok);
}

function history(ch, admins, evs) {
  const J = 'journey history: Follow a change from its first push to its finalization, newest first, each event an activity of its actor (ActivityStreams 2.0, ForgeFed)';
  const E = evs.split(','); const A = admins.split(',');
  const cur = E.filter((e) => e.split('=')[0] === 'push').length;
  if (cur === 0) return J + '\nview historyEmpty: NO REVISION, nothing has been pushed to change ' + ch + '\naction compare: disabled';
  const said = (v, a, r, n) => {
    if (v === 'push') return a + ' pushed revision ' + r + ' (ForgeFed Push)';
    if (v === 'comment') return a + ' commented on revision ' + r + ' (ActivityStreams 2.0 Note)';
    if (v === 'finalize') return a + ' finalized revision ' + r + ' by its mergeCommit signing request (VE-70)';
    if (v === 'approve' || v === 'reject') {
      if (!prism(a)) return 'recorded, not counted: ' + a + ', a linked identity, judged revision ' + r + ' with no Prism ID signature (VE-70 signingRequestAdmissible)';
      if (n !== cur) return 'recorded, not counted: ' + a + (v === 'approve' ? ' approved revision ' : ' rejected revision ') + r + `, and only verdicts on the current revision ${cur} count (VE-70 signingRequestAdmissible)`;
      if (!A.includes(a)) return 'recorded as a comment: ' + a + ', who is not an admin, judged revision ' + r + ' (VE-70)';
      if (v === 'approve') return a + ' approved revision ' + r + ", counted toward the admins' quorum (ActivityStreams 2.0 Accept, VE-70 quorumThresholdValid)";
      return a + ' rejected revision ' + r + ', so its signing request is refused until a new revision is judged (ActivityStreams 2.0 Reject, VE-70)';
    }
    return '';
  };
  const parts = E.map((e, k) => {
    const f = e.split('=');
    const ref = '\nview eventRefused: refused: ' + e + ' is no event of a change, written VERB=ACTOR=REVISION with VERB push, comment, approve, reject or finalize';
    if (f.length !== 3 || number(f[2]) === null) return ref;
    const n = number(f[2]); const s = said(f[0], f[1], f[2], n);
    return s === '' || n === 0 ? ref : `\nview event ${k + 1}: ${s}`;
  });
  const latest = (a) => {
    let v = 'none';
    for (const e of E) { const f = e.split('='); if (f.length >= 3 && number(f[2]) !== null && f[1] === a && number(f[2]) === cur && (f[0] === 'approve' || f[0] === 'reject')) v = f[0]; }
    return v;
  };
  const k = A.filter((a) => latest(a) === 'approve').length;
  return J + `\nview historyOf: change ${ch}, at revision ${cur}` + [...parts].reverse().join('') + `\nview historyQuorum: ${k} of ${A.length} admins approve revision ${cur} by their latest verdict on it (VE-70 quorumThresholdValid)` + (cur >= 2 ? '\naction compare: enabled' : '\naction compare: disabled');
}

const KJ = 'journey code: Browse the tree of a commit and the lines of its files, as git records them (git object format)';
const MODES = { 100644: 'file', 100755: 'executable file', 120000: 'symbolic link', 40000: 'directory', 160000: 'submodule commit' };
const cref = (c) => KJ + '\nview codeRefused: refused: ' + c + ' is not a git object name, 40 hexadecimal digits under SHA-1 or 64 under SHA-256, so it names no commit to browse (git object format)';
function tree(c, p, ents) {
  if (!objname(c)) return cref(c);
  let o = KJ + '\nview codeAt: ' + (p === '' ? 'the root tree' : 'the tree ' + p) + ' at commit ' + c;
  if (ents === '') o += '\nview codeEmpty: EMPTY TREE, the tree has no entries';
  else for (const e of ents.split('/')) {
    const f = e.split(' ');
    const name = f.length > 1 ? e.slice(f[0].length + 1) : '';
    if (f.length < 2 || !Object.hasOwn(MODES, f[0]) || name === '') { o += '\nview entryRefused: refused: ' + e + ' is no tree entry, written MODE NAME with MODE 100644, 100755, 120000, 40000 or 160000 (git object format)'; continue; }
    o += '\nview entry ' + name + ': ' + MODES[f[0]] + ', mode ' + f[0] + '\naction open ' + name + ': enabled';
  }
  return o + '\naction history: enabled';
}
function cfile(c, p, fr, content) {
  if (!objname(c)) return cref(c);
  if (p === '') return KJ + '\nview codeRefused: refused: a file is named by its path in the tree of its commit (git object format)';
  const n = number(fr);
  if (n === null) return KJ + '\nview codeRefused: refused: ' + fr + ' is no line number, and the lines of a file are numbered from 1 (RFC 5147)';
  if (n === 0) return KJ + '\nview codeRefused: refused: 0 is no line number, and the lines of a file are numbered from 1 (RFC 5147)';
  const L = content.split('\n');
  let o = KJ + '\nview codeFile ' + p + ': lines ' + fr + ` to ${n + L.length - 1} at commit ` + c + ', addressed as ' + anchor(p, n, L.length) + ' (RFC 5147)';
  L.forEach((l, k) => { o += `\nview line ${n + k}: ${l || '(blank)'}`; });
  return o + '\naction annotate: enabled\naction history: enabled';
}

const HJ = 'journey chat: Talk with people and agents alike, in a note to yourself, a direct conversation or a group, each sealed to its members (RFC 9420)';
function chat(viewer, members, draft, msgs) {
  if (draft !== 'drafted' && draft !== 'empty') return INV;
  const M = members.split(','); const send = '\naction send: ' + (draft === 'drafted' ? 'enabled' : 'disabled');
  for (const m of M) if (!prism(m)) return HJ + '\nview chatRefused: refused: ' + m + ' is not a Prism ID, and every member of a conversation, human or machine, is named by its Prism ID (REQ-PRISM-ID-PRIMARY)\naction send: disabled';
  if (!M.includes(viewer)) return HJ + '\nview chatRefused: refused: ' + viewer + ' is not a member of the conversation of ' + members + ', so it reads and sends nothing there (RFC 9420 group membership)\naction send: disabled';
  let o = HJ + (M.length === 1 ? '\nview chatKind: NOTE, a conversation of yours alone' : M.length === 2 ? '\nview chatKind: DIRECT, between ' + members : `\nview chatKind: GROUP of ${M.length} members, ` + members);
  if (msgs === '') o += '\nview chatEmpty: NO MESSAGES, nothing has been said here yet';
  else msgs.split('\n').forEach((m, k) => {
    const f = m.split(' '); const bad = '\nview messageRefused: refused: ' + m + ' is no message, written SENDER TEXT with SENDER a Prism ID';
    if (f.length < 2) { o += bad; return; }
    if (!M.includes(f[0])) { o += '\nview messageRefused: refused: ' + f[0] + ' is not a member of this conversation, so its message is not shown (RFC 9420 group membership)'; return; }
    const t = m.slice(f[0].length + 1);
    o += t === '' ? bad : `\nview message ${k + 1} from ${f[0]}: ${t}`;
  });
  return o + send;
}

// ---- requests, answers and claims (the rows of gviews.py) ----
const H1 = '0f1e2d3c4b5a69788796a5b4c3d2e1f00f1e2d3c'; const H2 = '1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d'; const BASE = '9e8d7c6b5a49382716f5e4d3c2b1a0f99e8d7c6b';
const AD = 'prism:alex,prism:kat';
const HUNK = 'app/src/Contract.lex.tex:10:3:10:4\n context\n-old line\n+new line\n+added line\n tail';
const ROWS = [
  ['VS-320', 'inbox', 'inbox_lists_the_changes_awaiting_a_verdict', ['view', 'prism:alex', AD, 'k7f3a=3=none,k2b9c=1=approve'], "An inbox in ActivityPub is the OrderedCollection of activities addressed to an actor, so Studio.Gui.Inbox presents the changes addressed to a Prism ID for a verdict, each with its current revision, the viewer's verdict and an open action", 'prism:alex sees k7f3a awaiting a verdict and k2b9c approved, both openable', false],
  ['VS-321', 'inbox', 'a_non_admin_inbox_counts_toward_no_quorum', ['view', 'prism:maura', AD, 'k7f3a=3=comment'], "Only an admin's verdict counts toward the quorum (VE-70 quorumThresholdValid), so Studio.Gui.Inbox tells a viewer who is not an admin that its verdicts are recorded as comments", 'prism:maura is told its verdicts count toward no quorum', false],
  ['VS-322', 'inbox', 'an_empty_inbox_says_nothing_waits', ['view', 'prism:alex', AD, ''], 'An empty OrderedCollection has no items (ActivityStreams 2.0), so Studio.Gui.Inbox names an empty inbox as one where nothing waits', 'the empty inbox says nothing waits', false],
  ['VS-323', 'inbox', 'refuses_the_inbox_of_a_linked_identity', ['view', 'github:afflom', AD, 'k7f3a=3=none'], "An inbox belongs to an actor's Prism ID, never to a linked identity (REQ-PRISM-ID-PRIMARY), so Studio.Gui.Inbox refuses to present the inbox of a GitHub login", "the GitHub login's inbox is refused", true],
  ['VS-324', 'inbox', 'refuses_an_entry_with_no_verdict', ['view', 'prism:alex', AD, 'k7f3a=3'], "Each inbox item names its change, current revision and the viewer's verdict, so Studio.Gui.Inbox refuses an item that names fewer, and identifies the error in the view (WCAG 2.2 3.3.1)", 'the item with no verdict is refused in the view', true],
  ['VS-325', 'change', 'an_admin_judges_the_current_revision', ['view', 'prism:alex', AD, 'k7f3a', BASE, H1 + ',' + H2, '2', HUNK], "A change page shows the change's revisions as pushed git commits and its hunks against its base in the git diff format, each line numbered as the unified format counts it and each hunk anchored as an RFC 5147 range, so an admin viewing the current revision has comment, annotate, approve and reject enabled (VE-70)", "prism:alex sees both revisions, the hunk's kept, removed and added lines, and every action enabled", false],
  ['VS-326', 'change', 'a_superseded_revision_takes_no_verdict', ['view', 'prism:alex', AD, 'k7f3a', BASE, H1 + ',' + H2, '1', ''], 'A signing request names the one revision it admits (VE-70 signingRequestAdmissible), so Studio.Gui.Change shows a superseded revision as superseded, with approve and reject disabled and comments open', 'revision 1 is shown as superseded with approve and reject disabled', false],
  ['VS-327', 'change', 'a_non_admin_comments_and_never_judges', ['view', 'prism:maura', AD, 'k7f3a', BASE, H1, '1', 'README.md:3:1:3:1\n-old\n+new'], "Only admins' verdicts count (VE-70), so Studio.Gui.Change gives a viewer who is not an admin comment and annotate, never approve or reject", 'prism:maura can comment and annotate but not approve or reject', false],
  ['VS-328', 'change', 'an_added_file_is_numbered_from_one', ['view', 'prism:kat', AD, 'k7f3a', BASE, H1, '1', 'docs/new.md:0:0:1:2\n+# New\n+text'], "In the unified format an added file's hunk runs from the empty range -0,0 and its new lines are numbered from 1 (git diff format), so Studio.Gui.Change numbers them so", 'the added lines are numbered 1 and 2', false],
  ['VS-329', 'change', 'refuses_a_hunk_with_more_lines_than_its_header', ['view', 'prism:alex', AD, 'k7f3a', BASE, H1, '1', 'README.md:3:1:3:1\n-old\n+new\n+extra'], 'A hunk carries exactly the old and new line counts its header gives (unified diff format), so Studio.Gui.Change refuses a hunk with more lines, and disables annotate, approve and reject so nobody judges what the view cannot show', 'the extra line is refused and no verdict is enabled', true],
  ['VS-330', 'change', 'refuses_a_hunk_that_ends_early', ['view', 'prism:alex', AD, 'k7f3a', BASE, H1, '1', 'README.md:3:2:3:2\n same'], 'A hunk carries exactly the line counts its header gives (unified diff format), so Studio.Gui.Change refuses a hunk that ends before them', 'the short hunk is refused', true],
  ['VS-331', 'change', 'refuses_a_head_named_by_a_branch', ['view', 'prism:alex', AD, 'k7f3a', BASE, 'main', '1', ''], 'A revision is a commit named by its git object name (git object format), so Studio.Gui.Change refuses a change whose head is named by a branch and enables no action', 'the branch head is refused', true],
  ['VS-332', 'change', 'refuses_a_revision_the_change_has_not', ['view', 'prism:alex', AD, 'k7f3a', BASE, H1, '4', ''], 'A change has only the revisions pushed to it (ForgeFed Push), so Studio.Gui.Change refuses to show a revision beyond its last', 'revision 4 of a one-revision change is refused', true],
  ['VS-333', 'change', 'refuses_a_linked_identity_as_reviewer', ['view', 'github:afflom', AD, 'k7f3a', BASE, H1, '1', ''], 'Every reviewer is named by its Prism ID (REQ-PRISM-ID-PRIMARY), so Studio.Gui.Change refuses to present a change to a linked identity and enables no action', 'the GitHub login is refused', true],
  ['VS-334', 'history', 'history_counts_only_current_admin_approvals', ['view', 'k7f3a', AD, 'push=prism:kat=1,approve=prism:alex=1,push=prism:kat=2,comment=prism:maura=2,approve=prism:alex=2,approve=prism:maura=2'], "A change's history is the ordered collection of its activities, newest first (ActivityStreams 2.0, ForgeFed Push), and only an admin's latest verdict on the current revision counts toward the quorum (VE-70), so Studio.Gui.History shows every event and tallies only those", 'the stale and non-admin approvals are recorded and one admin approval counts', false],
  ['VS-335', 'history', 'an_imported_verdict_is_recorded_not_counted', ['view', 'k7f3a', AD, 'push=github:usrbinkat=1,approve=github:afflom=1'], 'A verdict imported from a linked identity carries no Prism ID signature (VE-70 signingRequestAdmissible), so Studio.Gui.History records it and counts it toward no quorum', 'the GitHub approval is recorded and not counted', false],
  ['VS-336', 'history', 'a_later_rejection_withdraws_an_approval', ['view', 'k7f3a', AD, 'push=prism:kat=1,approve=prism:alex=1,reject=prism:alex=1'], "An admin's latest verdict on a revision stands (VE-70), so Studio.Gui.History counts no approval from an admin who rejected after approving", 'the withdrawn approval does not count', false],
  ['VS-337', 'history', 'a_change_with_no_push_has_no_history', ['view', 'k7f3a', AD, ''], 'A change opens at its first push (Studio.Revision), so Studio.Gui.History names a change with no push as having no revision, with compare disabled', 'the empty history says nothing was pushed', false],
  ['VS-338', 'history', 'refuses_an_event_that_is_no_activity', ['view', 'k7f3a', AD, 'push=prism:kat=1,merge=prism:alex=1'], 'Each event of a change is one of its activities, a push, comment, approve, reject or finalize (ActivityStreams 2.0, ForgeFed), so Studio.Gui.History refuses any other and identifies it in the view', 'the merge event is refused', true],
  ['VS-339', 'code', 'the_code_browser_lists_a_tree', ['tree', H1, 'app/src', '40000 Studio/100644 Contract.lex.tex/100755 run.sh/120000 latest/160000 vendor'], 'A git tree records each entry as MODE NAME, with modes 100644, 100755, 120000, 40000 and 160000 (git object format), so Studio.Gui.Code lists each entry with its kind and an open action', 'each entry shows its kind and can be opened', false],
  ['VS-340', 'code', 'the_code_browser_shows_lines_to_annotate', ['file', H1, 'README.md', '3', '# Verdant\n\nStudio'], "A file's lines are numbered from 1 and a range of them is addressed as an RFC 5147 fragment, so Studio.Gui.Code shows the lines with their numbers, names a blank line as blank and enables annotate on the range", 'lines 3 to 5 are shown with the blank one named and annotate enabled', false],
  ['VS-341', 'code', 'refuses_an_entry_of_no_git_mode', ['tree', H1, '', '100600 secret'], 'Git records only the tree modes 100644, 100755, 120000, 40000 and 160000 (git object format), so Studio.Gui.Code refuses an entry of any other mode', 'the 100600 entry is refused', true],
  ['VS-342', 'code', 'refuses_a_commit_named_by_a_branch', ['tree', 'main', '', ''], 'A commit is named by its git object name (git object format), so Studio.Gui.Code refuses to browse one named by a branch', 'the branch is refused', true],
  ['VS-343', 'code', 'refuses_line_zero', ['file', H1, 'README.md', '0', 'x'], 'The lines of a file are numbered from 1 (RFC 5147 counts positions before them from 0), so Studio.Gui.Code refuses line 0', 'line 0 is refused', true],
  ['VS-344', 'chat', 'a_group_reads_its_messages', ['view', 'prism:alex', 'prism:alex,prism:kat,prism:agent', 'drafted', 'prism:kat Can you review k7f3a?\nprism:agent Revision 2 is pushed.'], "Humans and agents share one conversation construct, sealed to its members as an MLS group (RFC 9420, Studio.Conversation), so Studio.Gui.Chat shows a group's members and messages to a member, with send enabled once a message is drafted", 'prism:alex reads both messages and can send', false],
  ['VS-345', 'chat', 'a_note_has_one_member', ['view', 'prism:alex', 'prism:alex', 'empty', ''], 'A conversation of one member is a note (Studio.Conversation), so Studio.Gui.Chat names it a note, and keeps send disabled while nothing is drafted', 'the note is named and send is disabled', false],
  ['VS-346', 'chat', 'refuses_a_reader_who_is_no_member', ['view', 'prism:maura', 'prism:alex,prism:kat', 'drafted', ''], 'Only the members of an MLS group read and send its messages (RFC 9420 group membership), so Studio.Gui.Chat refuses a viewer who is not a member', 'prism:maura is refused', true],
  ['VS-347', 'chat', 'refuses_a_member_that_is_no_prism_id', ['view', 'prism:alex', 'prism:alex,github:usrbinkat', 'drafted', ''], 'Every member of a conversation, human or machine, is named by its Prism ID (REQ-PRISM-ID-PRIMARY), so Studio.Gui.Chat refuses a conversation with a linked identity as a member', 'the GitHub login is refused', true],
  ['VS-348', 'chat', 'hides_a_message_from_no_member', ['view', 'prism:alex', 'prism:alex,prism:kat', 'empty', 'prism:bob hello'], 'Only members send into an MLS group (RFC 9420), so Studio.Gui.Chat refuses to show a message whose sender is not a member', "prism:bob's message is not shown", true],
  ['VS-357', 'change', 'a_line_holding_a_tab_is_shown_with_it', ['view', 'prism:alex', AD, 'k7f3a', BASE, H1, '1', 'Makefile:2:1:2:1\n-%09cc -o app\n+%09cc -O2 -o app'], "A line of a hunk is carried on the request with TAB and % percent-encoded as %09 and %25 (RFC 3986 2.1), since the request's fields are TAB-separated, so Studio.Gui.Change shows the line with its TAB restored", 'the Makefile lines are shown with their TABs', false],
  ['VS-358', 'change', 'a_path_keeps_its_percent_encoding', ['view', 'prism:alex', AD, 'k7f3a', BASE, H1, '1', 'docs/a%3Ab.md:0:0:1:1\n+100%25 done'], "A path is a URI path whose ':' is percent-encoded as %3A (RFC 3986 2.1), and the RFC 5147 fragment that anchors its lines is part of that URI, so Studio.Gui.Change keeps the path encoded in the hunk header and its anchor, and restores a literal % in the line", 'the path stays encoded and the line reads 100% done', false],
  ['VS-359', 'change', 'marks_a_last_line_with_no_newline', ['view', 'prism:alex', AD, 'k7f3a', BASE, H1, '1', 'README.md:1:1:1:1\n-a\n\\ No newline at end of file\n+b\n\\ No newline at end of file'], 'In the git diff format a line beginning with a backslash marks that the line before it ends with no newline, and counts toward neither range, so Studio.Gui.Change shows the marker without counting it', 'both markers are shown and the counts still close', false],
];
const MOD = { inbox: ['Studio.Gui.Inbox', inbox], change: ['Studio.Gui.Change', change], history: ['Studio.Gui.History', history], code: ['Studio.Gui.Code', null], chat: ['Studio.Gui.Chat', chat] };
const answer = (j, f) => (j === 'code' ? (f[0] === 'tree' ? tree(...f.slice(1)) : cfile(...f.slice(1))) : MOD[j][1](...f.slice(1)));

function claims() {
  const R = ROWS.map(([i, j, n, f, st, then, rej]) => ({ id: i, module: MOD[j][0], route: j, name: n, request: rq(...f), response: answer(j, f), statement: st, then, rejects: rej }));
  const ADMIN_AGENT = AD + ',prism:agent';
  const SMALL = 'README.md:3:1:3:1\n-old\n+new';
  const crq = rq('view', 'prism:agent', ADMIN_AGENT, 'k7f3a', BASE, H1 + ',' + H2, '2', SMALL);
  const staleq = rq('view', 'prism:agent', ADMIN_AGENT, 'k7f3a', BASE, H1 + ',' + H2, '1', '');
  const X = [
    ['VS-349', 'user', 'an_agent_perceives_a_change_through_its_mcp_resource', rq('perceive', 'agent', 'change', crq), 'perceived by agent through the MCP resource verdant-studio://gui/change\n' + change('prism:agent', ADMIN_AGENT, 'k7f3a', BASE, H1 + ',' + H2, '2', SMALL), 'Agents are Verdant users with the same experience as people (REQ-AGENT-USERS), so an agent perceives the change journey through the MCP resource verdant-studio://gui/change, with the view a person sees', 'the agent reads the same change view through its MCP resource', false],
    ['VS-350', 'user', 'an_agent_cannot_judge_a_superseded_revision', rq('enact', 'agent', 'change', 'approve', staleq), 'refused: the action approve of the change journey is not enabled for this user, so it is not enacted', 'An agent is held to the guards a person is held to (REQ-AGENT-USERS, VE-70 signingRequestAdmissible), so its approve on a superseded revision is refused', "the agent's approve on revision 1 is refused", true],
    ['VS-351', 'user', 'an_agent_comments_over_stitch', rq('enact', 'agent', 'change', 'comment', staleq), 'enacted by agent: the action comment of the change journey, as an MCP tools/call over Stitch by Studio.Agent.Interface.Transport', 'An agent enacts an enabled action as an MCP tools/call over Stitch (Studio.Agent.Interface.Transport), so its comment on a change is enacted', "the agent's comment is enacted over Stitch", false],
  ];
  const ctxRows = { inbox: 0, change: 5, history: 14, code: 19, chat: 24 };
  for (const [j, k] of Object.entries(ctxRows)) {
    X.push([`VS-${352 + X.length - 3}`, 'accessibility', `the_${j}_journey_conforms`, rq('journey', j, ...ROWS[k][3]), CONFORMS, `Every Studio UI journey meets WCAG 2.2 for people and agents alike (Studio.Gui.Accessibility), so the ${j} journey's view tree conforms to its titles, labels, error identification and action states`, `the ${j} view conforms`, false]);
  }
  for (const [i, route, n, req, resp, st, then, rej] of X) R.push({ id: i, module: 'Studio.Gui.Forge', route, name: n, request: req, response: resp, statement: st, then, rejects: rej });
  const CTX = Object.fromEntries(Object.entries(ctxRows).map(([j, k]) => [j, ROWS[k][3]]));
  return { R, CTX };
}

// Lean's kernel traps when decide{} splits a view tree of more than about 450 bytes, so those claims are proved line
// by line, and prism-code build replays the whole request as an acceptance vector.
const LINEWISE = new Set(['VS-353', 'VS-354', 'VS-355']);
const GUARDS = ['Studio.Gui.Forge.an_agent_is_held_to_the_verdict_guards_a_person_is_held_to', 'Studio.Gui.Change.a_superseded_revision_takes_no_verdict'];
const BYGUARD = { 'VS-350': GUARDS, 'VS-351': GUARDS };
const ROLES = {
  'Studio.Gui.Inbox': 'The inbox journey: changes addressed to a Prism ID for a verdict, as an ActivityPub inbox.',
  'Studio.Gui.Change': 'The change journey: revisions as pushed git commits and hunks in the git diff format, with verdict actions under VE-70.',
  'Studio.Gui.History': "The history journey: a change's activities newest first, with the admins' quorum on its current revision.",
  'Studio.Gui.Code': "The code journey: a commit's tree entries and file lines, as git records them, addressed by RFC 5147.",
  'Studio.Gui.Chat': 'The chat journey: one conversation view for people and agents, notes, direct and group, under RFC 9420 membership.',
  'Studio.Gui.Forge': 'Cross-journey claims of the forge journeys: agents perceive and enact them as people do, and each conforms to WCAG 2.2.',
};
const SUITE_HEAD = { 'gui-inbox': 'The inbox journey', 'gui-change': 'The change journey', 'gui-history': 'The history journey', 'gui-code': 'The code journey', 'gui-chat': 'The chat journey', 'gui-forge': 'The forge journeys, as agents use them and as WCAG 2.2 audits them' };
const J5 = ['inbox', 'change', 'history', 'code', 'chat'];
const Mn = { inbox: 'Inbox', change: 'Change', history: 'History', code: 'Code', chat: 'Chat' };

export function viewsStep(template) {
  return async (treeIn) => {
    const { R, CTX } = claims();
    const routeJ = {};
    for (const r of R) if (r.name.startsWith('the_') && r.name.endsWith('_journey_conforms')) routeJ[r.id] = r.name.slice(4, -'_journey_conforms'.length);
    const thm = (r) => {
      if (BYGUARD[r.id]) return '';
      if (LINEWISE.has(r.id)) {
        const L = answer(routeJ[r.id], CTX[routeJ[r.id]]).split('\n');
        const lst = L.map((l) => `(cons H"${lit(l)}" `).join('') + '(nil Bytes)' + ')'.repeat(L.length);
        return `\ntheorem{\n  name: ${r.name},\n  parameters: [],\n  statement: ((Studio.Gui.Accessibility::firstFailure ${lst}) = 0x),\n  proof: decide{},\n  axioms: [Quot.sound, propext]\n}\n`;
      }
      const call = { user: 'Studio.User::request', accessibility: 'Studio.Gui.Accessibility::request' }[r.route] ?? 'request';
      return `\ntheorem{\n  name: ${r.name},\n  parameters: [],\n  statement: ((${call} H"${lit(r.request)}") = H"${lit(r.response)}"),\n  proof: decide{},\n  axioms: [Quot.sound, propext]\n}\n`;
    };
    const out = new Map();
    const read = async (p) => (out.has(p) ? out.get(p) : text(treeIn, p));

    // Modules and their strata rows.
    const pieces = template.split(/^%%%% (\S+)\n/m).slice(1);
    for (let k = 0; k < pieces.length; k += 2) {
      const path = pieces[k]; let src = pieces[k + 1];
      const name = src.match(/\\begin\{lexlean\}\{(\S+)\}/)[1];
      src = src.replace(/\n+$/, '') + '\n' + R.filter((r) => r.module === name).map(thm).join('') + '\\end{semanticmodule}\n\\end{lexlean}\n';
      out.set(path, conv(src));
      const raw = await read('model/strata.json');
      const d = JSON.parse(raw);
      let i = -1; d.forEach((e, x) => { if (e.path.startsWith('app/src/Studio/')) i = x; });
      d.splice(i + 1, 0, { path, role: ROLES[name], stratum: 7 });
      out.set('model/strata.json', asciiJson(d) + (raw.endsWith('\n') ? '\n' : ''));
    }

    // Studio.User: the journeys answer perceive and enact.
    let u = await read('app/src/Studio/User.lex.tex');
    const oldU = '(Studio.Gui.Mirror::request rest) else 0x696e76616c69642072657175657374';
    u = replaceOne(u, oldU, '(Studio.Gui.Mirror::request rest) else ' + J5.map((j) => `(if (Studio.Runtime::same journey ${hexs(j)}) then (Studio.Gui.${Mn[j]}::request rest) else `).join('') + '0x696e76616c69642072657175657374' + ')'.repeat(5), 'User.lex.tex');
    u = u.replace('\\importmodule{Studio.Gui.Mirror}', () => '\\importmodule{Studio.Gui.Mirror}\n' + J5.map((j) => `\\importmodule{Studio.Gui.${Mn[j]}}`).join('\n'));
    out.set('app/src/Studio/User.lex.tex', u);

    // Studio.Gui.View: the onBehalfOf tree and its contexts.
    let v = await read('app/src/Studio/Gui/View.lex.tex');
    const oldj = `(cons ${hexs('coordination')} (cons ${hexs('approval')} (cons ${hexs('instances')} (nil Bytes))))`;
    if (count(v, oldj) !== 2) throw new Error('View.lex.tex: expected the onBehalfOf journeys twice');
    const order = ['coordination', 'chat', 'approval', 'inbox', 'change', 'history', 'code', 'instances'];
    v = v.split(oldj).join(order.map((j) => `(cons ${hexs(j)} `).join('') + '(nil Bytes)' + ')'.repeat(order.length));
    {
      const k = v.indexOf('name: context,'); const b = v.indexOf('body:', k); const e = v.indexOf('\n', b);
      let line = v.slice(b, e);
      const anc = `(if (Studio.Runtime::same journey ${hexs('instances')}) then`;
      line = replaceOne(line, anc, J5.map((j) => `(if (Studio.Runtime::same journey ${hexs(j)}) then ${hexs(rq(...CTX[j]))} else `).join('') + anc, 'View.lex.tex context');
      line = line.replace(/,+$/, '') + ')'.repeat(5) + (line.endsWith(',') ? ',' : '');
      v = v.slice(0, b) + line + v.slice(e);
    }
    out.set('app/src/Studio/Gui/View.lex.tex', v);

    // Contract: routes, the rebuilt onBehalfOf vector and the new vectors.
    let c = await read('app/src/Contract.lex.tex');
    const anchorR = '(if (routed value ' + hexs('studio\tgui\tmirror\t') + ')';
    c = replaceOne(c, anchorR, J5.map((j) => `(if (routed value ${hexs(`studio\tgui\t${j}\t`)}) then (Studio.Gui.${Mn[j]}::request (routedValue value ${hexs(`studio\tgui\t${j}\t`)})) else `).join('') + anchorR, 'Contract.lex.tex');
    {
      const k = c.indexOf('name: dispatch'); const b = c.indexOf('body:', k); const e = c.indexOf('\n', b);
      const line = c.slice(b, e);
      c = c.slice(0, e).replace(/,+$/, '') + ')'.repeat(5) + (line.endsWith(',') ? ',' : '') + c.slice(e);
    }
    c = c.replace('\\importmodule{Studio.Runtime}', () => '\\importmodule{Studio.Runtime}\n' + J5.map((j) => `\\importmodule{Studio.Gui.${Mn[j]}}`).join('\n'));
    const part = (ans) => ans + '\naudit: ' + CONFORMS + '\n';
    const treeReq = hexs('studio\tview\tonBehalfOf');
    const m = c.match(new RegExp(`\\{request := ${treeReq}, response := 0x([0-9a-f]+)\\}`));
    if (!m) throw new Error('Contract.lex.tex: no onBehalfOf vector');
    const oldResp = dec.decode(Uint8Array.from(m[1].match(/../g), (h) => parseInt(h, 16)));
    const ia = oldResp.indexOf('journey approval:'); const ii = oldResp.indexOf('journey instances:');
    const newResp = oldResp.slice(0, ia) + part(answer('chat', CTX.chat)) + oldResp.slice(ia, ii) + ['inbox', 'change', 'history', 'code'].map((j) => part(answer(j, CTX[j]))).join('') + oldResp.slice(ii);
    c = c.split(m[0]).join(`{request := ${treeReq}, response := ${hexs(newResp)}}`);
    const routes = { user: 'studio\tuser\t', accessibility: 'studio\taccessibility\t' };
    const VEC = '(nil Foundation.View.Text.V1.Model::AcceptanceVector)';
    const pfx = R.map((r) => `(cons (record Foundation.View.Text.V1.Model::AcceptanceVector {request := ${hexs((routes[r.route] ?? `studio\tgui\t${r.route}\t`) + r.request)}, response := ${hexs(r.response)}}) `).join('');
    c = c.split(VEC).join(pfx + VEC + ')'.repeat(R.length));
    out.set('app/src/Contract.lex.tex', c);

    // Register: ids and scenarios.
    let ids = (await read('model/ids.toml')).replace(/\n+$/, '') + '\n';
    const feats = new Map();
    for (const r of R) {
      const suite = r.module === 'Studio.Gui.Forge' ? 'gui-forge' : 'gui-' + r.route;
      const th = BYGUARD[r.id] ?? [`${r.module}.${r.name}`];
      ids += `\n[[id]]\nid = "${r.id}"\nlevel = "build"\nsuite = "${suite}"\nstatement = "${r.statement}"\ntheorems = [${th.map((x) => `"${x}"`).join(', ')}]\n`;
      if (r.rejects) ids += `failure = "${lit(r.response)}"\nnegative = "${r.id}"\n`;
      if (!feats.has(suite)) feats.set(suite, { module: r.module, items: [] });
      feats.get(suite).items.push(r);
    }
    out.set('model/ids.toml', ids);
    for (const [suite, { module, items }] of feats) {
      const p = 'app/src/' + module.replace(/\./g, '/') + '.lex.tex';
      const f = ['Feature: ' + suite, '', '  ' + SUITE_HEAD[suite] + ', in ' + p + '.', ''];
      for (const r of items) f.push(`  @${r.id} @build${r.rejects ? ' @rejects' : ''}`, '  Scenario: ' + r.statement, '    Given the model in ' + p, "    When prism-code check has Lean's kernel prove " + (BYGUARD[r.id] ?? [`${r.module}.${r.name}`]).join(' and '), '    Then ' + r.then, '    And prism-code build replays that request, answered with that answer', '');
      out.set(`features/suites/${suite}.feature`, f.join('\n').replace(/\n+$/, '') + '\n');
    }
    const vf = await read('features/suites/view.feature');
    out.set('features/suites/view.feature', vf.replace('the coordination, approval and instances journeys', 'the coordination, chat, approval, inbox, change, history, code and instances journeys'));

    return { message: `verdant_studio Studio's forge views, Studio.Gui.Inbox, Change, History, Code, Chat and Forge (VS-320..VS-${Math.max(...R.map((r) => +r.id.slice(3)))})`, puts: [...out].map(([path, t]) => ({ path, bytes: enc.encode(t) })) };
  };
}
