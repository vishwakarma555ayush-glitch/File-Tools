// Application State, Auth Gate for Pro Tools, Profile Drawer & Search
const appState = {
  user: JSON.parse(localStorage.getItem('ft_user') || 'null'),
  theme: localStorage.getItem('ft_theme') || 'light',
  recent: JSON.parse(localStorage.getItem('ft_recent') || '[]'),
  history: JSON.parse(localStorage.getItem('ft_history') || '[]'),
  settings: JSON.parse(localStorage.getItem('ft_settings') || '{"quality":0.7,"autoDownload":false,"saveHistory":true}'),
  activeCategory: 'all',
  searchQuery: '',
  activeTool: null,
  selectedFiles: [],
  pendingToolAfterAuth: null
};

document.addEventListener('DOMContentLoaded', () => {
  applyTheme(appState.theme);
  syncAuthUI();
  renderToolsGrid();
  renderRecentBar();
  updateHistoryBadge();

  // Search listener & '/' shortcut
  const searchInput = document.getElementById('globalSearch');
  searchInput.addEventListener('input', e => {
    appState.searchQuery = e.target.value.toLowerCase().trim();
    renderToolsGrid();
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault(); searchInput.focus();
    }
  });

  // Filter chips
  document.querySelectorAll('.filter-chip').forEach(btn => {
    btn.addEventListener('click', () => filterCategory(btn.dataset.cat));
  });

  // Theme toggle
  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    applyTheme(appState.theme === 'light' ? 'dark' : 'light');
  });

  // History button
  document.getElementById('historyBtn').addEventListener('click', () => {
    if (!appState.history.length) {
      showToast('🕒 No processed files in history yet.');
      return;
    }
    const summary = appState.history.slice(0, 4).map(h => `${h.tool} (${formatBytes(h.after)})`).join(' • ');
    showToast('🕒 Recent: ' + summary);
  });
});

function filterCategory(cat) {
  appState.activeCategory = cat;
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.toggle('active', c.dataset.cat === cat));
  renderToolsGrid();
}

function resetHome() {
  appState.activeCategory = 'all';
  appState.searchQuery = '';
  document.getElementById('globalSearch').value = '';
  filterCategory('all');
}

function renderToolsGrid() {
  const grid = document.getElementById('toolsGrid');
  const filtered = TOOLS_REGISTRY.filter(t => {
    const matchesCat = appState.activeCategory === 'all'
      || (appState.activeCategory === 'pro' && t.pro)
      || t.cat === appState.activeCategory;
    const matchesQuery = !appState.searchQuery
      || t.title.toLowerCase().includes(appState.searchQuery)
      || t.desc.toLowerCase().includes(appState.searchQuery)
      || t.cat.includes(appState.searchQuery);
    return matchesCat && matchesQuery;
  });

  if (!filtered.length) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted);">No matching tools found. Try clearing your search filter.</div>`;
    return;
  }

  grid.innerHTML = filtered.map(tool => `
    <div class="tool-card" onclick="openTool('${tool.id}')">
      <div>
        <div class="tool-top">
          <div class="tool-icon">${tool.icon}</div>
          <div class="tool-badges">
            <span class="cat-tag">${tool.cat}</span>
            ${tool.pro ? `<span class="pro-tag">${appState.user ? '✓ PRO' : '🔒 PRO'}</span>` : ''}
          </div>
        </div>
        <h3>${tool.title}</h3>
        <p>${tool.desc}</p>
      </div>
      <div class="tool-footer">
        <span>${tool.pro && !appState.user ? 'Sign In Required' : 'Open Tool'}</span>
        <span>→</span>
      </div>
    </div>
  `).join('');
}

function openTool(toolId) {
  const tool = TOOLS_REGISTRY.find(t => t.id === toolId);
  if (!tool) return;

  // Enforce Sign-In for Advanced Pro Features
  if (tool.pro && !appState.user) {
    appState.pendingToolAfterAuth = toolId;
    showToast('🔒 "' + tool.title + '" is an Advanced Pro Tool. Please Sign In or Sign Up!');
    openAuthModal('signin');
    return;
  }

  appState.activeTool = tool;
  appState.selectedFiles = [];
  addRecentTool(tool.id);

  document.getElementById('wsIcon').innerText = tool.icon;
  document.getElementById('wsTitle').innerText = tool.title;
  document.getElementById('wsDesc').innerText = tool.desc;
  document.getElementById('wsProBadge').classList.toggle('hidden', !tool.pro);

  renderToolWorkspace(tool);
  document.getElementById('workspaceModal').classList.remove('hidden');
}

function closeWorkspace() {
  document.getElementById('workspaceModal').classList.add('hidden');
  appState.activeTool = null;
}

// RECENT TOOLS & HISTORY
function addRecentTool(id) {
  appState.recent = [id, ...appState.recent.filter(x => x !== id)].slice(0, 5);
  localStorage.setItem('ft_recent', JSON.stringify(appState.recent));
  renderRecentBar();
}

function renderRecentBar() {
  const bar = document.getElementById('recentToolsBar');
  const list = document.getElementById('recentToolsList');
  if (!appState.recent.length) { bar.classList.add('hidden'); return; }
  bar.classList.remove('hidden');
  list.innerHTML = appState.recent.map(id => {
    const t = TOOLS_REGISTRY.find(x => x.id === id);
    return t ? `<button class="recent-chip" onclick="openTool('${t.id}')">${t.icon} ${t.title}</button>` : '';
  }).join('');
}

function logHistory(toolTitle, before, after) {
  if (!appState.settings.saveHistory) return;
  appState.history.unshift({ tool: toolTitle, before, after, time: Date.now() });
  appState.history = appState.history.slice(0, 20);
  localStorage.setItem('ft_history', JSON.stringify(appState.history));
  updateHistoryBadge();
}

function updateHistoryBadge() {
  document.getElementById('historyCount').innerText = appState.history.length;
}

// AUTHENTICATION (SIGN IN / SIGN UP)
function openAuthModal(mode = 'signin') {
  switchAuthTab(mode);
  document.getElementById('authModal').classList.remove('hidden');
}

function closeAuthModal() {
  document.getElementById('authModal').classList.add('hidden');
}

function switchAuthTab(mode) {
  const isSignup = mode === 'signup';
  document.getElementById('tabSignin').classList.toggle('active', !isSignup);
  document.getElementById('tabSignup').classList.toggle('active', isSignup);
  document.getElementById('signupNameGroup').classList.toggle('hidden', !isSignup);
  document.getElementById('authModalTitle').innerText = isSignup ? 'Create Free FILETOOLS Account' : 'Welcome Back to FILETOOLS';
  document.getElementById('authSubmitBtn').innerText = isSignup ? 'Create Account & Unlock Pro' : 'Sign In & Unlock All Tools';
}

function handleAuthSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('authEmail').value.trim();
  const rawName = document.getElementById('authName').value.trim();
  const name = rawName || email.split('@')[0].replace(/[^a-zA-Z0-9 ]/g, ' ').trim() || 'Pro User';
  completeLogin({ name, email });
}

function demoQuickLogin() {
  completeLogin({ name: 'Aarav Sharma', email: 'aarav@filetools.app' });
}

function completeLogin(userObj) {
  appState.user = userObj;
  localStorage.setItem('ft_user', JSON.stringify(userObj));
  closeAuthModal();
  syncAuthUI();
  renderToolsGrid();
  showToast('🎉 Welcome, ' + userObj.name + '! All Advanced Pro Tools Unlocked.');

  if (appState.pendingToolAfterAuth) {
    const nextId = appState.pendingToolAfterAuth;
    appState.pendingToolAfterAuth = null;
    openTool(nextId);
  }
}

function logoutUser() {
  appState.user = null;
  localStorage.removeItem('ft_user');
  document.getElementById('profileDrawer').classList.add('hidden');
  syncAuthUI();
  renderToolsGrid();
  showToast('👋 Signed out successfully.');
}

function syncAuthUI() {
  const authBtns = document.getElementById('authButtons');
  const profWrap = document.getElementById('profileMenuWrapper');
  if (appState.user) {
    authBtns.classList.add('hidden');
    profWrap.classList.remove('hidden');
    const initial = appState.user.name.charAt(0).toUpperCase();
    document.getElementById('navAvatar').innerText = initial;
    document.getElementById('navUserName').innerText = appState.user.name;
    document.getElementById('drawerAvatar').innerText = initial;
    document.getElementById('drawerName').innerText = appState.user.name;
    document.getElementById('drawerEmail').innerText = appState.user.email;
    document.getElementById('settingDisplayName').value = appState.user.name;
  } else {
    authBtns.classList.remove('hidden');
    profWrap.classList.add('hidden');
  }
  document.getElementById('settingThemeSelect').value = appState.theme;
  document.getElementById('settingQuality').value = String(appState.settings.quality || 0.7);
  document.getElementById('settingAutoDownload').checked = !!appState.settings.autoDownload;
  document.getElementById('settingSaveHistory').checked = appState.settings.saveHistory !== false;
}

// PROFILE DRAWER & SETTINGS
function toggleProfileDrawer() {
  document.getElementById('profileDrawer').classList.toggle('hidden');
}

function saveProfileName() {
  if (!appState.user) return;
  const val = document.getElementById('settingDisplayName').value.trim();
  if (!val) return;
  appState.user.name = val;
  localStorage.setItem('ft_user', JSON.stringify(appState.user));
  syncAuthUI();
  showToast('✅ Profile name updated!');
}

function applyTheme(theme) {
  appState.theme = theme;
  localStorage.setItem('ft_theme', theme);
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('themeToggleBtn').innerText = theme === 'dark' ? '☀️' : '🌙';
  const sel = document.getElementById('settingThemeSelect');
  if (sel) sel.value = theme;
}

function applyThemeFromSelect(val) {
  applyTheme(val);
}

function setAccent(primary, dark) {
  document.documentElement.style.setProperty('--primary', primary);
  document.documentElement.style.setProperty('--primary-dark', dark);
  showToast('🎨 Accent color updated!');
}

function saveAdvancedSettings() {
  appState.settings = {
    quality: parseFloat(document.getElementById('settingQuality').value),
    autoDownload: document.getElementById('settingAutoDownload').checked,
    saveHistory: document.getElementById('settingSaveHistory').checked
  };
  localStorage.setItem('ft_settings', JSON.stringify(appState.settings));
  showToast('⚙️ Advanced settings saved!');
}

function clearAppCache() {
  appState.recent = [];
  appState.history = [];
  localStorage.removeItem('ft_recent');
  localStorage.removeItem('ft_history');
  renderRecentBar();
  updateHistoryBadge();
  showToast('🧹 Local history & cache cleared.');
}

function showToast(msg) {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerText = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}
