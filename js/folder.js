/* js/folder.js — LocalStorage Research Folder, Notes & PDF Packet Export */

const FOLDER_STORAGE_KEY = 'mylaw2search_v2_folder';

function getSavedFolder() {
  try {
    return JSON.parse(localStorage.getItem(FOLDER_STORAGE_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function saveFolderToStorage(items) {
  localStorage.setItem(FOLDER_STORAGE_KEY, JSON.stringify(items));
  updateFolderBadge();
}

function updateFolderBadge() {
  const badge = document.getElementById('folderCount');
  if (badge) badge.textContent = getSavedFolder().length;
}

function addToResearchFolder(lawObj) {
  if (!lawObj || !lawObj.id) return;
  const folder = getSavedFolder();
  const exists = folder.some(item => item.id === lawObj.id);

  if (exists) {
    alert(`${lawObj.citation} is already in your Research Folder.`);
    return;
  }

  folder.push({
    id: lawObj.id,
    citation: lawObj.citation,
    title: lawObj.title,
    jurisdiction: lawObj.jurisdiction || '',
    state: lawObj.state || '',
    summary: lawObj.summary || '',
    fullText: lawObj.fullText || '',
    penalties: lawObj.penalties || '',
    officialUrl: lawObj.officialUrl || '',
    note: ''
  });

  saveFolderToStorage(folder);
  renderFolderDrawer();

  const saveBtn = document.getElementById('readerSaveBtn');
  if (saveBtn) {
    saveBtn.textContent = '✓ Saved to Folder';
    setTimeout(() => { saveBtn.textContent = '➕ Save to Folder'; }, 1800);
  }
}

function updateFolderNote(id, newNote) {
  const folder = getSavedFolder();
  const item = folder.find(entry => entry.id === id);
  if (item) {
    item.note = newNote;
    saveFolderToStorage(folder);
  }
}

function removeFromFolder(id) {
  const updated = getSavedFolder().filter(item => item.id !== id);
  saveFolderToStorage(updated);
  renderFolderDrawer();
}

function clearFolder() {
  if (!confirm('Clear all saved statutes from your Research Folder?')) return;
  saveFolderToStorage([]);
  renderFolderDrawer();
}

function renderFolderDrawer() {
  const container = document.getElementById('folderBody');
  if (!container) return;

  const folder = getSavedFolder();
  if (folder.length === 0) {
    container.innerHTML = `<p class="empty-msg">No statutes saved yet. Click "Save to Folder" on any statute to build a printable research packet.</p>`;
    return;
  }

  container.innerHTML = folder.map(item => `
    <div class="folder-item">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
        <div>
          <div class="card-meta">${escapeHtml(item.state)} • ${escapeHtml(item.citation)}</div>
          <strong>${escapeHtml(item.title)}</strong>
        </div>
        <button class="card-btn" style="color:#d93025;" onclick="removeFromFolder('${escapeHtml(item.id)}')">Remove</button>
      </div>
      <p style="font-size:13px; color:#3c4043; margin:8px 0;">${escapeHtml(item.summary)}</p>
      ${item.penalties ? `<p style="font-size:12px; color:#b31412; margin:4px 0;"><strong>Penalties:</strong> ${escapeHtml(item.penalties)}</p>` : ''}
      <textarea 
        class="folder-note" 
        rows="2" 
        placeholder="Add personal research notes, case numbers, or reminders..."
        onchange="updateFolderNote('${escapeHtml(item.id)}', this.value)"
      >${escapeHtml(item.note || '')}</textarea>
    </div>
  `).join('');
}

function toggleFolderDrawer() {
  const drawer = document.getElementById('folderDrawer');
  const reader = document.getElementById('readerDrawer');
  const backdrop = document.getElementById('drawerBackdrop');

  if (reader) reader.classList.add('hidden');
  renderFolderDrawer();
  drawer.classList.remove('hidden');
  backdrop.classList.remove('hidden');
}

function exportResearchPacket() {
  const folder = getSavedFolder();
  if (folder.length === 0) {
    alert('Add at least one statute to your Research Folder before printing or exporting to PDF.');
    return;
  }
  window.print();
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

document.addEventListener('DOMContentLoaded', updateFolderBadge);
