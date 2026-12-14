// Reading-path logic. Shared by the browser UI and the CLI.
import { LINK_TYPES, deriveStatus } from './schema.mjs';

const STATUS_WEIGHT = { verified: 1, corroborated: 0.95, sourced: 0.85, weak: 0.6, unverified: 0.35, failed: 0 };

// "What should I read before <work>?"
// Walks outgoing links from the work (and, with decay, from those targets), scores each
// target by link type and evidence strength, and never suggests anything later than the work.
export function readingPath(db, idx, workId, { depth = 2, decay = 0.4 } = {}) {
  const root = idx.works.get(workId);
  if (!root) return [];
  const cutoff = root.year_end ?? root.year;
  const scores = new Map();
  const add = (id, score, via) => {
    if (id === workId) return;
    const cur = scores.get(id) || { id, score: 0, via: [] };
    cur.score += score;
    cur.via.push(via);
    scores.set(id, cur);
  };

  // Thinker targets point you to their most-cited work before the cutoff.
  const resolveThinker = (tid) => {
    const works = db.works.filter((w) => w.author === tid && w.year <= cutoff);
    if (!works.length) return null;
    const cited = (w) => db.links.filter((l) => l.to === w.id).length;
    return works.sort((a, b) => cited(b) - cited(a) || a.year - b.year)[0].id;
  };

  let frontier = [{ id: workId, factor: 1 }];
  for (let d = 0; d < depth; d++) {
    const next = [];
    for (const { id, factor } of frontier) {
      for (const l of db.links.filter((x) => x.from === id)) {
        const status = deriveStatus(l, idx);
        const w = (LINK_TYPES[l.type]?.weight ?? 0.5) * STATUS_WEIGHT[status] * factor;
        if (w <= 0) continue;
        const target = idx.any(l.to);
        if (!target) continue;
        const via = { link: l.id, from: id, depth: d + 1, status };
        if (target.kind === 'works') {
          if (target.rec.year > cutoff) continue;
          add(l.to, w, via);
          next.push({ id: l.to, factor: factor * decay });
        } else if (target.kind === 'movements') {
          add(l.to, w, via);
        } else if (target.kind === 'thinkers') {
          const wid = resolveThinker(l.to);
          if (wid) { add(wid, w * 0.8, { ...via, viaThinker: l.to }); next.push({ id: wid, factor: factor * decay }); }
          else add(l.to, w * 0.8, via);
        }
      }
    }
    frontier = next;
  }

  return [...scores.values()]
    .map((s) => {
      const t = idx.any(s.id);
      const direct = s.via.some((v) => v.depth === 1);
      const tier = !direct ? 'background' : s.score >= 0.85 ? 'essential' : 'helpful';
      return { ...s, kind: t.kind, rec: t.rec, direct, tier, year: t.kind === 'works' ? t.rec.year : t.kind === 'movements' ? t.rec.start : t.rec.born };
    })
    .sort((a, b) => b.score - a.score);
}

export function linksFrom(db, id) { return db.links.filter((l) => l.from === id); }
export function linksTo(db, id) { return db.links.filter((l) => l.to === id); }
