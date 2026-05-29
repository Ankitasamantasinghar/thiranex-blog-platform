let currentUser = null;

async function checkAuth() {
  const res = await fetch('/api/me');
  const data = await res.json();
  currentUser = data.userId;
  document.getElementById('logout-btn').style.display = currentUser? 'inline' : 'none';
  document.getElementById('create-post').style.display = currentUser? 'block' : 'none';
  loadPosts();
}

async function register() {
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  const res = await fetch('/api/register', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({username, password})
  });
  if(res.ok) {alert('Registered!'); checkAuth();}
  else alert('User already exists');
}

async function login() {
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  const res = await fetch('/api/login', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({username, password})
  });
  if(res.ok) {alert('Logged in!'); checkAuth();}
  else alert('Invalid credentials');
}

async function logout() {
  await fetch('/api/logout', {method: 'POST'});
  currentUser = null;
  checkAuth();
}

async function createPost() {
  const title = document.getElementById('post-title').value;
  const content = document.getElementById('post-content').value;
  await fetch('/api/posts', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({title, content})
  });
  document.getElementById('post-title').value = '';
  document.getElementById('post-content').value = '';
  loadPosts();
}

async function loadPosts() {
  const res = await fetch('/api/posts');
  const posts = await res.json();
  document.getElementById('posts').innerHTML = posts.map(p => `
    <div class="post">
      <h3>${p.title}</h3>
      <p>${p.content}</p>
      <small>By ${p.username}</small>
      ${currentUser == p.userId? `<button onclick="deletePost(${p.id})">Delete</button>` : ''}
      <div id="comments-${p.id}"></div>
      ${currentUser? `<input id="comment-${p.id}" placeholder="Add comment"><button onclick="addComment(${p.id})">Comment</button>` : ''}
    </div>
  `).join('');
  posts.forEach(p => loadComments(p.id));
}

async function loadComments(postId) {
  const res = await fetch(`/api/posts/${postId}/comments`);
  const comments = await res.json();
  document.getElementById(`comments-${postId}`).innerHTML = comments.map(c =>
    `<div class="comment">${c.username}: ${c.content}</div>`
  ).join('');
}

async function addComment(postId) {
  const content = document.getElementById(`comment-${postId}`).value;
  await fetch(`/api/posts/${postId}/comments`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({content})
  });
  document.getElementById(`comment-${postId}`).value = '';
  loadComments(postId);
}

async function deletePost(id) {
  await fetch(`/api/posts/${id}`, {method: 'DELETE'});
  loadPosts();
}

checkAuth();