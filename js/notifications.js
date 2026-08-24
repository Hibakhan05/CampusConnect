// Notifications module

async function loadNotifications(userId, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  showSkeleton(container, 3);

  const { data, error } = await supabaseClient
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) {
    container.innerHTML = '<p class="empty-state">Failed to load notifications.</p>';
    return;
  }

  if (!data.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">🔔</div><p>No notifications yet.</p></div>';
    return;
  }

  container.innerHTML = data.map(n => `
    <div class="notification-item ${n.is_read ? '' : 'unread'}" data-id="${n.id}">
      <div>
        <p>${escapeHtml(n.message)}</p>
        <span class="notif-time">${timeAgo(n.created_at)}</span>
      </div>
      ${!n.is_read ? '<button class="btn btn-sm btn-outline mark-read-btn">Mark read</button>' : ''}
    </div>
  `).join('');

  container.querySelectorAll('.mark-read-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const item = e.target.closest('.notification-item');
      const id = item.dataset.id;
      await markNotificationRead(id);
      item.classList.remove('unread');
      btn.remove();
      loadNotificationCount(userId);
    });
  });

  subscribeToNotifications(userId, containerId);
}

async function markNotificationRead(id) {
  await supabaseClient.from('notifications').update({ is_read: true }).eq('id', id);
}

async function markAllNotificationsRead(userId) {
  await supabaseClient.from('notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false);
  loadNotificationCount(userId);
}

function subscribeToNotifications(userId, containerId) {
  supabaseClient
    .channel('notifications')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'notifications',
      filter: `user_id=eq.${userId}`
    }, () => {
      loadNotifications(userId, containerId);
      loadNotificationCount(userId);
      showToast('New notification!', 'info');
    })
    .subscribe();
}

async function createAnnouncement(message, userIds) {
  const notifications = userIds.map(uid => ({
    user_id: uid,
    type: 'announcement',
    message,
    related_id: null
  }));

  const { error } = await supabaseClient.from('notifications').insert(notifications);
  if (error) throw error;
}
