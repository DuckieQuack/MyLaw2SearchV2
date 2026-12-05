/* js/converter.js — V1 JavaScript to V2 JSON Shard Migration Engine */

const SHARD_DEFAULTS = {
  'ny-vtl': { state: 'New York', filename: 'ny-vtl.json', rootCrumb: 'NY VTL' },
  'ny-penal': { state: 'New York', filename: 'ny-penal-cpl.json', rootCrumb: 'NY Penal / CPL' },
  'dot': { state: 'Federal (DOT/FMCSA)', filename: 'dot-fmcsa.json', rootCrumb: 'Title 49 CFR' },
  'federal': { state: 'Federal', filename: 'federal-code.json', rootCrumb: 'U.S. Code' },
  'local': { state: 'New York (Municipal)', filename: 'local-municipal.json', rootCrumb: 'Municipal Code' }
};

function loadJsFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    document.getElementById('v1Input').value = e.target.result || '';
    const statusEl = document.getElementById('convStatus');
    statusEl.className = 'status-pill';
    statusEl.textContent = `Loaded ${file.name} (${Math.round(file.size / 1024)} KB)`;
  };
  reader.readAsText(file);
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function extractRecordsFromV1Code(rawCode) {
  const sandboxWindow = {};
  const wrapped = `
    const window = sandboxWindow;
    const self = sandboxWindow;
    ${rawCode}
    return {
      windowObj: sandboxWindow,
      locals: [
        typeof STATUTE_TREE !== 'undefined' ? STATUTE_TREE : null,
        typeof NY_TRAFFIC_VIOLATIONS !== 'undefined' ? NY_TRAFFIC_VIOLATIONS : null,
        typeof NY_PENAL_AND_CPL !== 'undefined' ? NY_PENAL_AND_CPL : null,
        typeof DOT_REGULATIONS !== 'undefined' ? DOT_REGULATIONS : null,
        typeof LAWS !== 'undefined' ? LAWS : null,
        typeof laws !== 'undefined' ? laws : null
      ].filter(Boolean)
    };
  `;

  const runner = new Function('sandboxWindow', wrapped);
  const result = runner(sandboxWindow);

  let collected = [];
  for (const item of result.locals) {
    if (Array.isArray(item)) collected = collected.concat(item);
  }
  for (const val of Object.values(result.windowObj)) {
    if (Array.isArray(val)) collected = collected.concat(val);
  }

  if (collected.length === 0) {
    const parsed = JSON.parse(rawCode);
    if (Array.isArray(parsed)) collected = parsed;
  }

  return collected;
}

function normalizeRecord(raw, shardKey, idx) {
  const meta = SHARD_DEFAULTS[shardKey] || SHARD_DEFAULTS['ny-vtl'];
  const citation = (raw.citation || raw.code || raw.section || raw.statute || `Section ${idx + 1}`).trim();
  const title = (raw.title || raw.name || raw.offense || citation).trim();
  const summary = (raw.summary || raw.description || raw.desc || raw.text || '').trim();
  const fullText = (raw.fullText || raw.full_text || raw.text || raw.body || summary).trim();
  const penalties = (raw.penalties || raw.penalty || raw.fine || raw.punishment || '').trim();
  const officialUrl = (raw.officialUrl || raw.url || raw.link || '').trim();

  let keywords = [];
  if (Array.isArray(raw.keywords)) {
    keywords = raw.keywords.map(k => String(k).toLowerCase().trim()).filter(Boolean);
  } else if (typeof raw.keywords === 'string') {
    keywords = raw.keywords.split(',').map(k => k.toLowerCase().trim()).filter(Boolean);
  }

  const autoTags = [citation.toLowerCase(), ...title.toLowerCase().split(/\s+/).filter(w => w.length > 3)];
  keywords = Array.from(new Set([...keywords, ...autoTags]));

  const idBase = slugify(`${shardKey}-${citation}-${title}`) || `${shardKey}-item-${idx + 1}`;

  return {
    id: raw.id || idBase,
    citation,
    title,
    jurisdiction: shardKey,
    state: raw.state || meta.state,
    breadcrumbs: Array.isArray(raw.breadcrumbs) && raw.breadcrumbs.length
      ? raw.breadcrumbs
      : [meta.rootCrumb, citation],
    summary: summary || title,
    fullText: fullText || summary || title,
    penalties,
    keywords,
    officialUrl
  };
}

function convertV1ToV2() {
  const rawCode = document.getElementById('v1Input').value.trim();
  const shardKey = document.getElementById('targetShard').value;
  const statusEl = document.getElementById('convStatus');
  const outputEl = document.getElementById('v2Output');

  if (!rawCode) {
    statusEl.className = 'error-pill';
    statusEl.textContent = 'Paste your V1 .js file contents first.';
    return;
  }

  try {
    const rawItems = extractRecordsFromV1Code(rawCode);
    if (!rawItems.length) {
      throw new Error('No statute array found in pasted code.');
    }

    const flattened = [];
    rawItems.forEach((entry, i) => {
      flattened.push(normalizeRecord(entry, shardKey, i));

      const subs = entry.substatutes || entry.subStatutes || entry.children || [];
      if (Array.isArray(subs)) {
        subs.forEach((sub, sIdx) => {
          flattened.push(normalizeRecord({
            ...sub,
            state: sub.state || entry.state,
            officialUrl: sub.officialUrl || sub.url || entry.officialUrl || entry.url,
            breadcrumbs: [
              SHARD_DEFAULTS[shardKey].rootCrumb,
              entry.citation || entry.title || 'Category',
              sub.citation || sub.title || `Sub ${sIdx + 1}`
            ]
          }, shardKey, `${i}-${sIdx}`));
        });
      }
    });

    const seen = new Set();
    const deduped = flattened.filter(item => {
      const key = `${item.citation.toLowerCase()}|${item.title.toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    outputEl.value = JSON.stringify(deduped, null, 2);
    statusEl.className = 'status-pill';
    statusEl.textContent = `✓ Converted ${deduped.length} clean V2 statutes!`;
  } catch (err) {
    statusEl.className = 'error-pill';
    statusEl.textContent = `Error: ${err.message}`;
  }
}

function copyJsonOutput() {
  const text = document.getElementById('v2Output').value;
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById('copyJsonBtn');
    btn.textContent = '✓ Copied!';
    setTimeout(() => { btn.textContent = '📋 Copy JSON'; }, 1600);
  });
}

function downloadJsonOutput() {
  const text = document.getElementById('v2Output').value;
  if (!text) return;
  const shardKey = document.getElementById('targetShard').value;
  const filename = SHARD_DEFAULTS[shardKey]?.filename || 'converted-shard.json';
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
