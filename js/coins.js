// Монетки. Собранный мотор работает сам, даже когда игра закрыта, и зарабатывает на следующий.
// Копится ровно до цены следующего мотора: больше монеты ни на что не нужны.
export class Purse {
  constructor(engines, store) { this.list = engines; this.store = store; const s = store.get(); Object.assign(this, { coins: s.coins || 0, at: s.at || 0, own: new Set(s.own || []), built: new Set(s.built || []) }); this.own.add(engines[0].id); }
  // собранное в другой вкладке не затираем: списки только растут
  save() { const s = this.store.get(); for (const k of ['own', 'built']) for (const id of s[k] || []) this[k].add(id); this.store.set({ coins: this.coins, at: this.at, own: [...this.own], built: [...this.built] }); }
  get next() { return this.list.find(e => !this.own.has(e.id)); }                       // какой мотор ещё не куплен
  get price() { return this.next?.price || 0; }
  get rate() { return this.next ? this.list.reduce((s, e) => s + (this.built.has(e.id) ? e.rate : 0), 0) : 0; }     // монет в минуту
  get wait() { return this.rate ? Math.max(0, Math.ceil((this.price - this.coins) / this.rate)) : Infinity; }     // минут до покупки
  get ready() { return !!this.next && this.coins >= this.price; }
  // Начислить за прошедшее время. Часы перевели назад — ничего не начисляем и не отнимаем
  tick(now = Date.now()) { const min = this.at ? Math.max(0, now - this.at) / 60000 : 0, was = Math.floor(this.coins); this.at = now; if (this.rate) this.coins = Math.min(this.price, this.coins + min * this.rate); return Math.floor(this.coins) - was; }
  finish(id, now = Date.now()) { this.tick(now); const first = !this.built.has(id); this.built.add(id); this.save(); return first; }
  buy() { if (!this.ready) return false; const e = this.next; this.coins -= e.price; this.own.add(e.id); this.save(); return true; }
}
