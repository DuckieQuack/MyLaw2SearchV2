/* js/app.js — Main UI Controller, Filter State, URL Sync & Geolocation */

let currentFilter = 'all';
let currentResults = [];
let userLocationLabel = 'New York & Federal (Default)';

async function runSearch() {
  const input = document.getElementById('searchInput');
  const clearBtn = document.getElementById('clearSearchBtn');
  const query = (input?.value || '').trim();

  if (clearBtn) {
    clearBtn.classList.toggle('hidden', query.length === 0);
  }

  // Update shareable search query parameter in URL
  const url = new URL(window.location.href);
  if (query) {
    url.searchParams.set('q', query);
  } else {
    url.searchParams.delete('q');
  }
  history.replaceState(null, '', url.toString());

  const { triage, results } = await searchAllSources(query, currentFilter);
  currentResults = results;

  renderTriageBanner(triage);
  renderResultsList(results, query);
}

function renderTriageBanner(triage) {
  const box = document.getElementById('triageContainer');
  if (!box) return;

  if (!triage) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }

  box.classList.remove('hidden');
  box.innerHTML = `
    <div class="triage-badge">⚡ Quick Scenario Triage • ${escapeHtml(triage.category || 'Key Rule')}</div>
    <h2 class="triage-title">${escapeHtml(triage.title)}</h2>
    <p class="triage-body">${escapeHtml(triage.answer)}</p>
    <div class="card-actions">
      ${triage.statuteId ? `<button class="card-btn read-btn" onclick="openStatuteById('${escapeHtml(triage.statuteId)}')">📖 Read Full Statute (${escapeHtml(triage.citation || '')})</button>` : ''}
    </div>
  `;
}

function renderResultsList(results, query) {
  const container = document.getElementById('results');
  const statsEl = document.getElementById('resultStats');
  if (!container) return;

  if (statsEl) {
    statsEl.textContent = query
      ? `${results.length} matching statute${results.length === 1 ? '' : 's'} for "${query}"`
      : `Showing ${results.length} featured statutes`;
  }

  if (results.length === 0) {
    container.innerHTML = `
      <div class="card" style="text-align:center; padding:28px;">
        <h3 style="margin:0 0 8px;">No local statutes matched "${escapeHtml(query)}"</h3>
        <p style="color:#5f6368; font-size:14px; margin:0 0 14px;">Try searching by statute number (e.g., <strong>49 CFR 395</strong>, <strong>VTL 1192</strong>) or switch filter tabs above.</p>
        <button class="card-btn read-btn" onclick="clearSearch()">Reset Search</button>
      </div>
    `;
    return;
  }

  container.innerHTML = results.map((item, idx) => `
    <article class="card">
      <div class="card-header">
        <span class="card-meta">${escapeHtml(item.state || 'Federal')} • ${escapeHtml(item.citation)}</span>
        ${item._pinned ? `<span class="pin-badge">📌 Exact Statute Match</span>` : ''}
      </div>
      <h3 class="card-title" onclick="openResultIndex(${idx})">${escapeHtml(item.title)}</h3>
      <p class="card-text">${escapeHtml(item.summary)}</p>
      <div class="card-actions">
        <button class="card-btn read-btn" onclick="openResultIndex(${idx})">📖 Read Full Text</button>
        <button class="card-btn" onclick="saveResultIndex(${idx})">➕ Save to Folder</button>
        ${item.officialUrl ? `<a href="${escapeHtml(item.officialUrl)}" target="_blank" rel="noopener noreferrer" class="card-btn">Official .gov ↗</a>` : ''}
      </div>
    </article>
  `).join('');
}

function openResultIndex(idx) {
  const item = currentResults[idx];
  if (item) openStatuteReader(item);
}

function saveResultIndex(idx) {
  const item = currentResults[idx];
  if (item) addToResearchFolder(item);
}

async function openStatuteById(id) {
  const found = await findStatuteById(id);
  if (found) openStatuteReader(found);
}

function quickQuery(text) {
  const input = document.getElementById('searchInput');
  if (input) input.value = text;
  runSearch();
}

function clearSearch() {
  const input = document.getElementById('searchInput');
  if (input) input.value = '';
  runSearch();
}

function setFilter(filterKey, btnEl) {
  currentFilter = filterKey;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  runSearch();
}

function resetHome(e) {
  if (e) e.preventDefault();
  currentFilter = 'all';
  document.querySelectorAll('.filter-btn').forEach((b, i) => b.classList.toggle('active', i === 0));
  clearSearch();
}

function detectLocation() {
  const statusEl = document.getElementById('locationStatus');
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser.');
    return;
  }
  if (statusEl) statusEl.innerHTML = 'Jurisdiction: <strong>Detecting location...</strong>';

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const { latitude, longitude } = pos.coords;
        const res = await fetch(`https://openstreetmap.org{latitude}&lon=${longitude}`);
        const data = await res.json();
        const city = data.address?.city || data.address?.town || data.address?.village || '';
        const state = data.address?.state || 'New York';
        userLocationLabel = city ? `${city}, ${state} & Federal` : `${state} & Federal`;
        if (statusEl) statusEl.innerHTML = `Jurisdiction: <strong>${escapeHtml(userLocationLabel)}</strong>`;
      } catch (e) {
        if (statusEl) statusEl.innerHTML = `Jurisdiction: <strong>${escapeHtml(userLocationLabel)}</strong>`;
      }
    },
    () => {
      if (statusEl) statusEl.innerHTML = `Jurisdiction: <strong>${escapeHtml(userLocationLabel)}</strong>`;
    }
  );
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const initialQ = params.get('q');
  if (initialQ) {
    const input = document.getElementById('searchInput');
    if (input) input.value = initialQ;
  }

  await runSearch();

  // If URL contains a direct #statute=ID deep link, open the reader automatically
  if (window.location.hash.startsWith('#statute=')) {
    const id = decodeURIComponent(window.location.hash.replace('#statute=', ''));
    openStatuteById(id);
  }
});
