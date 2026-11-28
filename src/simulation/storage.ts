const K = {
  mute: 'rca.mute', medals: 'rca.medals', bestArcade: 'rca.best.arcade', bestRemix: 'rca.best.remix.',
};
export interface PersistedBest { score: number; rank: string; ms: number; medals: string[] }
function safeGet(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } }
function safeSet(k: string, v: string) { try { localStorage.setItem(k, v); } catch {} }
export const store = {
  getMute(): boolean { return safeGet(K.mute) === '1'; },
  setMute(m: boolean) { safeSet(K.mute, m ? '1' : '0'); },
  getMedals(): string[] { try { return JSON.parse(safeGet(K.medals) ?? '[]'); } catch { return []; } },
  addMedals(m: string[]) {
    const cur = new Set(this.getMedals());
    m.forEach(x => cur.add(x));
    safeSet(K.medals, JSON.stringify([...cur]));
  },
  getBestArcade(): PersistedBest | null { try { const s = safeGet(K.bestArcade); return s ? JSON.parse(s) : null; } catch { return null; } },
  setBestArcade(b: PersistedBest) {
    const cur = this.getBestArcade();
    if (!cur || b.score > cur.score) safeSet(K.bestArcade, JSON.stringify(b));
  },
  getBestRemix(seed: string): PersistedBest | null { try { const s = safeGet(K.bestRemix + seed); return s ? JSON.parse(s) : null; } catch { return null; } },
  setBestRemix(seed: string, b: PersistedBest) {
    const cur = this.getBestRemix(seed);
    if (!cur || b.score > cur.score) safeSet(K.bestRemix + seed, JSON.stringify(b));
  },
};
