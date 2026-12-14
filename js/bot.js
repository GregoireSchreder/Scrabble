const Bot = (() => {
  const { N, CENTER, step, evaluate } = Board;
  const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  function allMoves(grid, rack) {
    const moves = [], empty = grid.every(c => !c), cross = new Map();
    const anchor = i => empty ? i === CENTER : !grid[i] && [0, 1].some(d => [-1, 1].some(s => grid[step(i, d, s)]));
    // La lettre l en case i forme-t-elle un mot perpendiculaire valide ?
    function fits(i, l, d) {
      const key = i * 2 + d;
      if (!cross.has(key)) {
        let before = '', after = '';
        for (let j = step(i, 1 - d, -1); j >= 0 && grid[j]; j = step(j, 1 - d, -1)) before = grid[j].l + before;
        for (let j = step(i, 1 - d, 1); j >= 0 && grid[j]; j = step(j, 1 - d, 1)) after += grid[j].l;
        cross.set(key, before || after ? new Set([...AZ].filter(x => Dictionary.isCommon(before + x + after))) : null);
      }
      const ok = cross.get(key);
      return !ok || ok.has(l);
    }
    function extend(i, d, word, left, placed, linked) {
      if (placed.length && linked && (i < 0 || !grid[i]) && word.length > 1 && Dictionary.has(word)) {
        const r = evaluate(grid, placed);
        if (r.ok && r.words.every(Dictionary.isCommon)) moves.push({ placed: [...placed], score: r.score, words: r.words });
      }
      if (i < 0) return;
      const next = step(i, d, 1);
      if (grid[i]) {
        const w = word + grid[i].l;
        if (Dictionary.hasPrefix(w)) extend(next, d, w, left, placed, true);
        return;
      }
      const tried = new Set();
      left.forEach((t, k) => {
        if (tried.has(t)) return;
        tried.add(t);
        const rest = left.filter((_, x) => x !== k);
        for (const l of t === '?' ? AZ : t) {
          const w = word + l;
          if (!Dictionary.hasPrefix(w) || !fits(i, l, d)) continue;
          placed.push({ i, l, blank: t === '?' });
          extend(next, d, w, rest, placed, linked || anchor(i));
          placed.pop();
        }
      });
    }
    for (let d = 0; d < 2; d++)
      for (let s = 0; s < N * N; s++) {
        if (grid[step(s, d, -1)]) continue;
        // Inutile de partir d'une case trop éloignée de toute lettre
        let reach = false;
        for (let i = s, free = 0; i >= 0 && free < rack.length; i = step(i, d, 1)) {
          if (grid[i] || anchor(i)) { reach = true; break; }
          free++;
        }
        if (reach) extend(s, d, '', rack, [], false);
      }
    return moves;
  }

  function choose(grid, rack, level) {
    let moves = allMoves(grid, rack);
    if (!moves.length) return null;
    const best = Math.max(...moves.map(m => m.score));
    if (level === 'expert') return moves.find(m => m.score === best);
    if (level === 'easy') {
      const short = moves.filter(m => m.placed.length <= 3);
      if (short.length) moves = short;
    }
    const target = best * (level === 'easy' ? 0.25 : 0.6);
    moves.sort((a, b) => Math.abs(a.score - target) - Math.abs(b.score - target));
    return moves[Math.random() * Math.min(8, moves.length) | 0];
  }
  return { choose, allMoves };
})();
