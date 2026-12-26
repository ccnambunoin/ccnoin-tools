/* 결승(여럿이 겨루는 틀린그림찾기): 화면과 상관없는 규칙 */
(root => {
  const TIME = 90000, REST = 5000;
  class Final {
    constructor(names, pics) { this.players = names.map((name, i) => ({ i, name, score: 0, place: 0, rest: 0, out: false })); this.pics = pics; this.at = 0; this.over = false; this.ot = false; this.placed = 0; this.open(); }
    open() { this.pic = this.pics[this.at]; this.found = new Map(); this.log = []; this.closed = false; this.players.forEach(p => { p.rest = 0; }); }
    can(i, now) { const p = this.players[i]; return !!p && !this.closed && !p.out && p.rest <= now; }
    /* now: 말하는 동안 멈추는 그림 시계로 잰 때. spot: 맞힌 자리 번호, 틀리면 -1 */
    answer(i, spot, now) {
      if (!this.can(i, now) || (spot >= 0 && this.found.has(spot))) return null; const p = this.players[i];
      if (spot < 0) { this.log.push({ i, spot, rest: p.rest }); p.rest = now + REST; return "miss"; }
      this.log.push({ i, spot }); this.found.set(spot, i); if (this.ot) { p.place = ++this.placed; this.settle(); } else p.score++; if (this.found.size === this.pic.spots.length || (this.ot && !this.tied().length)) this.closed = true; return "hit";
    }
    /* 끝난 그림에서 되돌리면 틀림이든 1점이든 다시 열린다(안 열면 다음으로 갈 길이 없어진다) */
    undo() { const l = this.log.pop(); if (!l) return null; const p = this.players[l.i]; if (l.spot < 0) p.rest = l.rest; else { this.found.delete(l.spot); if (this.ot) { p.place = 0; this.placed--; this.settle(); } else p.score--; } this.closed = false; return l; }
    /* 연장: 맞힌 차례(place)가 곧 등수다. 맞힌 사람과 자리가 정해진 사람은 쉰다. 그래서 그림 한 장 안에서 언제나 갈린다 */
    settle() { const t = this.tied(); this.players.forEach(p => { p.out = !t.includes(p.i); }); }
    ranks() { return [...this.players].sort((a, b) => b.score - a.score || (a.place || 99) - (b.place || 99) || a.i - b.i).map((p, _, L) => ({ ...p, rank: L.findIndex(q => q.score === p.score && q.place === p.place) + 1 })); }
    /* 1~3등을 가르는 자리에서 비긴 사람들 */
    tied() { const L = this.ranks(); return L.filter(p => p.rank <= 3 && L.filter(q => q.rank === p.rank).length > 1).map(p => p.i); }
    next(count) { if (this.at + 1 >= count) return false; this.at++; this.open(); return true; }
    overtime() { const t = this.tied(); if (!t.length || this.at + 1 >= this.pics.length) return false; this.ot = true; this.settle(); this.at++; this.open(); return true; }
  }
  root.FINAL = { TIME, REST, Final };
})(typeof window !== "undefined" ? window : globalThis);
