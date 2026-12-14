(() => {
  const KEY = 'lettramots-v1', $ = s => document.querySelector(s);
  const { LETTERS, CENTER, bonus, value, newBag, evaluate } = Board;
  let S, selected = null, swapping = null, note = '', fullDict = true;

  const link = w => {
    const a = document.createElement('a');
    a.href = 'https://fr.wiktionary.org/w/index.php?search=' + encodeURIComponent(w.toLowerCase());
    a.target = '_blank'; a.rel = 'noopener';
    a.textContent = `Définition de ${w}`;
    return a;
  };
  const draw = rack => { while (rack.length < 7 && S.bag.length) rack.push(S.bag.pop()); };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { note = 'Sauvegarde impossible sur cet appareil.'; } };
  function newGame() {
    S = { grid: Array(225).fill(null), bag: newBag(), rack: [], bot: [], me: 0, it: 0, pending: [], last: [], turn: 'me', passes: 0, over: false, level: $('#level').value };
    draw(S.rack); draw(S.bot);
    selected = swapping = null;
    note = 'À vous ! Touchez une lettre, puis une case. Le premier mot passe par l’étoile.';
    update();
  }
  function update() { save(); render(); }

  function tileHTML(t) { return `${t.l === '?' ? '?' : t.l}<small>${value(t)}</small>`; }
  function render() {
    const pend = new Map(S.pending.map(p => [p.i, p]));
    $('#board').replaceChildren(...S.grid.map((c, i) => {
      const b = document.createElement('button'), t = c || pend.get(i), k = bonus(i);
      b.className = 'cell ' + (t ? 'tile' : k);
      if (t) {
        b.innerHTML = tileHTML(t);
        if (t.blank) b.classList.add('blank');
        if (pend.has(i)) b.classList.add('new');
        if (S.last.includes(i)) b.classList.add('last');
      } else b.textContent = i === CENTER ? '★' : k ? k[1] + (k[0] === 'W' ? 'M' : 'L') : '';
      b.onclick = () => tapCell(i);
      b.ondragover = e => e.preventDefault();
      b.ondrop = e => { e.preventDefault(); selected = +e.dataTransfer.getData('text'); tapCell(i); };
      return b;
    }));
    const used = new Set(S.pending.map(p => p.k));
    $('#rack').replaceChildren(...S.rack.map((l, k) => {
      const b = document.createElement('button');
      b.className = 'tile' + (used.has(k) ? ' used' : '') + (selected === k || swapping?.has(k) ? ' sel' : '');
      b.innerHTML = tileHTML({ l, blank: l === '?' });
      b.draggable = !swapping;
      b.ondragstart = e => e.dataTransfer.setData('text', k);
      b.onclick = () => {
        if (swapping) swapping.has(k) ? swapping.delete(k) : swapping.add(k);
        else selected = selected === k ? null : k;
        render();
      };
      return b;
    }));
    $('#scores').innerHTML = `<span>Vous : ${S.me}</span><span>Ordinateur : ${S.it}</span><span>Pioche : ${S.bag.length}</span>`;
    let text = note;
    if (S.pending.length) {
      const r = evaluate(S.grid, S.pending);
      text = r.ok ? `${r.words.join(', ')} : ${r.score} points. Touchez « Valider le mot ».` : r.error;
    }
    if (swapping) text = 'Touchez les lettres à échanger, puis « Confirmer l’échange ».';
    if (!fullDict) text += ' (Petit dictionnaire de test.)';
    $('#msg').textContent = text;
    $('#defs').replaceChildren(...(S.botWords || []).map(link));
    const idle = S.turn !== 'me' || S.over;
    $('#play').disabled = idle || !!swapping || !S.pending.length;
    $('#recall').disabled = idle || (!S.pending.length && !swapping);
    $('#recall').textContent = swapping ? 'Annuler l’échange' : 'Rappeler les lettres';
    $('#swap').textContent = swapping ? 'Confirmer l’échange' : 'Échanger';
    $('#swap').disabled = idle || S.bag.length < 7;
    $('#pass').disabled = idle || !!swapping;
    $('#shuffle').disabled = idle || !!swapping || !!S.pending.length;
    $('#level').value = S.level;
  }

  // Boîte de dialogue : renvoie la valeur du bouton touché
  function ask(question, choices) {
    const d = $('#dlg');
    d.querySelector('p').textContent = question;
    return new Promise(done => {
      d.querySelector('div').replaceChildren(...choices.map(([label, v]) => {
        const b = document.createElement('button');
        b.textContent = label;
        b.onclick = () => { d.close(); done(v); };
        return b;
      }));
      d.oncancel = () => done(null);
      d.showModal();
    });
  }

  async function tapCell(i) {
    if (S.turn !== 'me' || S.over || swapping || S.grid[i]) return;
    const at = S.pending.findIndex(p => p.i === i);
    if (at >= 0) { S.pending.splice(at, 1); return update(); }
    const k = selected;
    if (k === null || S.pending.some(p => p.k === k)) return;
    let l = S.rack[k];
    const blank = l === '?';
    if (blank) l = await ask('Quelle lettre remplace le joker ?', [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(x => [x, x]));
    if (!l) return;
    S.pending.push({ i, l, blank, k });
    selected = null;
    update();
  }

  function endIfNeeded() {
    const out = !S.bag.length && (!S.rack.length || !S.bot.length);
    if (!out && S.passes < 6) return false;
    const sum = r => r.reduce((n, l) => n + LETTERS[l][1], 0);
    const a = sum(S.rack), b = sum(S.bot);
    S.me += !S.rack.length ? b : -a;
    S.it += !S.bot.length ? a : -b;
    S.over = true;
    note = `Partie terminée. ${S.me > S.it ? 'Vous avez gagné, bravo !' : S.me < S.it ? 'L’ordinateur a gagné.' : 'Égalité !'}`;
    return true;
  }
  function finishMyTurn(message) {
    note = message; selected = swapping = null; S.pending = [];
    if (!endIfNeeded()) { S.turn = 'bot'; botTurn(); }
    update();
  }
  function botTurn() {
    const mine = note, game = S;
    setTimeout(() => {
      if (S !== game) return;
      const m = Bot.choose(S.grid, S.bot, S.level);
      let did;
      S.last = []; S.botWords = [];
      if (m) {
        for (const p of m.placed) {
          S.grid[p.i] = { l: p.l, blank: p.blank };
          S.bot.splice(S.bot.indexOf(p.blank ? '?' : p.l), 1);
          S.last.push(p.i);
        }
        S.botWords = m.words; S.it += m.score; S.passes = 0; draw(S.bot);
        did = `L’ordinateur joue ${m.words.join(', ')} : ${m.score} points (en vert).`;
      } else {
        S.passes++;
        if (S.bag.length >= 7) { const old = S.bot.splice(0); draw(S.bot); S.bag.unshift(...old); did = 'L’ordinateur échange ses lettres.'; }
        else did = 'L’ordinateur passe.';
      }
      S.turn = 'me';
      note = `${mine} ${did}`;
      if (endIfNeeded()) note = `${did} ${note.split('. ').pop()}`;
      update();
    }, 600);
  }

  $('#play').onclick = () => {
    const r = evaluate(S.grid, S.pending);
    if (!r.ok) { note = r.error; return render(); }
    for (const p of S.pending) S.grid[p.i] = { l: p.l, blank: p.blank };
    const used = new Set(S.pending.map(p => p.k));
    S.rack = S.rack.filter((_, k) => !used.has(k));
    S.me += r.score; S.passes = 0; S.last = [];
    draw(S.rack);
    finishMyTurn(`Vous marquez ${r.score} points.`);
  };
  $('#recall').onclick = () => { S.pending = []; selected = swapping = null; update(); };
  $('#shuffle').onclick = () => { S.rack.sort(() => Math.random() - 0.5); selected = null; update(); };
  $('#swap').onclick = () => {
    if (!swapping) { S.pending = []; selected = null; swapping = new Set(); return update(); }
    if (!swapping.size) return;
    const old = S.rack.filter((_, k) => swapping.has(k));
    S.rack = S.rack.filter((_, k) => !swapping.has(k));
    draw(S.rack);
    S.bag.push(...old);
    S.bag.sort(() => Math.random() - 0.5);
    S.passes++;
    finishMyTurn('Lettres échangées.');
  };
  $('#pass').onclick = async () => {
    if (await ask('Passer votre tour ?', [['Oui, passer', true], ['Non', false]])) { S.passes++; finishMyTurn('Vous passez.'); }
  };
  $('#new').onclick = async () => {
    if (await ask('Commencer une nouvelle partie ? La partie en cours sera effacée.', [['Oui', true], ['Non', false]])) newGame();
  };
  $('#look').onclick = async () => {
    const w = $('#word').value.trim().replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    if (!w) return;
    const answer = ask(`${w} : ${Dictionary.has(w) ? 'accepté' : 'refusé'} dans ce jeu.`, [['Fermer', true]]);
    $('#dlg div').append(link(w));
    await answer;
  };
  $('#level').onchange = e => { S.level = e.target.value; save(); };

  $('#new').disabled = $('#level').disabled = true;
  Dictionary.load().then(full => {
    fullDict = full;
    $('#new').disabled = $('#level').disabled = false;
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (!S) return newGame();
    note = 'Partie reprise.';
    render();
    if (S.turn === 'bot' && !S.over) botTurn();
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
})();
