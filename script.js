'use strict';

const API_URL = 'https://jsonplaceholder.typicode.com/posts';

// ---- DOM ----
const $ = (sel) => document.querySelector(sel);
const statusEl = $('#status');
const countEl = $('#count');
const emptyEl = $('#empty');
const postsEl = $('#posts');
const reloadBtn = $('#reload');
const testErrorBtn = $('#test-error');
const filterInput = $('#filter');
const listTitle = $('#list-title');

const form = $('#post-form');
const titleInput = $('#title');
const bodyInput = $('#body');
const formError = $('#form-error');
const submitBtn = $('#submit');
const postStatus = $('#post-status');
const postResult = $('#post-result');
const postJson = $('#post-json');

// ---- Күй (state) ----
let posts = [];      // { key, id, title, body, local }
let keyCounter = 0;  // әр жазбаға бірегей кілт (POST әрдайым id=101 қайтарады)

function setStatus(el, text, kind = '') {
  el.textContent = text;
  el.className = 'status' + (kind ? ' ' + kind : '');
}

function describeError(error, action = 'алу') {
  if (error instanceof TypeError) {
    return 'Желі қатесі: серверге қосылу мүмкін болмады. Интернет байланысын тексеріңіз.';
  }
  const match = /^HTTP (\d+)/.exec(error.message);
  if (match) {
    const code = Number(match[1]);
    if (code === 404) return 'Қате (404): сұралған ресурс табылмады.';
    if (code >= 500) return `Сервер қатесі (${code}): кейінірек қайталап көріңіз.`;
    return `Сұраныс қатесі (${code}). Деректерді ${action} мүмкін болмады.`;
  }
  return `Деректерді ${action} мүмкін болмады.`;
}

// ---- Көрсету ----
function visiblePosts() {
  const q = filterInput.value.trim().toLowerCase();
  if (!q) return posts;
  return posts.filter((p) => p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q));
}

function buildItem(post) {
  const li = document.createElement('li');
  const head = document.createElement('div');
  head.className = 'head';

  const h3 = document.createElement('h3');
  h3.textContent = post.title;            // textContent: HTML ретінде орындалмайды
  if (post.local) {
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = 'жаңа';
    h3.append(badge);
  }

  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'danger';
  del.dataset.key = post.key;
  del.textContent = 'Жою';
  del.setAttribute('aria-label', `«${post.title}» жазбасын жою`);

  head.append(h3, del);

  const p = document.createElement('p');
  p.textContent = post.body;

  li.append(head, p);
  return li;
}

function render() {
  const shown = visiblePosts();
  postsEl.replaceChildren(...shown.map(buildItem));
  countEl.textContent = posts.length ? `Көрсетілді: ${shown.length} / ${posts.length}` : '';
  emptyEl.hidden = !(posts.length > 0 && shown.length === 0);
}

// ---- GET ----
async function loadPosts(url = API_URL) {
  setStatus(statusEl, 'Жүктелуде...', 'loading');
  reloadBtn.disabled = true;
  testErrorBtn.disabled = true;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    posts = data.slice(0, 10).map((item) => ({
      key: ++keyCounter, id: item.id, title: String(item.title), body: String(item.body), local: false,
    }));
    render();
    setStatus(statusEl, `${posts.length} жазба алынды`, 'ok');
  } catch (error) {
    posts = [];
    render();
    setStatus(statusEl, describeError(error), 'error');
  } finally {
    reloadBtn.disabled = false;
    testErrorBtn.disabled = false;
  }
}

// ---- POST ----
async function createPost(title, body) {
  setStatus(postStatus, 'Жіберілуде...', 'loading');
  submitBtn.disabled = true;
  postResult.hidden = true;

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body, userId: 1 }),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const created = await response.json();
    postJson.textContent = JSON.stringify(created, null, 2);
    postResult.hidden = false;

    // Жаңа жазба тізімнің басына қосылады (тек браузерде, серверде сақталмайды)
    posts.unshift({ key: ++keyCounter, id: created.id, title, body, local: true });
    filterInput.value = '';
    render();

    setStatus(postStatus, `Сервер жауап берді (HTTP ${response.status}). Жаңа id: ${created.id}`, 'ok');
    form.reset();
  } catch (error) {
    setStatus(postStatus, describeError(error, 'жіберу'), 'error');
  } finally {
    submitBtn.disabled = false;
  }
}

// ---- Оқиғалар ----
reloadBtn.addEventListener('click', () => loadPosts());
testErrorBtn.addEventListener('click', () => loadPosts(`${API_URL}/99999`));
filterInput.addEventListener('input', render);

postsEl.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-key]');
  if (!btn) return;
  const key = Number(btn.dataset.key);
  const removed = posts.find((p) => p.key === key);
  posts = posts.filter((p) => p.key !== key);
  render();
  setStatus(statusEl, removed ? `«${removed.title}» жазбасы жойылды` : 'Жазба жойылды', 'ok');
  listTitle.focus();   // фокус жойылған батырмамен бірге жоғалмауы үшін
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  const body = bodyInput.value.trim();

  if (!title || !body) {
    formError.textContent = 'Тақырып пен мәтінді толтырыңыз.';
    (title ? bodyInput : titleInput).focus();
    return;
  }
  formError.textContent = '';
  createPost(title, body);
});

loadPosts();
