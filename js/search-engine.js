/* js/search-engine.js — Smart Shard Loader, Plain-English Mapper & Unified Ranking Engine */

const ShardCache = {};
let ManifestData = null;
let TriageData = null;

// Plain-English synonym expansions for everyday user searches
const SYNONYM_MAP = {
  'logbook': ['395', 'hours of service', 'hos', 'eld'],
  'drunk driving': ['1192', 'dwi', 'dwai', 'intoxicated'],
  'pulled over': ['traffic stop', '4th amendment', 'search', 'seizure'],
  'ticket': ['vtl', 'violation', 'points', 'fine'],
  'speeding': ['1180', 'speed', 'mph'],
  'ebike': ['102-c', 'electric bicycle', 'e-bike'],
  'truck inspection': ['396', 'dvir', 'pre-trip', 'post-trip'],
  'medical card': ['391', 'dot physical', 'medical examiner']
};

async function loadManifest() {
  if (ManifestData) return ManifestData;
  try {
    const res = await fetch('data/manifest.json');
    ManifestData = await res.json();
    return ManifestData;
  } catch (e) {
    console.error('Failed to load manifest.json', e);
    return { shards: [] };
  }
}

async function loadTriageCards() {
  if (TriageData) return TriageData;
  try {
    const res = await fetch('data/triage-cards.json');
    TriageData = await res.json();
    return TriageData;
  } catch (e) {
    TriageData = [];
    return [];
  }
}

async function fetchShard(shardObj) {
  if (ShardCache[shardObj.id]) return ShardCache[shardObj.id];
  try {
    const res = await fetch(shardObj.file);
    const data = await res.json();
    ShardCache[shardObj.id] = Array.isArray(data) ? data : [];
    return ShardCache[shardObj.id];
  } catch (e) {
    console.warn(`Shard ${shardObj.file} not loaded yet:`, e);
    return [];
  }
}

function expandQueryTerms(rawQuery) {
  const clean = rawQuery.toLowerCase().trim();
  const terms = new Set([clean, ...clean.split(/\s+/).filter(w => w.length > 1)]);

  Object.entries(SYNONYM_MAP).forEach(([phrase, aliases]) => {
    if (clean.includes(phrase)) {
      aliases.forEach(a => terms.add(a));
    }
  });

  return Array.from(terms);
}

async function searchAllSources(rawQuery, activeFilter = 'all') {
  const manifest = await loadManifest();
  const triageList = await loadTriageCards();
  const cleanQuery = rawQuery.toLowerCase().trim();
  const expandedTerms = expandQueryTerms(cleanQuery);

  // 1. Match Quick Triage scenario card if query is non-empty
  let matchedTriage = null;
  if (cleanQuery) {
    matchedTriage = triageList.find(card =>
      (card.triggers || []).some(t => cleanQuery.includes(t.toLowerCase()))
    ) || null;
  }

  // 2. Determine which JSON shards to fetch
  let targetShards = manifest.shards || [];
  if (activeFilter !== 'all') {
    targetShards = targetShards.filter(s => s.id === activeFilter || s.category === activeFilter);
  } else if (cleanQuery) {
    const triggered = targetShards.filter(s =>
      (s.triggers || []).some(t => expandedTerms.some(term => term.includes(t) || t.includes(term)))
    );
    // If specific triggers hit, fetch those first; otherwise fetch all shards
    if (triggered.length > 0) targetShards = triggered;
  }

  const shardArrays = await Promise.all(targetShards.map(fetchShard));
  const allStatutes = shardArrays.flat();

  // If query is empty, return starter featured statutes
  if (!cleanQuery) {
    return {
      triage: null,
      results: allStatutes.slice(0, 20).map(item => ({ ...item, _score: 50, _pinned: false }))
    };
  }

  // 3. Score & Rank every statute
  const scored = [];
  for (const item of allStatutes) {
    let score = 0;
    let pinned = false;

    const citation = (item.citation || '').toLowerCase();
    const title = (item.title || '').toLowerCase();
    const summary = (item.summary || '').toLowerCase();
    const fullText = (item.fullText || '').toLowerCase();
    const keywords = (item.keywords || []).join(' ').toLowerCase();

    // Exact or near-exact citation match pins to #1
    const normalizedCit = citation.replace(/[§.\s-]/g, '');
    const normalizedQ = cleanQuery.replace(/[§.\s-]/g, '');
    if (normalizedQ.length >= 3 && (citation === cleanQuery || normalizedCit.includes(normalizedQ))) {
      score += 100;
      pinned = true;
    }

    // Phrase & keyword scoring
    if (title.includes(cleanQuery)) score += 65;
    if (keywords.includes(cleanQuery)) score += 60;
    if (summary.includes(cleanQuery)) score += 40;

    // Individual expanded term hits
    for (const term of expandedTerms) {
      if (citation.includes(term)) score += 30;
      if (title.includes(term)) score += 20;
      if (keywords.includes(term)) score += 18;
      if (summary.includes(term)) score += 10;
      if (fullText.includes(term)) score += 5;
    }

    if (score > 0) {
      scored.push({ ...item, _score: score, _pinned: pinned });
    }
  }

  scored.sort((a, b) => b._score - a._score);

  return {
    triage: matchedTriage,
    results: scored
  };
}

async function findStatuteById(id) {
  const manifest = await loadManifest();
  const allArrays = await Promise.all((manifest.shards || []).map(fetchShard));
  return allArrays.flat().find(item => item.id === id) || null;
}
