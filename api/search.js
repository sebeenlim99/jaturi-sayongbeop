// Vercel 서버리스 함수: 라벨리 API로 도안 검색
// 환경변수 RAVELRY_USERNAME, RAVELRY_PASSWORD 에 라벨리 앱의 읽기 전용(Basic Auth) 키를 넣어야 동작해요.
const J = require('../match.js');

const BASE = 'https://api.ravelry.com';
const CRAFTS = { knitting: '대바늘', crochet: '코바늘' };
const KINDS = { all: '', small: 'ornament', hat: 'hat', scarf: 'scarf', toy: 'toy', home: 'coaster' };
// 옷은 검색어 대신 라벨리 도안 분류(clothing)로 거름
const CATEGORY = { clothes: 'clothing' };

function auth() {
  const u = (process.env.RAVELRY_USERNAME || '').trim(), p = (process.env.RAVELRY_PASSWORD || '').trim();
  if (!u || !p) return null;
  return 'Basic ' + Buffer.from(u + ':' + p).toString('base64');
}

async function rav(path, params, key) {
  const qs = new URLSearchParams(params).toString();
  const r = await fetch(BASE + path + (qs ? '?' + qs : ''), {
    headers: {
      Authorization: key,
      Accept: 'application/json',
      'User-Agent': 'jaturi-sayongbeop/1.0 (+https://jaturi-sayongbeop.vercel.app; gudi.goodi.web@gmail.com)'
    }
  });
  if (!r.ok) {
    const body = (await r.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
    throw new Error('ravelry ' + r.status + ' ' + path + ' ' + body);
  }
  return r.json();
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }
  const key = auth();
  if (!key) { res.status(503).json({ error: 'no_key' }); return; }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const yarns = Array.isArray(body && body.yarns) ? body.yarns.slice(0, 8) : [];
  const crafts = body.craft === 'knitting' || body.craft === 'crochet' ? [body.craft] : ['knitting', 'crochet'];
  const query = KINDS[body.kind] || '';
  const freeOnly = !!body.freeOnly;

  const groups = J.groupByWeight(yarns).slice(0, 4);
  if (!groups.length) { res.status(400).json({ error: 'no_yarn' }); return; }

  try {
    const results = [];
    for (const g of groups) {
      for (const craft of crafts) {
        const params = { weight: g.weight, craft, photo: 'yes', sort: 'best', page_size: '40' };
        if (query) params.query = query;
        if (CATEGORY[body.kind]) params.pc = CATEGORY[body.kind];
        if (freeOnly) params.availability = 'free';
        const s = await rav('/patterns/search.json', params, key);
        const ids = (s.patterns || []).map((p) => p.id);
        if (!ids.length) continue;
        // 검색 결과에는 필요 길이가 없어서 상세 정보를 한 번 더 불러와요
        const d = await rav('/patterns.json', { ids: ids.join(' ') }, key);
        const detail = Object.values(d.patterns || {});
        results.push(...J.matchPatterns(detail, g, CRAFTS[craft]));
      }
    }
    const seen = new Set();
    const cards = results
      .filter((c) => (seen.has(c.id) ? false : seen.add(c.id)))
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 36);
    res.setHeader('Cache-Control', 's-maxage=3600');
    res.status(200).json({ cards, groups: groups.map((g) => ({ weight: g.weight, total: g.total, usable: g.usable })) });
  } catch (e) {
    res.status(502).json({ error: 'ravelry_failed', detail: String(e.message || e) });
  }
};
