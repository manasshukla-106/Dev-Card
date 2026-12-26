<div align="center">

# ◈ DevCard

### Live GitHub Developer Dashboard

**Type any GitHub username. Instantly see their bio, top repositories, followers, and language breakdown — straight from the live GitHub API.**

<br>

![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![HTML](https://img.shields.io/badge/HTML-5-E34C26?style=for-the-badge&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-3-563D7C?style=for-the-badge&logo=css3&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24+-3C873A?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Chart.js](https://img.shields.io/badge/Chart.js-4-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)
![GitHub API](https://img.shields.io/badge/GitHub%20API-REST-238636?style=for-the-badge&logo=github&logoColor=white)

</div>

---

## 📌 Overview

**DevCard** is a lightweight, single-page web app that turns any GitHub username into a clean, live developer dashboard. It pulls real data from the **public GitHub REST API** — no API key required — and renders it as a polished profile card, stat grid, top-repositories list, and an interactive language-breakdown chart.

Built entirely with **vanilla JavaScript, Chart.js, and a tiny Node.js static server**, DevCard is a deliberately minimal project: zero build step, zero dependencies to install, two requests per search, and instant results.

---

## ✨ Features

| Feature | Description |
|---|---|
| **🔍 Live Profile Lookup** | Type any GitHub username and fetch their bio, avatar, company, location, blog, socials, and account join date in real time. |
| **📊 Stat Grid** | At-a-glance metrics: public repositories, followers, following, and total stars earned across all public repos. |
| **🏆 Top Repositories** | The developer's 8 most-starred public repositories, each with description, primary language, stars, forks, and relative last-updated time. |
| **🧩 Language Breakdown** | Animated doughnut chart (Chart.js) showing language distribution across the developer's repos, with a colored legend and percentages. |
| **🕘 Recent Search History** | Last 6 lookups are persisted in `localStorage` and rendered as one-click chips, with a "Clear" option. |
| **🔗 Shareable Profiles** | Append `?u=<username>` to the URL to deep-link directly to any developer's dashboard. |
| **⌨️ Keyboard Shortcuts** | Press `/` to focus the search box, `Enter` to fetch, `Esc` to unfocus. |
| **⚡ Smart Request Handling** | `Promise.all` fetches profile + repos in parallel; an `AbortController` cancels superseded requests when you search again mid-load. |
| **🦴 Skeleton Loading States** | Shimmering placeholders + a live spinner keep the UI responsive while data loads. |
| **🛟 Friendly Error Handling** | Distinct, human-readable messages for *user not found*, *rate limit reached*, *forbidden*, and *network problems*. |

---

## 🛠️ Tech Stack

```
Frontend      HTML5 · CSS3 · Vanilla JavaScript (ES6+)
Visualization Chart.js 4 (CDN) · Inter / JetBrains Mono (Google Fonts)
Server        Node.js 24 (built-in http module — zero npm dependencies)
Data Source   GitHub REST API v3 (public, no authentication required)
Dev Tools     VS Code · Git · GitHub Pages
```

---

## 📂 Project Structure

```
devcard/
├── index.html      # Single-page UI: hero search, profile card, stats, repos, chart
├── script.js       # All app logic: GitHub API client, rendering, chart, history
├── style.css       # Dark-theme styling, layout, animations, responsive rules
├── server.js       # Minimal Node.js static file server (port 5555)
└── README.md
```

That's it — **four files, no build step, no dependencies**.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (any recent version — only the built-in `http` module is used, nothing to `npm install`)

### 1. Clone the Repository

```bash
git clone https://github.com/<your-username>/devcard.git
cd devcard
```

### 2. Run the Server

```bash
node server.js
```

> The app starts on **`http://127.0.0.1:5555`**. To use a different port:
> ```bash
> # Windows (PowerShell)
> $env:PORT=8080; node server.js
> # macOS / Linux
> PORT=8080 node server.js
> ```

### 3. Open It in Your Browser

Navigate to `http://127.0.0.1:5555`, type a username (try `torvalds`, `gaearon`, or `sindresorhus`), and press **Fetch Profile**. 🎉

> **Heads up:** the GitHub API allows **60 requests/hour per IP without an API key**. Each search makes 2 requests, so that's ~30 searches/hour — plenty for demoing.

---

## 📄 How It Works

### Architecture

```
Browser (HTML/CSS/JS + Chart.js)
          │
          ▼
   GitHub REST API  ──►  /users/{login}          (profile)
                       ──►  /users/{login}/repos  (repositories)
          │
          ▼
   script.js  ──►  DOM rendering · Chart.js doughnut · localStorage history
```

### Key Components

**`script.js`** — The entire app brain:
- `gh()` — a small fetch wrapper around the GitHub API that maps `404` → *user not found*, `403 + x-ratelimit-remaining: 0` → *rate limit*, and anything else → *network problem*.
- `fetchUser()` — fires both API calls in parallel via `Promise.all`, aborts any in-flight request with an `AbortController`, and saves the result to recent-search history.
- `render()` — populates the profile card, stat grid, and top-repos list (top 8 by stars).
- `renderChart()` — counts primary languages across all fetched repos and animates them into a Chart.js doughnut with per-language brand colors.

**`server.js`** — A 25-line Node.js `http` server that serves the static files from its own directory, with a path-traversal guard and correct MIME types. Its only job is to make local development a single command.

**`index.html`** — One static document containing every UI state up front: hero/search, error box, skeleton loader, empty terminal state, and the results section. Toggling `hidden` classes keeps rendering instant.

---

## 🖼️ Screenshots

<img width="1047" height="377" alt="Screenshot 2026-12-26 142430" src="https://github.com/user-attachments/assets/d0ad21b2-e18d-48dd-ad37-17ed183bb4df" />
<img width="1042" height="418" alt="Screenshot 2026-12-26 142440" src="https://github.com/user-attachments/assets/d3a3e5dd-ca44-4a36-844d-ebb233a34101" />
<img width="1046" height="421" alt="Screenshot 2026-12-26 142450" src="https://github.com/user-attachments/assets/1b023aaf-652a-42eb-b282-f8aa0cd5744d" />

---

## 🔗 Shareable Links

DevCard supports deep-linking: open the app with a `?u=` parameter and it auto-fetches that user.

```
https://<your-host>/devcard/?u=torvalds
```

Great for sharing a specific developer's dashboard in a message or post.

---

## 💡 What Broke & How I Fixed It

- **Rate limits mid-demo:** the unauthenticated GitHub API throttles hard. Instead of failing silently, I read the `x-ratelimit-remaining` header and show a clear, dismissible "wait a few minutes" message.
- **Race conditions from fast typing:** typing a new username while the previous request was still pending could let a slow response overwrite a newer one. An `AbortController` now cancels any superseded request.
- **Dirty HTML injection:** profile bios, repo descriptions, and company names are user data. Everything is escaped through a single `escapeHtml()` helper before touching the DOM.
- **Mobile layout:** the two-column results grid and side-by-side search form stacked awkwardly on small screens — fixed with responsive breakpoints at `768px` and `480px`.

---

## 🚀 Level-Up Extras

Things I added beyond the core requirements:

- **`localStorage` recent-search chips** with a one-click clear
- **`?u=` deep links** for shareable dashboards
- **Keyboard shortcuts** (`/` to search, `Esc` to unfocus)
- **Skeleton shimmer loaders** instead of a bare spinner
- **Per-language brand colors** (JS yellow, TS blue, Rust orange…) with a deterministic hash fallback for obscure languages
- **A playful "terminal" empty state** to keep the idle screen from feeling unfinished

---

## 📁 License

MIT © 2026 — Free to use, modify, and learn from.

---

<div align="center">

**Built with ❤️ using JavaScript · Chart.js · Node.js · the GitHub API**

*For questions or suggestions, open an issue on GitHub.*

</div>
