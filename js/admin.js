// Admin Dashboard

async function initAdmin() {
  const auth = await requireAdmin();
  if (!auth) return;

  renderNav(auth.profile, 'admin');

  loadAdminStats();
  loadUsers();
  loadAdminPosts();
  loadAdminEvents();
  loadAnnouncements();

  document.getElementById('announcement-form')?.addEventListener('submit', handleAnnouncement);
}

async function loadAdminStats() {
  const [users, posts, events] = await Promise.all([
    supabaseClient.from('profiles').select('*', { count: 'exact', head: true }),
    supabaseClient.from('posts').select('*', { count: 'exact', head: true }),
    supabaseClient.from('events').select('*', { count: 'exact', head: true })
  ]);

  const setStat = (id, val) => {
    const el = document.getElementById(id);
    if (el) { el.dataset.count = val; el.textContent = val; }
  };

  setStat('admin-total-users', users.count || 0);
  setStat('admin-total-posts', posts.count || 0);
  setStat('admin-total-events', events.count || 0);

  setTimeout(() => initCounterAnimation('[data-count]'), 200);
}

async function loadUsers() {
  const tbody = document.getElementById('users-table-body');
  if (!tbody) return;

  const { data } = await supabaseClient.from('profiles').select('*').order('created_at', { ascending: false });

  tbody.innerHTML = (data || []).map(u => `
    <tr>
      <td><div style="display:flex;align-items:center;gap:0.5rem">${renderAvatar(u, 'sm')} ${escapeHtml(u.full_name || 'N/A')}</div></td>
      <td><span class="status-badge status-${u.role === 'admin' ? 'approved' : 'pending'}">${u.role}</span></td>
      <td>${u.is_blocked ? '🚫 Blocked' : '✅ Active'}</td>
      <td class="admin-actions">
        ${u.role !== 'admin' ? `
          <button class="btn btn-sm ${u.is_blocked ? 'btn-sage' : 'btn-danger'} toggle-block-btn"
                  data-id="${u.id}" data-blocked="${u.is_blocked}">
            ${u.is_blocked ? 'Unblock' : 'Block'}
          </button>
        ` : ''}
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.toggle-block-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleBlockUser(btn.dataset.id, btn.dataset.blocked === 'true'));
  });
}

async function toggleBlockUser(userId, isBlocked) {
  await supabaseClient.from('profiles').update({ is_blocked: !isBlocked }).eq('id', userId);
  showToast(isBlocked ? 'User unblocked.' : 'User blocked.', 'success');
  loadUsers();
}

async function loadAdminPosts() {
  const tbody = document.getElementById('posts-table-body');
  if (!tbody) return;

  const { data } = await supabaseClient
    .from('posts')
    .select('*, profiles(full_name)')
    .order('created_at', { ascending: false })
    .limit(20);

  tbody.innerHTML = (data || []).map(p => `
    <tr>
      <td>${escapeHtml(p.title)}</td>
      <td>${escapeHtml(p.profiles?.full_name || 'Unknown')}</td>
      <td>${timeAgo(p.created_at)}</td>
      <td class="admin-actions">
        <button class="btn btn-sm btn-danger admin-delete-post" data-id="${p.id}">Delete</button>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.admin-delete-post').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this post?')) return;
      await supabaseClient.from('posts').delete().eq('id', btn.dataset.id);
      showToast('Post deleted.', 'success');
      loadAdminPosts();
    });
  });
}

async function loadAdminEvents() {
  const tbody = document.getElementById('events-table-body');
  if (!tbody) return;

  const { data } = await supabaseClient
    .from('events')
    .select('*, profiles(full_name)')
    .order('created_at', { ascending: false })
    .limit(20);

  tbody.innerHTML = (data || []).map(e => `
    <tr>
      <td>${escapeHtml(e.title)}</td>
      <td>${escapeHtml(e.profiles?.full_name || 'Unknown')}</td>
      <td>${formatDate(e.event_date)}</td>
      <td><span class="status-badge status-${e.status}">${e.status}</span></td>
      <td class="admin-actions">
        ${e.status === 'pending' ? `
          <button class="btn btn-sm btn-sage approve-event" data-id="${e.id}">Approve</button>
          <button class="btn btn-sm btn-danger reject-event" data-id="${e.id}">Reject</button>
        ` : ''}
        <button class="btn btn-sm btn-danger admin-delete-event" data-id="${e.id}">Delete</button>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.approve-event').forEach(btn => {
    btn.addEventListener('click', () => updateEventStatus(btn.dataset.id, 'approved'));
  });
  tbody.querySelectorAll('.reject-event').forEach(btn => {
    btn.addEventListener('click', () => updateEventStatus(btn.dataset.id, 'rejected'));
  });
  tbody.querySelectorAll('.admin-delete-event').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this event?')) return;
      await supabaseClient.from('events').delete().eq('id', btn.dataset.id);
      showToast('Event deleted.', 'success');
      loadAdminEvents();
    });
  });
}

async function updateEventStatus(eventId, status) {
  const { data: event } = await supabaseClient.from('events').select('user_id, title').eq('id', eventId).single();

  await supabaseClient.from('events').update({ status }).eq('id', eventId);

  if (event) {
    await supabaseClient.from('notifications').insert({
      user_id: event.user_id,
      type: status === 'approved' ? 'event_approved' : 'event_rejected',
      message: `Your event "${event.title}" has been ${status}.`,
      related_id: eventId
    });
  }

  showToast(`Event ${status}.`, 'success');
  loadAdminEvents();
}

async function handleAnnouncement(e) {
  e.preventDefault();
  const message = e.target.message.value.trim();
  if (!message) return;

  const { data: users } = await supabaseClient.from('profiles').select('id').eq('is_blocked', false);
  if (!users?.length) return;

  await createAnnouncement(message, users.map(u => u.id));
  showToast('Announcement sent!', 'success');
  e.target.reset();
}

function loadAnnouncements() {
  // Announcements are sent via notifications module
}

document.addEventListener('DOMContentLoaded', initAdmin);
