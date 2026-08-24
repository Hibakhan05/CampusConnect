// Posts module

let currentUserId = null;
let userLikes = new Set();

async function initPosts() {
  const auth = await requireAuth();
  if (!auth) return;

  currentUserId = auth.user.id;
  renderNav(auth.profile, 'posts');

  document.getElementById('create-post-btn')?.addEventListener('click', () => openModal('post-modal'));
  document.getElementById('post-form')?.addEventListener('submit', handleCreatePost);
  document.getElementById('search-posts')?.addEventListener('input', debounce(handleSearch, 300));

  document.querySelectorAll('.modal-close, .modal-overlay').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-close') || e.target.classList.contains('modal-overlay')) {
        closeModal(e.target.closest('.modal').id);
      }
    });
  });

  await loadUserLikes();
  await loadPosts();
  subscribeToComments();
}

async function loadUserLikes() {
  const { data } = await supabaseClient.from('likes').select('post_id').eq('user_id', currentUserId);
  userLikes = new Set((data || []).map(l => l.post_id));
}

async function loadPosts(search = '') {
  const container = document.getElementById('posts-container');
  showSkeleton(container, 3);

  let query = supabaseClient
    .from('posts')
    .select(`
      *,
      profiles (full_name, avatar_url),
      likes (id),
      comments (id, content, created_at, user_id, profiles (full_name, avatar_url))
    `)
    .order('created_at', { ascending: false });

  if (search) {
    query = query.or(`title.ilike.%${search}%,content.ilike.%${search}%`);
  }

  const { data, error } = await query;

  if (error) {
    container.innerHTML = '<p class="empty-state">Failed to load posts.</p>';
    return;
  }

  if (!data.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">📝</div><p>No posts yet. Be the first to share!</p></div>';
    return;
  }

  container.innerHTML = data.map(post => renderPostCard(post)).join('');
  attachPostListeners();
  setTimeout(() => initCardStagger('#posts-container'), 100);
}

function renderPostCard(post) {
  const isOwner = post.user_id === currentUserId;
  const likeCount = post.likes?.length || 0;
  const isLiked = userLikes.has(post.id);
  const comments = post.comments || [];

  return `
    <div class="post-card card" data-post-id="${post.id}">
      <div class="post-header">
        ${renderAvatar(post.profiles, 'md')}
        <div>
          <div class="comment-author">${escapeHtml(post.profiles?.full_name || 'Anonymous')}</div>
          <div class="comment-time">${timeAgo(post.created_at)}</div>
        </div>
        ${isOwner ? `
          <div style="margin-left:auto;display:flex;gap:0.5rem">
            <button class="btn-icon edit-post-btn" data-id="${post.id}" title="Edit">✏️</button>
            <button class="btn-icon delete-post-btn" data-id="${post.id}" title="Delete">🗑️</button>
          </div>
        ` : ''}
      </div>
      <div class="post-body">
        <h3>${escapeHtml(post.title)}</h3>
        <p>${escapeHtml(post.content)}</p>
        ${post.image_url ? `<img src="${escapeHtml(post.image_url)}" alt="Post image" class="post-image" style="margin-top:1rem;border-radius:var(--radius-sm)">` : ''}
      </div>
      <div class="post-actions">
        <button class="like-btn ${isLiked ? 'liked' : ''}" data-id="${post.id}">
          <span class="like-icon">${isLiked ? '❤️' : '🤍'}</span>
          <span class="like-count">${likeCount}</span>
        </button>
        <span>💬 ${comments.length} comments</span>
      </div>
      <div class="comments-section">
        ${comments.map(c => `
          <div class="comment" data-comment-id="${c.id}">
            ${renderAvatar(c.profiles, 'sm')}
            <div class="comment-content">
              <div class="comment-author">${escapeHtml(c.profiles?.full_name || 'Anonymous')}</div>
              <div class="comment-text">${escapeHtml(c.content)}</div>
              <div class="comment-time">${timeAgo(c.created_at)}</div>
            </div>
            ${c.user_id === currentUserId ? `<button class="btn-icon delete-comment-btn" data-id="${c.id}">🗑️</button>` : ''}
          </div>
        `).join('')}
        <form class="comment-form" data-post-id="${post.id}">
          <input type="text" class="form-control" placeholder="Write a comment..." required>
          <button type="submit" class="btn btn-primary btn-sm">Post</button>
        </form>
      </div>
    </div>
  `;
}

function attachPostListeners() {
  document.querySelectorAll('.like-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleLike(btn.dataset.id, btn));
  });

  document.querySelectorAll('.delete-post-btn').forEach(btn => {
    btn.addEventListener('click', () => deletePost(btn.dataset.id));
  });

  document.querySelectorAll('.edit-post-btn').forEach(btn => {
    btn.addEventListener('click', () => openEditPost(btn.dataset.id));
  });

  document.querySelectorAll('.delete-comment-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteComment(btn.dataset.id));
  });

  document.querySelectorAll('.comment-form').forEach(form => {
    form.addEventListener('submit', (e) => handleComment(e, form.dataset.postId));
  });
}

async function toggleLike(postId, btn) {
  if (userLikes.has(postId)) {
    await supabaseClient.from('likes').delete().eq('post_id', postId).eq('user_id', currentUserId);
    userLikes.delete(postId);
    btn.classList.remove('liked');
    btn.querySelector('.like-icon').textContent = '🤍';
  } else {
    await supabaseClient.from('likes').insert({ post_id: postId, user_id: currentUserId });
    userLikes.add(postId);
    btn.classList.add('liked');
    btn.querySelector('.like-icon').textContent = '❤️';
  }

  const { count } = await supabaseClient.from('likes').select('*', { count: 'exact', head: true }).eq('post_id', postId);
  btn.querySelector('.like-count').textContent = count || 0;
}

async function handleComment(e, postId) {
  e.preventDefault();
  const input = e.target.querySelector('input');
  const content = input.value.trim();
  if (!content) return;

  const { error } = await supabaseClient.from('comments').insert({
    post_id: postId,
    user_id: currentUserId,
    content
  });

  if (error) {
    showToast('Failed to post comment.', 'error');
    return;
  }

  input.value = '';
  loadPosts(document.getElementById('search-posts')?.value || '');
}

async function deleteComment(commentId) {
  if (!confirm('Delete this comment?')) return;
  await supabaseClient.from('comments').delete().eq('id', commentId);
  showToast('Comment deleted.', 'success');
  loadPosts(document.getElementById('search-posts')?.value || '');
}

async function handleCreatePost(e) {
  e.preventDefault();
  const form = e.target;
  const title = form.title.value.trim();
  const content = form.content.value.trim();
  const imageFile = form.image.files[0];
  const editId = form.dataset.editId;

  try {
    let imageUrl = null;
    if (imageFile) {
      imageUrl = await uploadImage(imageFile, CONFIG.buckets.posts, currentUserId);
    }

    if (editId) {
      const updates = { title, content, updated_at: new Date().toISOString() };
      if (imageUrl) updates.image_url = imageUrl;
      const { error } = await supabaseClient.from('posts').update(updates).eq('id', editId);
      if (error) throw error;
      showToast('Post updated!', 'success');
    } else {
      const { error } = await supabaseClient.from('posts').insert({
        user_id: currentUserId,
        title,
        content,
        image_url: imageUrl
      });
      if (error) throw error;
      showToast('Post created!', 'success');
    }

    form.reset();
    delete form.dataset.editId;
    closeModal('post-modal');
    loadPosts();
  } catch (err) {
    showToast(err.message || 'Failed to save post.', 'error');
  }
}

async function deletePost(postId) {
  if (!confirm('Delete this post?')) return;
  await supabaseClient.from('posts').delete().eq('id', postId);
  showToast('Post deleted.', 'success');
  loadPosts(document.getElementById('search-posts')?.value || '');
}

async function openEditPost(postId) {
  const { data } = await supabaseClient.from('posts').select('*').eq('id', postId).single();
  if (!data) return;

  const form = document.getElementById('post-form');
  form.title.value = data.title;
  form.content.value = data.content;
  form.dataset.editId = postId;
  openModal('post-modal');
}

function handleSearch(e) {
  loadPosts(e.target.value.trim());
}

function subscribeToComments() {
  supabaseClient
    .channel('comments-realtime')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'comments' }, () => {
      loadPosts(document.getElementById('search-posts')?.value || '');
    })
    .subscribe();
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

document.addEventListener('DOMContentLoaded', initPosts);
