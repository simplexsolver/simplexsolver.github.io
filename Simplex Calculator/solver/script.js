/* =====================================================================
   SIMPLEX SOLVER  ·  solver/script.js
   ---------------------------------------------------------------------
   HOW THIS FILE IS ORGANIZED (read top to bottom):
     PART 1  Settings ................ values you can change
     PART 2  Fraction math ........... exact arithmetic (no rounding errors)
     PART 3  Reading the user's text . "2x + 3y"  ->  numbers
     PART 4  The input form .......... add / remove constraint rows
     PART 5  Simplex engine .......... the actual algorithm (no HTML here)
     PART 6  Display helpers ......... turns results into HTML cards
     PART 7  Graph ................... draws the 2-variable graph (SVG)
     PART 8  Solve button ............ connects everything together
   ===================================================================== */


/* =====================================================================
   PART 1 · SETTINGS
   ===================================================================== */
const CFG = {
  objective: '1.5x + 1.2y',                          // example objective
  constraints: [['2x + 3y', '24'], ['6x + 3y', '48']], // example constraints
  decimals: 4,                                       // decimals shown in "Decimal: Z ≈ ..."
  maxIterations: 50                                  // safety stop so the page never freezes
};


/* =====================================================================
   PART 2 · FRACTION MATH
   A fraction is an object {n: numerator, d: denominator}.
   We use fractions instead of decimals so 1/3 never becomes 0.3333...
   ===================================================================== */
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));   // greatest common divisor

// F(n, d) builds a fraction in simplest form, e.g. F(6, 4) -> 3/2
const F = (n, d = 1) => {
  if (d < 0) { n = -n; d = -d; }       // keep the sign on the numerator
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
};

const add = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a, b) => F(a.n * b.n, a.d * b.d);
const div = (a, b) => F(a.n * b.d, a.d * b.n);
const neg = a => F(-a.n, a.d);
const abs = a => F(Math.abs(a.n), a.d);
const sg  = a => Math.sign(a.n);              // sign: -1, 0 or 1
const cmp = (a, b) => sg(sub(a, b));          // -1 if a<b, 0 if equal, 1 if a>b
const toDec = a => a.n / a.d;                 // fraction -> decimal number

// Two ways to turn a fraction into text:
// S = "tableau style"  -> fractions, with ½ ¼ ⅙ symbols for the common ones
const GLYPH = { '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/6': '⅙' };
const S = a => {
  if (a.d === 1) return String(a.n);
  const g = GLYPH[Math.abs(a.n) + '/' + a.d];
  return g ? (a.n < 0 ? '-' : '') + g : a.n + '/' + a.d;
};
// D = "decimal style"  -> 1.5 if the decimal ends, otherwise a fraction like 1/3
const D = a => {
  let d = a.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1 ? String(+toDec(a).toFixed(8)) : a.n + '/' + a.d;
};
const dec = a => toDec(a).toFixed(CFG.decimals).replace(/\.?0+$/, ''); // decimal text


/* =====================================================================
   PART 3 · READING THE USER'S TEXT
   ===================================================================== */

// "1.5" -> 3/2.   "" or "+" -> 1.   "-" -> -1   (so "x" means 1x and "-x" means -1x)
const num = s => {
  s = s.trim();
  if (s === '' || s === '+') return F(1);
  if (s === '-') return F(-1);
  if (isNaN(+s)) throw Error('Can’t read the number “' + s + '”.');
  const k = (s.split('.')[1] || '').length;          // how many digits after the dot
  return F(Math.round(+s * 10 ** k), 10 ** k);       // 1.5 -> 15/10 -> 3/2
};

// Right-hand side must not be empty
const parseRHS = s => {
  if (s.trim() === '') throw Error('A right-hand side is empty.');
  return num(s);
};

// "2x + 3y" -> { x: 2, y: 3 }   (a map of variable name -> coefficient)
function parse(text) {
  const t = text.replace(/\s+/g, '');                // remove all spaces
  if (!t) throw Error('An expression is empty.');
  const re = /([+-]?[\d.]*)([a-z]\w*)/gi;            // one term = optional number + variable name
  const coefs = {};
  let used = 0, match;
  while ((match = re.exec(t))) {
    used += match[0].length;
    const name = match[2];
    coefs[name] = add(coefs[name] || F(0), num(match[1]));
  }
  if (!Object.keys(coefs).length) throw Error('No variables found in “' + t + '”.');
  if (used !== t.length) throw Error('Can’t read “' + text.trim() + '”. Use terms like 2x + 3y.');
  return coefs;
}


/* =====================================================================
   PART 4 · THE INPUT FORM
   ===================================================================== */
const objInput = document.getElementById('obj');
const consBox  = document.getElementById('cons');
const errBox   = document.getElementById('err');
const outBox   = document.getElementById('out');

// Adds one constraint row:  [ left side ]  ≤  [ right side ]  [✕]
function addRow(left = '', right = '') {
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML =
    '<input class="l" placeholder="2x + 3y">' +
    '<div class="op">≤</div>' +
    '<input class="r" placeholder="24">' +
    '<button title="Remove">✕</button>';
  row.querySelector('.l').value = left;
  row.querySelector('.r').value = right;
  row.querySelector('button').onclick = () => row.remove();
  consBox.appendChild(row);
}

// Fills the form with the example from CFG
function loadExample() {
  consBox.innerHTML = '';
  objInput.value = CFG.objective;
  CFG.constraints.forEach(c => addRow(c[0], c[1]));
}

loadExample();
document.getElementById('add').onclick = () => addRow();
document.getElementById('ex').onclick = loadExample;


/* =====================================================================
   PART 5 · SIMPLEX ENGINE
   This part only does math. It never touches the page.
   It takes the model and returns a list of "steps" (one per tableau).

   Tableau layout:   [ variables | slack variables | RHS ]
                     one row per constraint, then the Z row at the bottom.
   ===================================================================== */
function runSimplex(model) {
  const { vars, obj, rows } = model;
  const n = vars.length;                 // number of decision variables (x, y, ...)
  const m = rows.length;                 // number of constraints
  const hdr = [...vars, ...rows.map((_, i) => 's' + (i + 1))];  // column names
  const RHS = n + m;                     // index of the RHS column

  // ---- Build the first tableau ------------------------------------
  // constraint rows: coefficients, then identity matrix for slacks, then RHS
  const T = rows.map((r, i) => [
    ...vars.map(v => r.l[v] || F(0)),
    ...rows.map((_, j) => F(i === j ? 1 : 0)),
    r.r
  ]);
  // Z row: negative objective coefficients (Z - 1.5x - 1.2y = 0), zeros for slacks
  T.push([...vars.map(v => neg(obj[v] || F(0))), ...rows.map(() => F(0)), F(0)]);

  const basic = rows.map((_, i) => 's' + (i + 1));   // starting basic variables = slacks
  const steps = [];
  let status = '';

  while (true) {
    if (steps.length >= CFG.maxIterations) throw Error('Stopped: too many iterations.');

    // ---- Step A: choose ENTERING column = most negative Z-row entry ----
    const z = T[m];
    let pc = -1;
    for (let j = 0; j < RHS; j++) {
      if (sg(z[j]) < 0 && (pc < 0 || cmp(z[j], z[pc]) < 0)) pc = j;
    }

    // ---- Save a snapshot of this tableau (this is what we display) ----
    const values = {};                                   // value of every variable right now
    hdr.forEach(h => (values[h] = F(0)));                // non-basic variables are 0
    basic.forEach((b, i) => (values[b] = T[i][RHS]));    // basic variables equal their RHS
    const step = { table: T.map(r => r.slice()), basic: basic.slice(),
                   pc, pr: -1, ratios: [], elim: null, values, Z: T[m][RHS] };
    steps.push(step);

    if (pc < 0) { status = 'opt'; break; }               // no negatives -> optimal, stop

    // ---- Step B: RATIO TEST -> choose LEAVING row ---------------------
    // ratio = RHS / entry, only for rows where the entry is positive
    let best = null;
    for (let i = 0; i < m; i++) {
      if (sg(T[i][pc]) > 0) {
        const q = div(T[i][RHS], T[i][pc]);
        step.ratios.push({ row: i, ratio: q });
        if (!best || cmp(q, best) < 0) { best = q; step.pr = i; }
      } else {
        step.ratios.push({ row: i, ratio: null });       // row skipped
      }
    }
    if (step.pr < 0) { status = 'unb'; break; }          // no positive entry -> unbounded

    const pr = step.pr;
    const p = T[pr][pc];                                 // the PIVOT ELEMENT
    step.pivot = p;
    step.enter = hdr[pc];
    step.leave = basic[pr];

    // ---- Step C: PIVOT (row operations) -------------------------------
    // We also record every "before" and "after" row so the page can show the arithmetic.
    const elim = { inv: div(F(1), p), pivotOld: T[pr].slice(), pivotNew: null, rows: [] };

    // 1) multiply the pivot row by 1/pivot so the pivot becomes 1
    T[pr] = T[pr].map(v => div(v, p));
    elim.pivotNew = T[pr].slice();

    // 2) make every other entry in the pivot column 0
    for (let i = 0; i <= m; i++) {
      if (i === pr) continue;
      const f = T[i][pc];                                // factor = current entry in pivot column
      const old = T[i].slice();
      if (f.n) T[i] = T[i].map((v, j) => sub(v, mul(f, T[pr][j])));  // row_i = row_i - f * pivot row
      elim.rows.push({ row: i, factor: f, old, nw: T[i].slice() });
    }
    step.elim = elim;
    basic[pr] = hdr[pc];                                 // entering variable becomes basic
  }

  const last = steps[steps.length - 1];
  return { vars, hdr, n, m, RHS, steps, status, values: last.values, Z: last.Z };
}


/* =====================================================================
   PART 6 · DISPLAY HELPERS
   Each function below builds the HTML for ONE block on the page.
   Order on the page:  LP Model -> (Tableau, Pivot Information,
   Pivotal Elimination Steps) repeated -> Solution Verification
   -> summary table -> graph.
   ===================================================================== */

// ---- text helpers ------------------------------------------------------
// terms(): { x: 2, y: -3 } -> " + 2x − 3y"   (uses decimal style, e.g. 1.5x)
function terms(map, names) {
  return names.map(v => {
    const c = map[v] || F(0);
    if (sg(c) === 0) return '';
    const a = D(abs(c));
    const coef = abs(c).d === 1 ? (abs(c).n === 1 ? '' : a) : (a.includes('/') ? '(' + a + ')' : a);
    return (sg(c) < 0 ? ' − ' : ' + ') + coef + v;
  }).join('');
}
// expr(): same as terms() but removes the sign in front of the first term
function expr(map, names) {
  const t = terms(map, names).trim();
  if (!t) return '0';
  return t.startsWith('+') ? t.slice(1).trim() : t.replace(/^−\s*/, '−');
}
// joinSigned(): [{c: coefficient, t: text}] -> "12 + 12"  or  "12 − 4"
const joinSigned = parts =>
  parts.map((p, i) => (sg(p.c) < 0 ? (i ? ' − ' : '−') : (i ? ' + ' : '')) + p.t).join('') || '0';
const valuesText = (values, names) => names.map(h => h + ' = ' + S(values[h])).join(', ');

// ---- LP Model: "what you typed  -->  what the solver uses" -------------
function modelHTML(model) {
  const { vars, rows, obj, objText } = model;
  const slacks = rows.map((_, i) => 's' + (i + 1));
  const names = [...vars, ...slacks];
  const negObj = {};
  vars.forEach(v => (negObj[v] = neg(obj[v] || F(0))));
  const pair = (from, to) => '<div class="pair"><span class="from">' + from +
    '</span><span class="arrow">→</span><span class="to">' + to + '</span></div>';

  // decimals typed by the user (1.5) become fractions (3/2) inside the tableaus
  const conv = [];
  [...vars.map(v => obj[v]), ...rows.flatMap(r => [...vars.map(v => r.l[v]), r.r])].forEach(a => {
    if (a && a.d !== 1 && !D(a).includes('/')) {
      const t = D(a) + ' = ' + S(a);
      if (!conv.includes(t)) conv.push(t);
    }
  });

  return '<h2 class="steps-title">Solution Steps</h2><section class="card"><h2>LP Model</h2>' +
    '<div class="chk"><b>Maximize</b> Z = ' + objText + '</div>' +
    pair(objText, 'Z' + terms(negObj, vars) + ' = 0') +
    rows.map((r, i) => pair(r.text, expr({ ...r.l, ['s' + (i + 1)]: F(1) }, names) + ' = ' + D(r.r))).join('') +
    pair(vars.join(', ') + ' ≥ 0', vars.join(', ') + ' ≥ 0, ' + slacks.join(', ') + ' ≥ 0') +
    '<div class="note"><b>Why these changes?</b> Each “≤” becomes “=” by adding a <b>slack variable</b> ' +
    '(the unused part of a resource). The objective is moved to the left side so every variable is on one side; ' +
    'those numbers become the Z row of the first tableau.' +
    (conv.length ? '<br>Inside the tableaus, decimals are shown as exact fractions: ' + conv.join(', ') + '.' : '') +
    '</div></section>';
}

// ---- The tableau table --------------------------------------------------
// yellow = pivot column, green = pivot row, red circle = pivot element
function tableHTML(step, res) {
  const { hdr, m, RHS } = res;
  const { table: T, basic, pc, pr, ratios } = step;
  let h = '<div class="scroll"><table class="tab"><tr><th>Basic</th>' +
          hdr.map(v => '<th>' + v + '</th>').join('') + '<th>RHS</th><th>Ratio</th></tr>';
  T.forEach((r, i) => {
    h += '<tr><td class="b' + (i === pr ? ' prow' : '') + '">' + (i < m ? basic[i] : 'Z') + '</td>';
    h += r.map((v, j) => {
      const cls = (j === pc ? 'pcol ' : '') + (i === pr ? 'prow' : '');
      const txt = (i === pr && j === pc) ? '<span class="ring">' + S(v) + '</span>' : S(v);
      return '<td class="' + cls + '">' + txt + '</td>';
    }).join('');
    // ratio column: RHS ÷ pivot-column entry (only rows with a positive entry)
    const q = ratios.find(x => x.row === i);
    const ratioTxt = (q && q.ratio) ? S(T[i][RHS]) + ' ÷ ' + S(T[i][pc]) + ' = ' + S(q.ratio) : '-';
    h += '<td class="' + (i === pr ? 'prow' : '') + '">' + ratioTxt + '</td></tr>';
  });
  return h + '</table></div>';
}

// ---- Pivot Information box ---------------------------------------------
function pivotInfoHTML(step, res) {
  const enter = res.hdr[step.pc];
  let h = '<div class="pinfo"><h3>Pivot Information</h3>' +
    '<p>Pivot column: <b>' + enter + '</b> (most negative entry in Z row: ' + S(step.table[res.m][step.pc]) + ')</p>';
  if (step.pr < 0) {
    return h + '<p>Pivot row: none, because every entry in this column is 0 or negative.</p></div>' +
      '<div class="err">Unbounded: Z can grow forever, so there is no optimal solution.</div>';
  }
  return h +
    '<p>Pivot row: <b>' + step.leave + '</b> (smallest positive ratio)</p>' +
    '<p>Pivot element: <b>' + S(step.pivot) + '</b></p>' +
    '<p>Pivotal elimination: multiply 1/k (where k is the pivot, so 1/k = ' + S(step.elim.inv) +
    ') to the entries in the pivot row, then clear the rest of the pivot column.</p></div>';
}

// ---- Pivotal Elimination Steps: every entry, every calculation ---------
// Each COLUMN of this table is one row operation; each ROW is a tableau column.
function elimHTML(step, res) {
  const { hdr, m } = res;
  const e = step.elim, cols = [...hdr, 'RHS'];

  // operation 1: the new pivot row
  const ops = [{
    title: 'New ' + step.enter + ' row',
    how: '= ' + step.leave + ' row × 1/' + S(step.pivot),
    cells: e.pivotOld.map((v, j) => S(v) + '(' + S(e.inv) + ') = ' + S(e.pivotNew[j]))
  }];
  // operations 2...: every other row (including Z)
  e.rows.forEach(r => {
    const name = r.row < m ? step.basic[r.row] : 'Z';
    const zero = sg(r.factor) === 0;
    ops.push({
      title: 'New ' + name + ' row',
      how: zero ? '= ' + name + ' row (factor is 0, no change)'
                : '= ' + name + ' row − (' + S(r.factor) + ') × new ' + step.enter + ' row',
      cells: r.old.map((v, j) => zero ? S(v)
        : S(v) + ' − (' + S(r.factor) + ')(' + S(e.pivotNew[j]) + ') = ' + S(r.nw[j]))
    });
  });

  let h = '<div class="elim"><h3>Pivotal Elimination Steps</h3><div class="scroll"><table><tr><th>Column</th>' +
          ops.map(o => '<th>' + o.title + '<small>' + o.how + '</small></th>').join('') + '</tr>';
  cols.forEach((c, j) => {
    h += '<tr><td class="b">' + c + '</td>' + ops.map(o => '<td>' + o.cells[j] + '</td>').join('') + '</tr>';
  });
  return h + '</table></div></div>';
}

// ---- One block per tableau ---------------------------------------------
function stepHTML(step, k, res) {
  let h = '<section class="card"><h2>Tableau ' + k + (step.pc < 0 ? ' · optimal' : '') + '</h2>' + tableHTML(step, res);
  h += '<div class="note"><b>Solution at this tableau:</b> ' + valuesText(step.values, res.hdr) +
       ', Z = ' + S(step.Z) +
       '<br><small>Basic variables equal their RHS; all other variables are 0.</small></div>';
  if (step.pc < 0) {
    return h + '<div class="note">No negative entries remain in the Z row, so this solution is <b>optimal</b>. We stop.</div></section>';
  }
  h += pivotInfoHTML(step, res);
  if (step.pr >= 0) h += elimHTML(step, res);
  return h + '</section>';
}

// ---- Solution Verification ----------------------------------------------
// one white box with the calculation lines and a True / False result
const checkBox = (title, lines, ok) =>
  '<div class="vcheck"><h3>' + title + '</h3><div class="calc">' + lines.map(l => '<div>' + l + '</div>').join('') +
  '</div><div class="' + (ok ? 'true' : 'false') + '">' + (ok ? '✓ True' : '✗ False') + '</div></div>';

function verifyHTML(model, res) {
  const { vars, rows, obj, objText } = model;
  const { values, Z } = res;
  const used = map => vars.filter(v => sg(map[v] || F(0)) !== 0);
  // "2(6) + 3(4)"  : coefficient(value) for each variable
  const subst = map => joinSigned(used(map).map(v => ({ c: map[v], t: D(abs(map[v])) + '(' + D(values[v]) + ')' })));
  // "12 + 12"      : each product worked out
  const prods = map => joinSigned(used(map).map(v => { const p = mul(map[v], values[v]); return { c: p, t: D(abs(p)) }; }));
  const total = map => used(map).reduce((s, v) => add(s, mul(map[v], values[v])), F(0));

  let checks = '';
  rows.forEach((r, i) => {
    const lhs = total(r.l), slack = sub(r.r, lhs);
    checks += checkBox('Check ' + (i + 1), [
      r.text + ' ≤ ' + D(r.r),
      subst(r.l),
      '= ' + prods(r.l),
      '= ' + D(lhs),
      D(lhs) + ' ≤ ' + D(r.r),
      'Slack s' + (i + 1) + ' = ' + D(r.r) + ' − ' + D(lhs) + ' = ' + D(slack) + (sg(slack) === 0 ? ' (this constraint is fully used)' : '')
    ], cmp(lhs, r.r) <= 0);
  });
  const zc = total(obj);
  checks += checkBox('Check Z', [
    'Z = ' + objText,
    'Z = ' + subst(obj),
    'Z = ' + prods(obj),
    'Z = ' + D(zc),
    'The last tableau also says Z = ' + D(Z)
  ], cmp(zc, Z) === 0);

  const zText = D(Z).includes('/') ? S(Z) + ' ≈ ' + dec(Z) : D(Z);
  return '<h2 class="steps-title ok-title">Solution Verification</h2>' +
    '<section class="card"><h2>Variables</h2>' +
    vars.map(v => '<div class="vrow"><span>' + v + '</span><b>' + D(values[v]) + '</b></div>').join('') + '</section>' +
    '<section class="card"><h2>Optimal Z</h2><div class="bigz">' + zText + '</div></section>' +
    '<div class="elim">' + checks + '</div>';
}

// ---- Summary of ALL solutions visited ----------------------------------
function summaryHTML(res) {
  const { hdr, steps } = res;
  let h = '<section class="card"><h2>All solutions at a glance</h2>' +
    '<div class="note">Every tableau is one <b>basic feasible solution</b> (a corner point). Simplex moves from corner to corner, and Z never decreases.</div>' +
    '<div class="scroll"><table><tr><th>Tableau</th><th>Entering</th><th>Leaving</th>' +
    hdr.map(v => '<th>' + v + '</th>').join('') + '<th>Z</th></tr>';
  steps.forEach((s, i) => {
    h += '<tr class="' + (i === steps.length - 1 ? 'win' : '') + '"><td>' + (i + 1) + '</td><td>' + (s.enter || '—') +
         '</td><td>' + (s.leave || '—') + '</td>' +
         hdr.map(v => '<td>' + S(s.values[v]) + '</td>').join('') + '<td>' + S(s.Z) + '</td></tr>';
  });
  return h + '</table></div></section>';
}


/* =====================================================================
   PART 7 · GRAPH  (only for models with exactly 2 variables)
   Idea: each constraint a·x + b·y ≤ c is a half-plane. The feasible
   region is where all half-planes overlap. Its corners are the points
   where two boundary lines cross AND all constraints are satisfied.
   We draw with plain SVG so no library is needed.
   ===================================================================== */
function graphHTML(model, res) {
  const head = '<section class="card"><h2>Graph</h2>';
  if (model.vars.length !== 2) {
    return head + '<div class="note">A graph can only be drawn when the model has exactly 2 variables (this one has ' +
           model.vars.length + ').</div></section>';
  }
  const [vx, vy] = model.vars;                  // first variable = horizontal axis
  const EPS = 1e-9;
  const same = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) < 1e-7;

  // 1) every boundary as a·x + b·y ≤ c  (plus x ≥ 0 and y ≥ 0 written as -x ≤ 0, -y ≤ 0)
  const lines = model.rows.map(r => ({ a: toDec(r.l[vx] || F(0)), b: toDec(r.l[vy] || F(0)), c: toDec(r.r) }));
  lines.push({ a: -1, b: 0, c: 0 }, { a: 0, b: -1, c: 0 });

  // 2) corner points = crossings of two lines that satisfy every constraint
  function cornersOf(L) {
    const pts = [];
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const det = L[i].a * L[j].b - L[j].a * L[i].b;
      if (Math.abs(det) < 1e-12) continue;                       // parallel lines never cross
      const p = { x: (L[i].c * L[j].b - L[j].c * L[i].b) / det,
                  y: (L[i].a * L[j].c - L[j].a * L[i].c) / det };
      if (L.every(l => l.a * p.x + l.b * p.y <= l.c + EPS) && !pts.some(q => same(p, q))) pts.push(p);
    }
    return pts;
  }
  const corners = cornersOf(lines);

  // 3) size of the drawing area: a bit larger than the biggest corner
  const X = Math.max(...corners.map(p => p.x)) * 1.25 || 1;
  const Y = Math.max(...corners.map(p => p.y)) * 1.25 || 1;

  // 4) shaded region = corners of (region cut by the drawing box), sorted around their center
  const boxed = cornersOf([...lines, { a: 1, b: 0, c: X }, { a: 0, b: 1, c: Y }]);
  const cx = boxed.reduce((s, p) => s + p.x, 0) / boxed.length;
  const cy = boxed.reduce((s, p) => s + p.y, 0) / boxed.length;
  boxed.sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));

  // 5) converting math coordinates to SVG pixels
  const W = 560, H = 420, ML = 56, MR = 24, MT = 20, MB = 48;
  const PW = W - ML - MR, PH = H - MT - MB;
  const px = x => ML + (x / X) * PW;
  const py = y => MT + PH - (y / Y) * PH;      // SVG y grows downward, so flip it
  const nice = v => +v.toFixed(2);

  // 6) where a line a·x + b·y = c enters and leaves the drawing box
  function ends(a, b, c) {
    const pts = [];
    if (b) pts.push({ x: 0, y: c / b }, { x: X, y: (c - a * X) / b });
    if (a) pts.push({ x: c / a, y: 0 }, { x: (c - b * Y) / a, y: Y });
    const inside = pts.filter(p => p.x >= -EPS && p.x <= X + EPS && p.y >= -EPS && p.y <= Y + EPS);
    const uniq = [];
    inside.forEach(p => { if (!uniq.some(q => same(p, q))) uniq.push(p); });
    return uniq.length >= 2 ? [uniq[0], uniq[uniq.length - 1]] : null;
  }
  const seg = (e, cls) => e ? '<line class="' + cls + '" x1="' + px(e[0].x) + '" y1="' + py(e[0].y) +
                              '" x2="' + px(e[1].x) + '" y2="' + py(e[1].y) + '"/>' : '';

  let s = '<svg class="g-svg" viewBox="0 0 ' + W + ' ' + H + '">';

  // shaded feasible region
  s += '<polygon class="g-fill" points="' + boxed.map(p => px(p.x) + ',' + py(p.y)).join(' ') + '"/>';

  // grid lines and tick labels
  for (let i = 0; i <= 5; i++) {
    const gx = X * i / 5, gy = Y * i / 5;
    s += '<line class="g-grid" x1="' + px(gx) + '" y1="' + py(0) + '" x2="' + px(gx) + '" y2="' + py(Y) + '"/>' +
         '<line class="g-grid" x1="' + px(0) + '" y1="' + py(gy) + '" x2="' + px(X) + '" y2="' + py(gy) + '"/>' +
         '<text class="g-text" x="' + px(gx) + '" y="' + (py(0) + 16) + '" text-anchor="middle">' + nice(gx) + '</text>' +
         '<text class="g-text" x="' + (px(0) - 6) + '" y="' + (py(gy) + 4) + '" text-anchor="end">' + nice(gy) + '</text>';
  }
  // axes and axis names
  s += '<line class="g-axis" x1="' + px(0) + '" y1="' + py(0) + '" x2="' + px(X) + '" y2="' + py(0) + '"/>' +
       '<line class="g-axis" x1="' + px(0) + '" y1="' + py(0) + '" x2="' + px(0) + '" y2="' + py(Y) + '"/>' +
       '<text class="g-label" x="' + (ML + PW / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + vx + '</text>' +
       '<text class="g-label" x="14" y="' + (MT + PH / 2) + '" text-anchor="middle" transform="rotate(-90 14 ' + (MT + PH / 2) + ')">' + vy + '</text>';

  // constraint lines C1, C2, ...
  model.rows.forEach((r, i) => {
    const e = ends(lines[i].a, lines[i].b, lines[i].c);
    s += seg(e, 'g-con');
    if (e) s += '<text class="g-label" x="' + (px(e[1].x) - 4) + '" y="' + (py(e[1].y) - 6) + '" text-anchor="end">C' + (i + 1) + '</text>';
  });

  // objective line at the optimal Z (dashed)
  if (res.status === 'opt') {
    s += seg(ends(toDec(model.obj[vx] || F(0)), toDec(model.obj[vy] || F(0)), toDec(res.Z)), 'g-obj');
  }

  // simplex path: the corner visited in each tableau
  const path = res.steps.map(st => ({ x: toDec(st.values[vx]), y: toDec(st.values[vy]) }));
  s += '<polyline class="g-path" points="' + path.map(p => px(p.x) + ',' + py(p.y)).join(' ') + '"/>';

  // corner points with their coordinates
  corners.forEach(p => {
    const right = px(p.x) > W - 110;
    s += '<circle class="g-dot" cx="' + px(p.x) + '" cy="' + py(p.y) + '" r="5"/>' +
         '<text class="g-text" x="' + (px(p.x) + (right ? -10 : 10)) + '" y="' + (py(p.y) - 10) +
         '" text-anchor="' + (right ? 'end' : 'start') + '">(' + nice(p.x) + ', ' + nice(p.y) + ')</text>';
  });

  // numbered badges = tableau order (green = final answer)
  path.forEach((p, i) => {
    const final = res.status === 'opt' && i === path.length - 1;
    s += '<circle class="' + (final ? 'g-best' : 'g-step') + '" cx="' + px(p.x) + '" cy="' + py(p.y) + '" r="10"/>' +
         '<text class="g-num" x="' + px(p.x) + '" y="' + (py(p.y) + 4) + '" text-anchor="middle">' + (i + 1) + '</text>';
  });
  s += '</svg>';

  return head + s +
    '<div class="note"><b>How to read it:</b> the shaded area is the feasible region (all constraints satisfied). ' +
    'Solid lines are the constraints C1, C2…. White dots are corner points. Numbered circles show the order of the tableaus, ' +
    'so you can see the simplex method walking from corner to corner' +
    (res.status === 'opt' ? '. The green circle is the optimum, and the dashed line is the objective line Z = ' + dec(res.Z) + ' touching it.' : '. The region is unbounded, so the drawing is cut off at the edge.') +
    '</div></section>';
}


/* =====================================================================
   PART 8 · SOLVE BUTTON  (connects Parts 3, 5, 6, 7)
   ===================================================================== */

// Reads the form and returns a clean "model" object
function readModel() {
  const obj = parse(objInput.value);
  const rows = [...consBox.children].map(r => {
    const text = r.querySelector('.l').value.trim();
    const rText = r.querySelector('.r').value.trim();
    return { text, rText, l: parse(text), r: parseRHS(rText) };
  });
  if (!rows.length) throw Error('Add at least one constraint.');
  rows.forEach((r, i) => {
    if (sg(r.r) < 0) throw Error('Constraint ' + (i + 1) + ' has a negative right-hand side. This tool handles standard-form (≤, RHS ≥ 0) problems.');
  });
  const vars = [...new Set([...Object.keys(obj), ...rows.flatMap(r => Object.keys(r.l))])].sort();
  return { obj, objText: objInput.value.trim(), rows, vars };
}

function solve() {
  errBox.textContent = '';
  outBox.innerHTML = '';
  try {
    const model = readModel();          // 1. read the form
    const res = runSimplex(model);      // 2. run the algorithm
    let h = modelHTML(model);           // 3. build the page, top to bottom
    h += res.steps.map((st, i) => stepHTML(st, i + 1, res)).join('');
    if (res.status === 'opt') h += verifyHTML(model, res) + summaryHTML(res);
    h += graphHTML(model, res);
    outBox.innerHTML = h;
    outBox.scrollIntoView({ behavior: 'smooth' });
  } catch (e) {
    errBox.textContent = e.message;
  }
}
document.getElementById('solve').onclick = solve;