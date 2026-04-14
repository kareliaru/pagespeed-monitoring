export function createReportHelpers({ getLabel }) {
  const trend = (prev, curr) => {
    if (prev == null && curr == null) return '–';
    if (prev == null && curr != null) return '🆕';
    if (prev != null && curr == null) return '❌';

    const p = Number(prev);
    const c = Number(curr);

    if (Number.isNaN(p) || Number.isNaN(c)) {
      return p === c ? '＝' : '↔︎';
    }

    if (c > p) return '⬆️';
    if (c < p) return '⬇️';
    return '➡️ Stable';
  };

  const round2 = (n) => Number.isFinite(n) ? Math.round(n * 100) / 100 : n;

  const line = (key, prev, curr) => {
    const name = getLabel(key);
    const prevS = prev == null ? '—' : String(round2(Number(prev)));
    const currS = curr == null ? '—' : String(round2(Number(curr)));

    let delta = '';
    const p = Number(prev);
    const c = Number(curr);

    if (!Number.isNaN(p) && !Number.isNaN(c)) {
      const d = round2(c - p);
      delta = d === 0 ? '' : ` (${d > 0 ? '+' : ''}${d})`;
    }

    return `- ${name}: ${prevS} → ${currS} ${trend(prev, curr)}${delta}`;
  };

  const renderBlock = (title, block) => {
    if (!block) return `### ${title}\nНет данных\n`;

    const keys = Object.keys(block);
    if (keys.length === 0) return `### ${title}\nНет данных\n`;

    const lines = [`### ${title}`];

    for (const k of keys) {
      const prev = block[k]?.prev ?? null;
      const curr = block[k]?.current ?? null;
      lines.push(line(k, prev, curr));
    }

    return lines.join('\n') + '\n';
  };

  return { trend, round2, line, renderBlock };
}