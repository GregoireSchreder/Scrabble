const Board = (() => {
  const N = 15, CENTER = 112;
  // lettre : [quantité, points]
  const LETTERS = {A:[9,1],B:[2,3],C:[2,3],D:[3,2],E:[15,1],F:[2,4],G:[2,2],H:[2,4],I:[8,1],J:[1,8],K:[1,10],L:[5,1],M:[3,2],N:[6,1],O:[6,1],P:[2,3],Q:[1,8],R:[6,1],S:[6,1],T:[6,1],U:[6,1],V:[2,4],W:[1,10],X:[1,10],Y:[1,10],Z:[1,10],'?':[2,0]};
  const BONUS = {W3:['0,0','0,7'],W2:['1,1','2,2','3,3','4,4','7,7'],L3:['1,5','5,5'],L2:['0,3','2,6','3,7','6,6']};
  function bonus(i) {
    const f = x => Math.min(x, 14 - x), k = [f(i / N | 0), f(i % N)].sort((a, b) => a - b).join();
    return Object.keys(BONUS).find(t => BONUS[t].includes(k)) || '';
  }
  const value = t => t.blank ? 0 : LETTERS[t.l][1];
  function newBag() {
    const bag = Object.entries(LETTERS).flatMap(([l, [n]]) => Array(n).fill(l));
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; }
    return bag;
  }
  const step = (i, d, s) => {
    const r = (i / N | 0) + (d ? s : 0), c = i % N + (d ? 0 : s);
    return r < 0 || r >= N || c < 0 || c >= N ? -1 : r * N + c;
  };
  // placed : [{i, l, blank}] ; d = 0 horizontal, 1 vertical
  function evaluate(grid, placed) {
    const fail = error => ({ ok: false, error });
    if (!placed.length) return fail('Posez d’abord des lettres.');
    const add = new Map(placed.map(p => [p.i, p]));
    const at = i => i < 0 ? null : grid[i] || add.get(i) || null;
    const row = placed.every(p => (p.i / N | 0) === (placed[0].i / N | 0));
    const col = placed.every(p => p.i % N === placed[0].i % N);
    if (!row && !col) return fail('Les lettres doivent être sur une même ligne ou colonne.');
    const first = grid.every(c => !c);
    if (first && !add.has(CENTER)) return fail('Le premier mot doit passer par l’étoile.');
    const line = (i, d) => {
      while (at(step(i, d, -1))) i = step(i, d, -1);
      const cells = [];
      for (; at(i); i = step(i, d, 1)) cells.push(i);
      return cells;
    };
    let dir = row ? 0 : 1;
    if (placed.length === 1 && line(placed[0].i, 0).length < 2) dir = 1;
    const main = line(placed[0].i, dir);
    if (!placed.every(p => main.includes(p.i))) return fail('Il y a un trou entre vos lettres.');
    const lines = [main, ...placed.map(p => line(p.i, 1 - dir))].filter(c => c.length > 1);
    if (!lines.length) return fail('Un mot doit avoir au moins 2 lettres.');
    if (!first && !lines.some(c => c.some(i => grid[i]))) return fail('Le mot doit toucher une lettre déjà posée.');
    let score = 0; const words = [];
    for (const cells of lines) {
      let sum = 0, mult = 1, w = '';
      for (const i of cells) {
        const t = at(i), b = add.has(i) ? bonus(i) : '';
        w += t.l;
        sum += value(t) * (b === 'L3' ? 3 : b === 'L2' ? 2 : 1);
        mult *= b === 'W3' ? 3 : b === 'W2' ? 2 : 1;
      }
      if (!Dictionary.has(w)) return fail(`« ${w} » n’est pas dans le dictionnaire.`);
      words.push(w); score += sum * mult;
    }
    if (placed.length === 7) score += 50;
    return { ok: true, score, words };
  }
  return { N, CENTER, LETTERS, bonus, value, newBag, step, evaluate };
})();
