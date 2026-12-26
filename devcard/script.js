/* DEVCARD - Live GitHub developer dashboard
   GitHub REST API + Chart.js
*/

// ---------- DOM refs ----------
const form = document.getElementById('searchForm');
const input = document.getElementById('usernameInput');
const searchBtn = document.getElementById('searchBtn');
const btnLabel = searchBtn.querySelector('.btn-label');
const btnSpinner = document.getElementById('btnSpinner');
const formHint = document.getElementById('formHint');

const emptyState = document.getElementById('emptyState');
const results = document.getElementById('results');
const loadingState = document.getElementById('loadingState');
const errorBox = document.getElementById('errorBox');
const errorTitle = document.getElementById('errorTitle');
const errorMsg = document.getElementById('errorMsg');

const recentRow = document.getElementById('recentRow');
const recentChips = document.getElementById('recentChips');
const clearRecentBtn = document.getElementById('clearRecent');
const clearProfileBtn = document.getElementById('clearProfileBtn');

// ---------- Constants ----------
const API_BASE = 'https://api.github.com';
const LANG_COLORS = {
  JavaScript:'#f7df1e', TypeScript:'#3178c6', Python:'#3572A5', Java:'#b07219',
  'C++':'#f34b7d', C:'#555555', Rust:'#dea584', Go:'#00ADD8', PHP:'#4F5D95',
  Ruby:'#701516', HTML:'#e34c26', CSS:'#563d7c', Dart:'#00B4AB', Swift:'#F05138',
  Kotlin:'#A97BFF', Vue:'#41b883', React:'#61dafb', Shell:'#89e051', PowerShell:'#89e051',
  Jupyter:'#DA5B0B', JupyterNotebook:'#DA5B0B', 'Jupyter Notebook':'#DA5B0B'
};
const FALLBACK_COLORS = ['#22d3ee','#818cf8','#34d399','#fbbf24','#f472b6','#fb7185','#a78bfa','#38bdf8','#4ade80','#facc15'];
const fmt = new Intl.NumberFormat('en');
let langChart = null;
let currentAbort = null;

// ---------- Helpers ----------
function show(el){ el.classList.remove('hidden'); }
function hide(el){ el.classList.add('hidden'); }
function formatNum(n){ return fmt.format(n ?? 0); }
function timeAgo(dateStr){
  if(!dateStr) return '';
  const d = new Date(dateStr);
  const diff = Date.now() - d.getTime();
  const days = Math.floor(diff/86400000);
  if(days < 1) return 'today';
  if(days < 30) return `${days}d ago`;
  if(days < 365) return `${Math.floor(days/30)}mo ago`;
  return `${(days/365).toFixed(1).replace(/\.0$/,'')}y ago`;
}
function escapeHtml(s){
  return (s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function getLangColor(lang){
  return LANG_COLORS[lang] || FALLBACK_COLORS[Math.abs(hashCode(lang)) % FALLBACK_COLORS.length];
}
function hashCode(s){ let h=0; for(let i=0;i<s.length;i++) h = (h<<5)-h+s.charCodeAt(i); return h; }

function setLoading(isLoading){
  if(isLoading){
    show(loadingState); hide(results); hide(emptyState); hide(errorBox);
    btnLabel.textContent = 'Fetching…';
    show(btnSpinner);
    searchBtn.disabled = true;
    formHint.textContent = 'Fetching live data from GitHub…';
  } else {
    hide(loadingState);
    btnLabel.textContent = 'Fetch Profile';
    hide(btnSpinner);
    searchBtn.disabled = false;
    formHint.innerHTML = 'Press <kbd>Enter</kbd> to search · No API key needed';
  }
}

function showError(title, msg){
  errorTitle.textContent = title;
  errorMsg.textContent = msg;
  show(errorBox);
  hide(results); hide(emptyState);
}

document.getElementById('dismissError').addEventListener('click', () => {
  hide(errorBox);
});

// ---------- Recent searches ----------
const RECENT_KEY = 'devcard_recent';
function loadRecent(){
  try{ return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); }catch{ return []; }
}
function saveRecent(list){
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0,6)));
  renderRecent();
}
function renderRecent(){
  const list = loadRecent();
  recentChips.innerHTML = '';
  list.forEach(u => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = u; b.dataset.user = u;
    b.addEventListener('click', () => { input.value = u; fetchUser(u); });
    recentChips.appendChild(b);
  });
  if(list.length) show(recentRow); else hide(recentRow);
}
clearRecentBtn.addEventListener('click', () => {
  localStorage.removeItem(RECENT_KEY);
  hide(recentRow);
  recentChips.innerHTML = '';
});
renderRecent();

// ---------- Sample chips ----------
document.querySelectorAll('#sampleChips .chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const u = chip.dataset.user;
    input.value = u;
    fetchUser(u);
  });
});

// ---------- API ----------
async function gh(path, signal){
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Accept': 'application/vnd.github+json' },
    signal
  });
  if(res.status === 404) throw new Error('USER_NOT_FOUND');
  if(res.status === 403){
    const remaining = res.headers.get('x-ratelimit-remaining');
    if(remaining === '0') throw new Error('RATE_LIMIT');
    throw new Error('FORBIDDEN');
  }
  if(!res.ok) throw new Error(`HTTP_${res.status}`);
  return res.json();
}

async function fetchUser(username){
  const u = (username || '').trim();
  if(!u){
    showError('No username entered', 'Type a GitHub username above and hit Fetch Profile — for example “torvalds”.');
    input.focus();
    return;
  }
  // Abort previous request if any
  if(currentAbort) currentAbort.abort();
  const controller = new AbortController();
  currentAbort = controller;
  setLoading(true);
  hide(errorBox);

  try{
    const [profile, repos] = await Promise.all([
      gh(`/users/${encodeURIComponent(u)}`, controller.signal),
      gh(`/users/${encodeURIComponent(u)}/repos?per_page=100&sort=updated`, controller.signal)
    ]);

    // Save to recent
    const recent = [profile.login, ...loadRecent().filter(x => x.toLowerCase() !== profile.login.toLowerCase())];
    saveRecent(recent);

    render(profile, repos);
    hide(emptyState); hide(errorBox); show(results);
  } catch(err){
    if(err.name === 'AbortError') return; // superseded by newer request
    if(err.message === 'USER_NOT_FOUND'){
      showError(`User “${u}” not found`, 'Double-check the spelling — GitHub usernames are case-insensitive but must match exactly. Try “torvalds” or “gaearon”.');
    } else if(err.message === 'RATE_LIMIT'){
      showError('GitHub rate limit reached', 'The public API allows 60 requests/hour per IP without a key. Wait a few minutes and try again.');
    } else if(err.message === 'FORBIDDEN'){
      showError('Access forbidden', 'GitHub refused the request. Try again later.');
    } else {
      showError('Network problem', 'Could not reach the GitHub API. Check your connection and try again.');
    }
  } finally {
    if(currentAbort === controller){
      setLoading(false);
      currentAbort = null;
    }
  }
}

function render(profile, repos){
  // Profile
  const avatarImg = document.getElementById('pAvatar');
  avatarImg.src = profile.avatar_url;
  avatarImg.alt = `${profile.login} avatar`;

  document.getElementById('pName').textContent = profile.name || profile.login;
  const loginLink = document.getElementById('pLogin');
  loginLink.textContent = '@' + profile.login;
  loginLink.href = profile.html_url;

  const profileLink = document.getElementById('pProfileLink');
  profileLink.href = profile.html_url;

  const hireable = document.getElementById('pHireable');
  if(profile.hireable){
    show(hireable); hireable.href = profile.html_url;
  } else hide(hireable);

  document.getElementById('pBio').textContent = profile.bio || 'No bio provided.';

  const meta = document.getElementById('pMeta');
  meta.innerHTML = '';
  const addMeta = (label, value) => {
    if(!value) return;
    const li = document.createElement('li');
    li.innerHTML = `<span>${escapeHtml(label)}</span> <strong style="color:#e2e8f0;font-weight:600">${escapeHtml(value)}</strong>`;
    meta.appendChild(li);
  };
  addMeta('Company', profile.company);
  addMeta('Location', profile.location);
  if(profile.blog){
    const li = document.createElement('li');
    const url = profile.blog.startsWith('http') ? profile.blog : 'https://' + profile.blog;
    li.innerHTML = `<a href="${escapeHtml(url)}" target="_blank" rel="noopener" style="color:#22d3ee;text-decoration:none">${escapeHtml(profile.blog.replace(/^https?:\/\//,''))}</a>`;
    meta.appendChild(li);
  }
  if(profile.twitter_username){
    const li = document.createElement('li');
    li.innerHTML = `<a href="https://twitter.com/${escapeHtml(profile.twitter_username)}" target="_blank" rel="noopener" style="color:#94a3b8;text-decoration:none">@${escapeHtml(profile.twitter_username)}</a>`;
    meta.appendChild(li);
  }
  addMeta('Joined', profile.created_at ? new Date(profile.created_at).toLocaleDateString('en-US',{month:'short',year:'numeric'}) : '');

  // Stats
  document.getElementById('sRepos').textContent = formatNum(profile.public_repos);
  document.getElementById('sFollowers').textContent = formatNum(profile.followers);
  document.getElementById('sFollowing').textContent = formatNum(profile.following);

  const sortedByStars = [...repos].sort((a,b) => (b.stargazers_count||0) - (a.stargazers_count||0));
  const totalStars = sortedByStars.reduce((sum,r) => sum + (r.stargazers_count||0), 0);
  document.getElementById('sStars').textContent = formatNum(totalStars);

  // Top repos (top 8 by stars)
  const topRepos = sortedByStars.slice(0,8);
  const repoList = document.getElementById('repoList');
  repoList.innerHTML = '';
  const repoEmpty = document.getElementById('repoEmpty');
  if(!topRepos.length){ show(repoEmpty); }
  else { hide(repoEmpty); }

  topRepos.forEach(r => {
    const item = document.createElement('article');
    item.className = 'repo-item';
    const langColor = r.language ? getLangColor(r.language) : '#64748b';
    const langText = r.language ? `<span class="lang"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${langColor};margin-right:4px"></span>${escapeHtml(r.language)}</span>` : '<span>—</span>';
    item.innerHTML = `
      <div style="min-width:0">
        <a href="${escapeHtml(r.html_url)}" target="_blank" rel="noopener">${escapeHtml(r.name)}</a>
        <p class="desc" title="${escapeHtml(r.description||'')}">${escapeHtml(r.description || 'No description')}</p>
      </div>
      <div class="repo-meta">
        ${langText}
        <span class="stars">★ ${formatNum(r.stargazers_count)}</span>
        <span class="forks">⑂ ${formatNum(r.forks_count)}</span>
        <span style="color:#64748b">${timeAgo(r.updated_at)}</span>
      </div>
    `;
    repoList.appendChild(item);
  });

  // Language breakdown (Level Up chart)
  renderChart(repos);
}

function renderChart(repos){
  const counts = {};
  repos.forEach(r => {
    if(r.language) counts[r.language] = (counts[r.language]||0) + 1;
  });
  const entries = Object.entries(counts).sort((a,b) => b[1]-a[1]).slice(0,8);
  const labels = entries.map(e => e[0]);
  const data = entries.map(e => e[1]);
  const colors = labels.map(l => getLangColor(l));

  const legend = document.getElementById('langLegend');
  legend.innerHTML = '';
  entries.forEach(([lang,count], i) => {
    const li = document.createElement('li');
    const pct = repos.length ? Math.round((count/repos.length)*100) : 0;
    li.innerHTML = `<span class="lang-swatch" style="background:${colors[i]}"></span><span>${escapeHtml(lang)}</span><span style="color:#64748b">· ${count} (${pct}%)</span>`;
    legend.appendChild(li);
  });

  const canvas = document.getElementById('langChart');
  const chartEmpty = document.getElementById('chartEmpty');

  if(!entries.length){
    if(langChart){ langChart.destroy(); langChart = null; }
    canvas.style.display = 'none';
    show(chartEmpty);
    return;
  }
  canvas.style.display = '';
  hide(chartEmpty);

  if(langChart) langChart.destroy();
  const ctx = canvas.getContext('2d');
  langChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
        borderColor: '#0f172a',
        borderWidth: 2,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          titleColor: '#fff',
          bodyColor: '#cbd5e1',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          callbacks: {
            label: (ctx) => {
              const total = ctx.dataset.data.reduce((a,b)=>a+b,0);
              const pct = total ? Math.round((ctx.parsed/total)*100) : 0;
              return ` ${ctx.label}: ${ctx.parsed} repos (${pct}%)`;
            }
          }
        }
      },
      animation: { animateRotate: true, duration: 900, easing: 'easeOutQuart' }
    }
  });
}

// ---------- Events ----------
form.addEventListener('submit', (e) => {
  e.preventDefault();
  fetchUser(input.value);
});

// Clear profile - reset to search home view
function resetToHome(){
  // Abort any in-flight request
  if(currentAbort){ currentAbort.abort(); currentAbort = null; }
  // Destroy chart
  if(langChart){ langChart.destroy(); langChart = null; }
  // Clear repo list and legend
  document.getElementById('repoList').innerHTML = '';
  document.getElementById('repoEmpty').classList.add('hidden');
  document.getElementById('langLegend').innerHTML = '';
  const canvas = document.getElementById('langChart');
  canvas.style.display = 'none';
  document.getElementById('chartEmpty').classList.add('hidden');
  // Reset stats
  ['sRepos','sFollowers','sFollowing','sStars'].forEach(id => {
    document.getElementById(id).textContent = '0';
  });
  // Clear input
  input.value = '';
  // Show empty state, hide results/error/loading
  show(emptyState);
  hide(results);
  hide(errorBox);
  hide(loadingState);
  // Focus input
  input.focus();
}

clearProfileBtn.addEventListener('click', resetToHome);

// UX: pressing "/" focuses search
document.addEventListener('keydown', (e) => {
  if(e.key === '/' && document.activeElement !== input){
    e.preventDefault();
    input.focus();
  }
  if(e.key === 'Escape' && document.activeElement === input){
    input.blur();
  }
});

// Auto-load a default user if coming from a shared link ?u=...
const params = new URLSearchParams(location.search);
const initialUser = params.get('u');
if(initialUser){
  input.value = initialUser;
  fetchUser(initialUser);
}