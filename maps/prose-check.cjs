/* Prose check for the board maps: node maps/prose-check.cjs [map-id ...]
   Checks map text (not # comments, trial lines or off: reasons) against the written rules in the
   header of maps/early-nsclc/map.txt and About Me/writing-rules.md. It runs on every draft before
   it is shown, with check.cjs and render-check.cjs.
   Fails (exit 1) on:
   - an omission line: a statement that a guideline does not list, cover or mention something (Jonan 2026-11-13)
   - a meta line: a comment on our own reading, a guideline version changelog, or a guideline as the subject ("NCCN recommends")
   - a semicolon or em dash in map text (Jonan 2026-11-10, writing-rules.md)
   - second person (Jonan 2026-11-13, register)
   - vague relational verbs (follows, guides, informs, drives, shapes — excluding literal medical/compound uses),
     inanimate interpretive verbs (reflects, underscores, highlights, showcases), banned AI puffery/fillers,
     vague safety wording, narrative "Emerging" headings, banned shorthand on content lines, US spelling residuals,
     toxicity lines (°) not opening with "Toxicity of note:", and childless untagged verbless ※ caveats
   - a split option: two numbered lines in one step, band or panel that open with the same population or condition
     before the colon ("Good risk: BEP" and "Good risk: EP"). Options for one population are one numbered line,
     each regimen with its own tags (Jonan 2026-11-14, germ cell map)
   Lists for review (no failure):
   - a ・ line that shares most of its words with a sibling or with its parent line (Jonan 2026-11-11, 2026-11-13)
   - a ・ line that gives one value per guideline joined by "or" (Jonan 2026-11-15)
   - adjacent ※ lines sharing >=70% of words (>=5 non-stop words)
   - cross-block ・/※ near-duplicates sharing >=85% of words (>=6 non-stop words)
   - long prose lines (>=40 words excluding 〔...〕 tags)
   - undefined qualifiers ("selected men", "well-selected", "highly selected", "highly select") */
'use strict';
const fs = require('fs'), path = require('path');
const G = '(?:ESMO|NCCN|EHA|ASCO|JSH|JLCS|BSH|PAGA|EBMT|ACCP|ASTRO|JGCA|JSCO|JSMO|CSCO|KSH|ESGO|EAU|AUA|NICE|ASTCT|LYSA|JSGO|KGCA|JSCCR|JPS|JAES|ATA|EANO|ASCO-TORS|ASCO-PARP|ASCO-NACT|CSCO-ASCO|ABC8|St Gallen|STS|KLCA|EASL|AASLD)';
const FAIL = [
  [new RegExp('\\bnot in (?:' + G + '|any guideline)', 'i'), 'omission line'],
  [/\b(?:is|are) not (?:listed|mentioned|addressed)\b|\b(?:is|are) not covered\b(?! by \w+ insurance)|\bnot addressed\b/i, 'omission line'],
  [new RegExp('\\b(?:neither|none)(?: of \\w+)? (?:is|are) (?:in|listed in) ' + G, 'i'), 'omission line'],
  [/\b(?:does|do) not (?:list|mention|cover|address)\b/i, 'omission line'],
  [new RegExp('\\bnot (?:addressed|listed|mentioned|covered|included|graded) (?:in|by) (?:the )?' + G, 'i'), 'omission line'],
  [new RegExp('\\bnot in (?:the )?' + G + ' (?:list|guideline)', 'i'), 'omission line'],
  [/\bin no guideline\b|\bno guideline (?:read )?(?:cites|lists|mentions|covers)\b|\bguidelines? read\b/i, 'meta line'],
  [new RegExp('\\b' + G + ' (?:recommends|suggests|lists|uses|prefers|states|says|notes|favours)\\b'), 'guideline as subject'],
  [/;/, 'semicolon'],
  [/\byou(?:r|rs)?\b/i, 'second person'],
];
const FAIL_PROSE = [
  [/\b(?:reflects?|underscores?|highlights?|showcases?)\b/i, 'interpretive verb'],
  [/\b(?:pivotal|cornerstone|landscape|paradigm|notably|furthermore|moreover|additionally|delve|leverage|harness|robust|nuanced?|mitigate\w*|streamline\w*|holistic|seamless)\b/i, 'banned AI vocabulary'],
  [/\b(?:predates?|predating|set before .+ (?:was reported|were published)|New in NCCN|Moved down from|Not in other guidelines|outside the scope of|No .+ named in|Not among the|not a ranking|Guidelines differ)\b/i, 'meta or changelog line'],
  [/\b(?:well[- ]tolerated|was tolerated|better tolerated|tolerability|may be safer|as tolerated)\b/i, 'vague safety wording'],
  [/—/, 'em dash'],
];
const VAGUE_REL_RX = /\b(?:follows?|guides?|informs?|drives?|shapes?)\b/i;
const VAGUE_REL_ALLOW = /\b(?:SHAPE|follow[- ]?up|followed by|following|image[- ]guided|ultrasound[- ]guided|ct[- ]guided|eus[- ]guided|mri[- ]guided|pet[- ]guided|fluoroscopy[- ]guided|stereotactic[- ]guided|navigation[- ]guided|wire[- ]guided|needle[- ]guided|biopsy[- ]guided|endoscopic[- ]guided|oncogene[- ]driven|mutation[- ]driven|biomarker[- ]driven|driver|guided (?:biopsy|aspiration|drainage|resection|ablation|radiotherapy))\b/gi;
const SHORTHAND_RX = /\b(?:RT|CRT|OS|PFS|DFS|rPFS|pts|mets|tx|Dx|std|not done)\b|\bPS\s+[0-4]\b|5-FU\/LV/;
const US_SPELL_RX = /\b(?:anatomic|Workup|tumors?|favorable|diarrhea|anemia|edema|hemorrhag\w*|randomized|esophag\w*|gastroesophag\w*)\b/i;
const QUALIFIER_RX = /\b(?:selected men|well-selected|highly selected|highly select)\b/i;
const VERB_HINT_RX = /\b(?:is|are|was|were|may|can|should|does|did|has|have|improved|prolonged|reduced|increased|recommended|preferred|considered|avoided|reserved)\b/i;

const STOP = new Set('a an the and or of in on at to for with without by after before is are be as from than then it its this that when where only also which over under no not'.split(' '));
const words = s => new Set(s.replace(/〔[^〕]*〕/g, ' ').toLowerCase().replace(/[^a-z0-9À-ɏ]+/g, ' ').split(' ').filter(w => w && !STOP.has(w)));
const overlap = (a, b) => { if (!a.size || !b.size) return 0; let n = 0; a.forEach(w => { if (b.has(w)) n++; }); return n / Math.min(a.size, b.size); };
const stripTags = s => s.replace(/〔[^〕]*〕/g, '').trim();
const want = process.argv.slice(2);
let bad = 0, review = 0;

for (const dir of fs.readdirSync(__dirname).sort()) {
  const f = path.join(__dirname, dir, 'map.txt');
  if (!fs.existsSync(f) || (want.length && !want.includes(dir))) continue;
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  let inOff = false, block = '', conds = {};
  const stack = [], crossNodes = [];
  let prevCaveat = null;

  lines.forEach((t, k) => {
    if (/^\S/.test(t)) inOff = /^off:/.test(t);
    if (inOff || /^\s*#/.test(t) || !t.trim() || /^\s*[+~*-]\s/.test(t) || /^\s*(?:map|next|join|branch|source|scale):/.test(t)) return;
    const at = dir + '/map.txt:' + (k + 1) + ' ';
    const ind = t.search(/\S/), text = t.trim();
    const isContent = /^[・①-⑳※°|]/.test(text);
    const noTags = stripTags(text);
    const body = noTags.replace(/^[・①-⑳※°]\s*/, '');

    if (!isContent) {
      block = text;
      conds = {};
      prevCaveat = null;
      if (/^(?:(?:panel|band|tree|course):\s*)?Emerging\b/i.test(noTags)) {
        bad++; console.log(at + 'narrative Emerging heading: "' + text.slice(0, 90) + '"');
      }
    }
    const num = text.match(/^[①-⑳]\s*([^:〔]{2,60}):/);
    if (num) {
      const c = num[1].trim().toLowerCase();
      if (conds[c] !== undefined) { bad++; console.log(at + 'split option, same population as line ' + (conds[c] + 1) + ' ("' + num[1].trim() + '"): merge into one numbered line'); }
      else conds[c] = k;
    }
    for (const [re, why] of FAIL) if (re.test(t)) { bad++; console.log(at + why + ': "' + text.slice(0, 90) + '"'); }
    for (const [re, why] of FAIL_PROSE) if (re.test(noTags)) { bad++; console.log(at + why + ': "' + text.slice(0, 90) + '"'); }

    if (VAGUE_REL_RX.test(noTags.replace(VAGUE_REL_ALLOW, ''))) {
      bad++; console.log(at + 'vague relational verb: "' + text.slice(0, 90) + '"');
    }
    if (isContent && SHORTHAND_RX.test(noTags)) {
      bad++; console.log(at + 'banned shorthand: "' + text.slice(0, 90) + '"');
    }
    const spellTarget = noTags.replace(/Japanese Classification of Esophageal Cancer/gi, '');
    if (US_SPELL_RX.test(spellTarget)) {
      bad++; console.log(at + 'US spelling: "' + text.slice(0, 90) + '"');
    }
    if (/^°/.test(text) && !/^°\s*Toxicity of note:/.test(text)) {
      bad++; console.log(at + 'toxicity line missing "Toxicity of note:": "' + text.slice(0, 90) + '"');
    }
    // Childless untagged verbless ※ caveat with no colon and <= 5 words
    if (/^※/.test(text) && !/〔[^〕]*〕/.test(text) && !noTags.includes(':')) {
      const wc = body.split(/\s+/).filter(Boolean).length;
      let hasChild = false;
      for (let j = k + 1; j < lines.length; j++) {
        const nt = lines[j];
        if (!nt.trim() || /^\s*#/.test(nt)) continue;
        if (nt.search(/\S/) >= ind) hasChild = /^\s*・/.test(nt);
        break;
      }
      if (!hasChild && wc <= 5 && !VERB_HINT_RX.test(body)) {
        bad++; console.log(at + 'empty caveat without clinical statement: "' + text.slice(0, 90) + '"');
      }
    }

    // Review checks (exit 0)
    if (/^[・①-⑳※°]/.test(text) && body.split(/\s+/).filter(Boolean).length >= 40) {
      review++; console.log(at + 'review, long prose line (' + body.split(/\s+/).filter(Boolean).length + ' words): "' + text.slice(0, 80) + '"');
    }
    if (QUALIFIER_RX.test(noTags)) {
      review++; console.log(at + 'review, undefined qualifier: "' + text.slice(0, 80) + '"');
    }

    while (stack.length && stack[stack.length - 1].ind >= ind) stack.pop();
    const node = { ind, text, k, block, w: words(text.replace(/^[・①-⑳※°]\s*/, '')), kids: [] };
    if (/^・/.test(text) && stack.length) {
      const parent = stack[stack.length - 1];
      if (overlap(node.w, parent.w) >= 0.8 && node.w.size >= 4) { review++; console.log(at + 'review, restates its parent line ' + (parent.k + 1) + ': "' + text.slice(0, 80) + '"'); }
      for (const sib of parent.kids) if (overlap(node.w, sib.w) >= 0.8 && Math.min(node.w.size, sib.w.size) >= 4) { review++; console.log(at + 'review, restates line ' + (sib.k + 1) + ': "' + text.slice(0, 80) + '"'); }
      if (/〕,? or [^〔]*〔/.test(text)) { review++; console.log(at + 'review, one value per guideline joined by "or": merge unless the guidelines truly disagree: "' + text.slice(0, 80) + '"'); }
      parent.kids.push(node);
    }
    if (/^※/.test(text)) {
      if (prevCaveat && prevCaveat.block === block && overlap(node.w, prevCaveat.w) >= 0.7 && Math.min(node.w.size, prevCaveat.w.size) >= 5) {
        review++; console.log(at + 'review, adjacent caveat repeats line ' + (prevCaveat.k + 1) + ': "' + text.slice(0, 80) + '"');
      }
      prevCaveat = node;
    }
    if (/^[・※]/.test(text) && node.w.size >= 6) {
      for (const other of crossNodes) {
        if (other.block !== block && overlap(node.w, other.w) >= 0.85 && Math.min(node.w.size, other.w.size) >= 6) {
          review++; console.log(at + 'review, cross-block near-duplicate of line ' + (other.k + 1) + ': "' + text.slice(0, 80) + '"');
          break;
        }
      }
      crossNodes.push(node);
    }
    stack.push(node);
  });
}
console.log(bad ? bad + ' prose failure(s), ' + review + ' line(s) to review' : 'prose check passed, ' + review + ' line(s) to review');
process.exit(bad ? 1 : 0);
