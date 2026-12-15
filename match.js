// 자투리사용법 — 실 길이 계산과 도안 매칭 (브라우저와 서버에서 같이 씀)
(function (root) {
  // 굵기별 100g당 평균 길이(m). 실제 실마다 다르니 추정치로만 씀.
  const WEIGHTS = [
    // mm는 대바늘 권장 호수 (Craft Yarn Council 기준 범위)
    { id: 'lace',        ko: '합사',        en: 'Lace',        mm: '1.5~2.25mm', mPer100g: 600 },
    { id: 'fingering',   ko: '극세사',      en: 'Fingering',   mm: '2.25~3.25mm', mPer100g: 400 },
    { id: 'sport',       ko: '세사',        en: 'Sport',       mm: '3.25~3.75mm', mPer100g: 300 },
    { id: 'dk',          ko: '세사~중세사', en: 'DK',          mm: '3.75~4.5mm', mPer100g: 230 },
    { id: 'worsted',     ko: '중세사',      en: 'Worsted',     mm: '4.5~5.5mm', mPer100g: 190 },
    { id: 'aran',        ko: '중태사',      en: 'Aran',        mm: '5~6mm', mPer100g: 160 },
    { id: 'bulky',       ko: '극태사',      en: 'Bulky',       mm: '5.5~8mm', mPer100g: 110 },
    { id: 'super-bulky', ko: '왕극태사',    en: 'Super Bulky', mm: '8~12mm', mPer100g: 70 }
  ];
  const SPARE = 0.15;          // 여유분 15%는 빼고 계산
  const YARD = 0.9144;

  function weightById(id) { return WEIGHTS.find((w) => w.id === id) || WEIGHTS[4]; }

  // 뭉치 하나의 추정 길이
  function yarnMeters(y) {
    if (y.meters) return Math.round(y.meters);
    return Math.round((Number(y.grams) || 0) * weightById(y.weight).mPer100g / 100);
  }

  // 같은 굵기끼리 묶기 (굵기가 다른 실은 한 도안에 섞지 않음)
  function groupByWeight(yarns) {
    const groups = {};
    yarns.forEach((y, i) => {
      const m = yarnMeters(y);
      if (m <= 0) return;
      const g = groups[y.weight] || (groups[y.weight] = { weight: y.weight, yarns: [], total: 0 });
      g.yarns.push({ ...y, index: i, m });
      g.total += m;
    });
    Object.values(groups).forEach((g) => {
      g.yarns.sort((a, b) => b.m - a.m);
      g.usable = Math.floor(g.total * (1 - SPARE));
    });
    return Object.values(groups);
  }

  // 도안 하나에 어떤 실을 쓸지 고르기: 한 뭉치로 되면 1색, 아니면 큰 뭉치부터 더해 배색
  function assignYarns(needM, group) {
    const single = group.yarns
      .filter((y) => y.m * (1 - SPARE) >= needM)
      .sort((a, b) => a.m - b.m)[0];      // 딱 맞는 가장 작은 뭉치를 다 쓰게
    if (single) return [single];
    const picked = [];
    let sum = 0;
    for (const y of group.yarns) {
      picked.push(y);
      sum += y.m;
      if (sum * (1 - SPARE) >= needM) return picked;
    }
    return null;
  }

  // 라벨리 도안 상세(patterns.json 결과)를 그룹과 맞춰 추천 카드로
  function matchPatterns(patterns, group, craftKo) {
    const out = [];
    for (const p of patterns) {
      const yd = Number(p.yardage) || Number(p.yardage_max) || 0;
      if (!yd) continue;
      const need = Math.round(yd * YARD);
      if (need > group.usable) continue;
      const use = assignYarns(need, group);
      if (!use) continue;
      const have = use.reduce((s, y) => s + y.m, 0);
      const photo = (p.photos && p.photos[0]) || p.first_photo || {};
      out.push({
        id: p.id,
        name: p.name,
        designer: (p.pattern_author && p.pattern_author.name) || (p.designer && p.designer.name) || '',
        url: 'https://www.ravelry.com/patterns/library/' + p.permalink,
        photo: photo.medium2_url || photo.medium_url || photo.small2_url || photo.small_url || '',
        free: !!p.free,
        price: p.free ? '' : (p.price ? (p.currency_symbol || '') + p.price : ''),
        craft: craftKo || ((p.craft && p.craft.name) === 'Crochet' ? '코바늘' : '대바늘'),
        weight: group.weight,
        need, have,
        pct: Math.min(100, Math.round((need / have) * 100)),
        yarns: use.map((y) => ({ index: y.index, hex: y.hex, name: y.name, m: y.m }))
      });
    }
    return out;
  }

  const api = { WEIGHTS, SPARE, weightById, yarnMeters, groupByWeight, assignYarns, matchPatterns };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Jaturi = api;
})(typeof window !== 'undefined' ? window : globalThis);
