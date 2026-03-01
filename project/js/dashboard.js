/* =========================================
   dashboard.js – File Storage & UI
   ========================================= */

// ── State ─────────────────────────────────────────────────────────────────────
let currentUser = null;
let viewMode = 'grid'; // 'grid' | 'list'
const MAX_STORAGE_BYTES = 50 * 1024 * 1024; // 50 MB

// ── Init ─────────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
    const sessionId = sessionStorage.getItem('vaultx_session');
    if (!sessionId) { window.location.href = 'index.html'; return; }

    const users = getUsers();
    currentUser = users[sessionId];
    if (!currentUser) { window.location.href = 'index.html'; return; }

    // Populate header
    const initials = currentUser.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    document.getElementById('userAvatar').textContent = initials;
    document.getElementById('userDisplayName').textContent = currentUser.name;

    // Populate profile
    document.getElementById('profileAvatarLg').textContent = initials;
    document.getElementById('profileName').textContent = currentUser.name;
    document.getElementById('profileId').textContent = currentUser.id;
    document.getElementById('profileSince').textContent = new Date(currentUser.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });

    renderFiles();
    updateStorage();
    setupDragDrop();
});

// ── Storage helpers ───────────────────────────────────────────────────────────
function getUsers() { return JSON.parse(localStorage.getItem('vaultx_users') || '{}'); }
function saveCurrentUser() {
    const users = getUsers();
    users[currentUser.id] = currentUser;
    localStorage.setItem('vaultx_users', JSON.stringify(users));
}

// ── Storage bar ──────────────────────────────────────────────────────────────
function updateStorage() {
    const used = (currentUser.files || []).reduce((a, f) => a + (f.size || 0), 0);
    const pct = Math.min((used / MAX_STORAGE_BYTES) * 100, 100).toFixed(1);
    document.getElementById('storageFill').style.width = pct + '%';
    document.getElementById('storagePercent').textContent = pct + '%';
    document.getElementById('storageDetail').textContent = `${formatSize(used)} / 50 MB`;
    document.getElementById('profileFiles').textContent = `${(currentUser.files || []).length} files`;
}

// ── File Rendering ────────────────────────────────────────────────────────────
function renderFiles(filter = '') {
    const files = (currentUser.files || []).filter(f =>
        f.name.toLowerCase().includes(filter.toLowerCase())
    );
    const container = document.getElementById('filesContainer');
    const empty = document.getElementById('emptyState');
    const label = document.getElementById('fileCountLabel');

    label.textContent = `${(currentUser.files || []).length} file${(currentUser.files || []).length !== 1 ? 's' : ''} stored`;
    container.innerHTML = '';

    if (!files.length) {
        empty.style.display = 'flex';
        return;
    }
    empty.style.display = 'none';

    files.forEach(file => {
        const el = viewMode === 'grid' ? buildGridCard(file) : buildListRow(file);
        container.appendChild(el);
    });

    updateStorage();
}

function renderRecent() {
    const files = [...(currentUser.files || [])]
        .sort((a, b) => new Date(b.lastOpened || b.uploadedAt) - new Date(a.lastOpened || a.uploadedAt))
        .slice(0, 20);
    const container = document.getElementById('recentContainer');
    const empty = document.getElementById('recentEmpty');
    container.innerHTML = '';
    if (!files.length) { empty.style.display = 'flex'; return; }
    empty.style.display = 'none';
    files.forEach(file => container.appendChild(buildListRow(file)));
}

// ── GRID CARD ─────────────────────────────────────────────────────────────────
function buildGridCard(file) {
    const div = document.createElement('div');
    div.className = 'file-card';
    div.setAttribute('data-id', file.id);

    const isImg = file.type.startsWith('image/');

    div.innerHTML = `
    ${isImg ? `<img class="file-thumb" src="${file.data}" alt="${escHtml(file.name)}" loading="lazy" />` : `
    <div class="file-icon-wrap" style="background:${typeColor(file.type)}20">
      <span style="font-size:2rem">${typeEmoji(file.type)}</span>
    </div>`}
    <div class="file-card-name" title="${escHtml(file.name)}">${escHtml(file.name)}</div>
    <div class="file-card-meta">${formatSize(file.size)}</div>
    <div class="file-card-actions">
      <button class="icon-btn" title="Download" onclick="event.stopPropagation();downloadFile('${file.id}')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
      </button>
      <button class="icon-btn danger" title="Delete" onclick="event.stopPropagation();confirmDelete('${file.id}')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
      </button>
    </div>
  `;
    div.addEventListener('click', () => openPreview(file.id));
    return div;
}

// ── LIST ROW ──────────────────────────────────────────────────────────────────
function buildListRow(file) {
    const div = document.createElement('div');
    div.className = 'file-row';
    div.setAttribute('data-id', file.id);
    const date = new Date(file.uploadedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

    div.innerHTML = `
    <div class="file-row-icon" style="background:${typeColor(file.type)}18">
      <span style="font-size:1.2rem">${typeEmoji(file.type)}</span>
    </div>
    <div class="file-row-info">
      <div class="file-row-name" title="${escHtml(file.name)}">${escHtml(file.name)}</div>
      <div class="file-row-meta">${formatSize(file.size)} · ${date}</div>
    </div>
    <div class="file-row-actions">
      <button class="icon-btn" title="Download" onclick="event.stopPropagation();downloadFile('${file.id}')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
      </button>
      <button class="icon-btn danger" title="Delete" onclick="event.stopPropagation();confirmDelete('${file.id}')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
      </button>
    </div>
  `;
    div.addEventListener('click', () => openPreview(file.id));
    return div;
}

// ── Upload ────────────────────────────────────────────────────────────────────
function uploadFiles(fileList) {
    if (!fileList || !fileList.length) return;
    const files = Array.from(fileList);
    let loaded = 0;

    const used = (currentUser.files || []).reduce((a, f) => a + (f.size || 0), 0);
    const totalNew = files.reduce((a, f) => a + f.size, 0);
    if (used + totalNew > MAX_STORAGE_BYTES) {
        showToast('Not enough storage space (50 MB limit).', 'error');
        return;
    }

    files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
            if (!currentUser.files) currentUser.files = [];
            currentUser.files.push({
                id: crypto.randomUUID ? crypto.randomUUID() : Date.now() + Math.random().toString(36),
                name: file.name,
                type: file.type || 'application/octet-stream',
                size: file.size,
                data: e.target.result,
                uploadedAt: new Date().toISOString(),
                lastOpened: null
            });
            loaded++;
            if (loaded === files.length) {
                saveCurrentUser();
                renderFiles(document.getElementById('searchInput').value);
                showToast(`${loaded} file${loaded > 1 ? 's' : ''} uploaded successfully!`, 'success');
                // Reset input
                document.getElementById('fileInput').value = '';
            }
        };
        reader.readAsDataURL(file);
    });
}

// ── Drag & Drop ───────────────────────────────────────────────────────────────
function setupDragDrop() {
    const zone = document.getElementById('dropZone');
    ['dragenter', 'dragover'].forEach(ev => {
        zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.add('drag-over'); });
    });
    ['dragleave', 'drop'].forEach(ev => {
        zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.remove('drag-over'); });
    });
    zone.addEventListener('drop', e => {
        uploadFiles(e.dataTransfer.files);
    });

    // Also allow drop on entire page
    document.body.addEventListener('dragover', e => e.preventDefault());
    document.body.addEventListener('drop', e => {
        e.preventDefault();
        if (e.target.closest('#dropZone')) return;
        uploadFiles(e.dataTransfer.files);
    });
}

// ── Preview ───────────────────────────────────────────────────────────────────
function openPreview(fileId) {
    const file = (currentUser.files || []).find(f => f.id === fileId);
    if (!file) return;

    // Update lastOpened
    file.lastOpened = new Date().toISOString();
    saveCurrentUser();

    const modal = document.getElementById('previewModal');
    const content = document.getElementById('previewContent');
    document.getElementById('previewFileName').textContent = file.name;

    content.innerHTML = '';

    const type = file.type;
    if (type.startsWith('image/')) {
        content.innerHTML = `<img src="${file.data}" alt="${escHtml(file.name)}" style="max-width:100%;border-radius:8px" />`;
    } else if (type.startsWith('video/')) {
        content.innerHTML = `<video controls style="width:100%;border-radius:8px"><source src="${file.data}" type="${type}"></video>`;
    } else if (type.startsWith('audio/')) {
        content.innerHTML = `<audio controls style="width:100%;margin-top:20px"><source src="${file.data}" type="${type}"></audio>`;
    } else if (type === 'application/pdf') {
        content.innerHTML = `<iframe src="${file.data}" style="width:100%;height:500px;border:none;border-radius:8px"></iframe>`;
    } else if (type.startsWith('text/') || type === 'application/json') {
        const b64 = file.data.split(',')[1] || '';
        let text = '';
        try { text = atob(b64); } catch (e) { text = 'Unable to decode file content.'; }
        content.innerHTML = `<pre style="white-space:pre-wrap;font-family:monospace;font-size:0.85rem;color:#94a3b8;line-height:1.6">${escHtml(text)}</pre>`;
    } else {
        content.innerHTML = `
      <div class="no-preview">
        <span style="font-size:4rem">${typeEmoji(type)}</span>
        <p style="font-size:1rem;font-weight:600">${escHtml(file.name)}</p>
        <p style="font-size:0.85rem">Preview not available for this file type</p>
        <button class="btn-upload" style="margin-top:8px" onclick="downloadFile('${file.id}')">Download File</button>
      </div>`;
    }

    // Download button
    document.getElementById('previewDownloadBtn').onclick = () => downloadFile(fileId);

    modal.style.display = 'flex';
}

function closePreview(e) {
    if (e.target === document.getElementById('previewModal')) closePreviewDirect();
}
function closePreviewDirect() {
    document.getElementById('previewModal').style.display = 'none';
    document.getElementById('previewContent').innerHTML = '';
}

// ── Download ──────────────────────────────────────────────────────────────────
function downloadFile(fileId) {
    const file = (currentUser.files || []).find(f => f.id === fileId);
    if (!file) return;
    const a = document.createElement('a');
    a.href = file.data;
    a.download = file.name;
    a.click();
    showToast(`Downloading ${file.name}`, 'info');
}

// ── Delete ────────────────────────────────────────────────────────────────────
let pendingDeleteId = null;
function confirmDelete(fileId) {
    const file = (currentUser.files || []).find(f => f.id === fileId);
    if (!file) return;
    pendingDeleteId = fileId;
    document.getElementById('deleteFileName').textContent = file.name;
    document.getElementById('deleteModal').style.display = 'flex';
    document.getElementById('confirmDeleteBtn').onclick = () => {
        currentUser.files = (currentUser.files || []).filter(f => f.id !== pendingDeleteId);
        saveCurrentUser();
        document.getElementById('deleteModal').style.display = 'none';
        renderFiles(document.getElementById('searchInput').value);
        showToast('File deleted.', 'info');
        pendingDeleteId = null;
    };
}

// ── Search ────────────────────────────────────────────────────────────────────
function searchFiles(val) {
    renderFiles(val);
}

// ── View mode ─────────────────────────────────────────────────────────────────
function setView(mode) {
    viewMode = mode;
    const container = document.getElementById('filesContainer');
    container.className = `files-container ${mode}-view`;
    document.getElementById('btnGrid').classList.toggle('active', mode === 'grid');
    document.getElementById('btnList').classList.toggle('active', mode === 'list');
    renderFiles(document.getElementById('searchInput').value);
}

// ── Sections ──────────────────────────────────────────────────────────────────
function showSection(name) {
    ['files', 'recent', 'profile'].forEach(s => {
        document.getElementById(`section${capitalize(s)}`).style.display = s === name ? 'block' : 'none';
        document.getElementById(`nav${capitalize(s)}`).classList.toggle('active', s === name);
    });
    if (name === 'recent') renderRecent();
    closeSidebarOnMobile();
}

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// ── Sidebar (mobile) ─────────────────────────────────────────────────────────
function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}
function closeSidebarOnMobile() {
    if (window.innerWidth <= 768) document.getElementById('sidebar').classList.remove('open');
}

// ── Logout ────────────────────────────────────────────────────────────────────
function logout() {
    sessionStorage.removeItem('vaultx_session');
    window.location.href = 'index.html';
}

// ── Delete Account ────────────────────────────────────────────────────────────
function deleteAccount() {
    if (!confirm(`Are you sure you want to permanently delete your account "${currentUser.id}"? All your files will be lost.`)) return;
    const users = getUsers();
    delete users[currentUser.id];
    localStorage.setItem('vaultx_users', JSON.stringify(users));
    sessionStorage.removeItem('vaultx_session');
    window.location.href = 'index.html';
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(msg, type = 'info') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = `toast ${type} show`;
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 3500);
}

// ── Utility ───────────────────────────────────────────────────────────────────
function formatSize(bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
}

function escHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function typeEmoji(mime) {
    if (!mime) return '📄';
    if (mime.startsWith('image/')) return '🖼️';
    if (mime.startsWith('video/')) return '🎬';
    if (mime.startsWith('audio/')) return '🎵';
    if (mime === 'application/pdf') return '📑';
    if (mime.startsWith('text/')) return '📝';
    if (mime.includes('spreadsheet') || mime.includes('excel')) return '📊';
    if (mime.includes('presentation') || mime.includes('powerpoint')) return '📽️';
    if (mime.includes('word') || mime.includes('document')) return '📃';
    if (mime.includes('zip') || mime.includes('rar') || mime.includes('7z')) return '🗜️';
    return '📄';
}

function typeColor(mime) {
    if (!mime) return '#6366f1';
    if (mime.startsWith('image/')) return '#22d3ee';
    if (mime.startsWith('video/')) return '#f59e0b';
    if (mime.startsWith('audio/')) return '#a855f7';
    if (mime === 'application/pdf') return '#f87171';
    if (mime.startsWith('text/')) return '#4ade80';
    if (mime.includes('sheet')) return '#34d399';
    if (mime.includes('word')) return '#60a5fa';
    return '#6366f1';
}
