// Ganti URL ini saat Web App Google Apps Script sudah di-deploy.
// Saat pindah ke backend profesional (Node/FastAPI/Supabase Edge), cukup ganti baris ini.
const API_BASE_URL = 'https://script.google.com/macros/s/AKfycbwoZN0-JF9zNLKnj_SJ-hbT4FvGbiER4cZrU-dqNegVhzqWA9C7cnNlRqeWtCIDZvXArQ/exec';

const state = {
  articles: [],
  source: 'local-fallback'
};

const gridEl = document.getElementById('articles-grid');
const statusEl = document.getElementById('source-status');
const searchEl = document.getElementById('search-input');
const categoryEl = document.getElementById('category-select');
const readerEl = document.getElementById('reader');

async function loadArticles() {
  if (API_BASE_URL) {
    try {
      const res = await fetch(`${API_BASE_URL}?action=articles`);
      const json = await res.json();
      if (json.ok && Array.isArray(json.data)) {
        state.articles = json.data;
        state.source = 'google-apps-script';
        render();
        return;
      }
    } catch (err) {
      console.warn('Fallback ke data lokal:', err);
    }
  }

  const res = await fetch('../data/articles.json');
  state.articles = await res.json();
  state.source = 'local-json-fallback';
  render();
}

function getFilteredArticles() {
  const q = searchEl.value.trim().toLowerCase();
  const cat = categoryEl.value;
  return state.articles.filter(item => {
    const matchCat = cat === 'Semua' || item.category === cat;
    const matchQuery = !q ||
      item.title.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });
}

function render() {
  statusEl.textContent = `Sumber data aktif: ${state.source} (${state.articles.length} artikel)`;
  const items = getFilteredArticles();

  gridEl.innerHTML = items.map(item => `
    <article class="card">
      <span class="badge">${escapeHtml(item.category)}</span>
      <h3>${escapeHtml(item.title)}</h3>
      <p class="meta">${escapeHtml(item.speaker)} Ã¢â‚¬Â¢ ${escapeHtml(item.date)}</p>
      <p>${escapeHtml(item.summary)}</p>
      <button type="button" data-id="${escapeHtml(item.id)}">Baca Artikel</button>
    </article>
  `).join('') || '<p>Tidak ada artikel yang cocok.</p>';

  gridEl.querySelectorAll('button[data-id]').forEach(btn => {
    btn.addEventListener('click', () => openReader(btn.dataset.id));
  });
}

function openReader(id) {
  const article = state.articles.find(a => a.id === id);
  if (!article) return;
  document.getElementById('reader-title').textContent = article.title;
  document.getElementById('reader-meta').textContent = `${article.category} Ã¢â‚¬Â¢ ${article.speaker} Ã¢â‚¬Â¢ ${article.date}`;
  document.getElementById('reader-content').textContent = article.content;
  readerEl.style.display = 'block';
  readerEl.scrollIntoView({ behavior: 'smooth' });
}

document.getElementById('close-reader').addEventListener('click', () => {
  readerEl.style.display = 'none';
});

searchEl.addEventListener('input', render);
categoryEl.addEventListener('change', render);

document.getElementById('ask-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const statusAsk = document.getElementById('ask-status');
  const payload = {
    action: 'ask',
    name: document.getElementById('ask-name').value.trim() || 'Anonim',
    category: document.getElementById('ask-category').value,
    question: document.getElementById('ask-question').value.trim()
  };

  if (!API_BASE_URL) {
    statusAsk.textContent = 'API_BASE_URL belum diisi; pertanyaan tersimpan di konsol lokal untuk uji coba.';
    console.log('Draft pertanyaan:', payload);
    return;
  }

  // mode: 'no-cors' sering dipakai untuk Apps Script Web App sederhana;
  // saat migrasi ke REST API profesional, ganti ke fetch JSON biasa + CORS header.
  await fetch(API_BASE_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });

  statusAsk.textContent = 'Pertanyaan terkirim ke endpoint.';
  e.target.reset();
});

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

loadArticles();

