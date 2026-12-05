/* js/reader-drawer.js — Slide-Over Full-Text Statute Viewer & Deep-Link Sharing */

let activeStatute = null;

function openStatuteReader(lawObj) {
  if (!lawObj) return;
  activeStatute = lawObj;

  const reader = document.getElementById('readerDrawer');
  const folder = document.getElementById('folderDrawer');
  const backdrop = document.getElementById('drawerBackdrop');
  const crumbsEl = document.getElementById('readerBreadcrumbs');
  const bodyEl = document.getElementById('readerBody');

  if (folder) folder.classList.add('hidden');

  // Render breadcrumbs
  const crumbs = Array.isArray(lawObj.breadcrumbs) && lawObj.breadcrumbs.length
    ? lawObj.breadcrumbs.join(' › ')
    : `${lawObj.state || 'Statute'} › ${lawObj.citation}`;
  crumbsEl.textContent = crumbs;

  // Render statute body
  bodyEl.innerHTML = `
    <div class="card-meta">${escapeHtml(lawObj.state || 'Statutory Reference')} • ${escapeHtml((lawObj.jurisdiction || '').toUpperCase())}</div>
    <h2 style="margin:6px 0 4px; font-size:1.35rem;">${escapeHtml(lawObj.citation)} — ${escapeHtml(lawObj.title)}</h2>
    <p style="color:#5f6368; font-size:14px; margin-top:4px;">${escapeHtml(lawObj.summary || '')}</p>

    <h3 style="font-size:13px; text-transform:uppercase; color:#5f6368; margin:18px 0 6px;">Full Statutory / Regulatory Text</h3>
    <div class="statute-fulltext">${escapeHtml(lawObj.fullText || lawObj.summary || 'Full text not yet indexed locally. Use the official source link below.')}</div>

    ${lawObj.penalties ? `
      <div class="penalty-box">
        <strong>Penalties, Points &amp; Enforcement:</strong><br/>
        ${escapeHtml(lawObj.penalties)}
      </div>
    ` : ''}

    ${lawObj.officialUrl ? `
      <div style="margin-top:18px;">
        <a href="${escapeHtml(lawObj.officialUrl)}" target="_blank" rel="noopener noreferrer" class="card-btn">
          Verify on Official Government Source ↗
        </a>
      </div>
    ` : ''}
  `;

  // Wire drawer action buttons
  document.getElementById('readerCopyBtn').onclick = () => copyStatuteCitation(lawObj);
  document.getElementById('readerShareBtn').onclick = () => copyDirectStatuteLink(lawObj);
  document.getElementById('readerSaveBtn').onclick = () => addToResearchFolder(lawObj);

  // Sync URL hash for shareable deep links
  if (lawObj.id) {
    history.replaceState(null, '', `#statute=${encodeURIComponent(lawObj.id)}`);
  }

  reader.classList.remove('hidden');
  backdrop.classList.remove('hidden');
}

function copyStatuteCitation(lawObj) {
  const text = `${lawObj.citation} — ${lawObj.title}\n${lawObj.summary || ''}\nSource: ${lawObj.officialUrl || window.location.href}`;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById('readerCopyBtn');
    btn.textContent = '✓ Citation Copied';
    setTimeout(() => { btn.textContent = '📋 Copy Citation'; }, 1600);
  });
}

function copyDirectStatuteLink(lawObj) {
  const shareUrl = `${window.location.origin}${window.location.pathname}#statute=${encodeURIComponent(lawObj.id)}`;
  navigator.clipboard.writeText(shareUrl).then(() => {
    const btn = document.getElementById('readerShareBtn');
    btn.textContent = '✓ Link Copied';
    setTimeout(() => { btn.textContent = '🔗 Copy Direct Link'; }, 1600);
  });
}

function closeAllDrawers() {
  document.getElementById('readerDrawer')?.classList.add('hidden');
  document.getElementById('folderDrawer')?.classList.add('hidden');
  document.getElementById('drawerBackdrop')?.classList.add('hidden');

  if (window.location.hash.startsWith('#statute=')) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAllDrawers();
});
