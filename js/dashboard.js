// Dashboard logic

async function initDashboard() {
  const auth = await requireAuth();
  if (!auth) return;

  const { user, profile } = auth;
  renderNav(profile, 'dashboard');

  document.getElementById('welcome-name').textContent = profile.full_name || user.email;

  loadDashboardStats(user.id);
  loadUpcomingEvents();
  loadNotifications(user.id, 'notifications-list');

  document.getElementById('mark-all-read')?.addEventListener('click', () => {
    markAllNotificationsRead(user.id);
    loadNotifications(user.id, 'notifications-list');
  });
}

async function loadDashboardStats(userId) {
  const [postsRes, eventsRes] = await Promise.all([
    supabaseClient.from('posts').select('*', { count: 'exact', head: true }),
    supabaseClient.from('events').select('*', { count: 'exact', head: true }).eq('status', 'approved').gte('event_date', new Date().toISOString().split('T')[0])
  ]);

  const postsEl = document.getElementById('total-posts');
  const eventsEl = document.getElementById('total-events');

  if (postsEl) {
    postsEl.dataset.count = postsRes.count || 0;
    postsEl.textContent = postsRes.count || 0;
  }
  if (eventsEl) {
    eventsEl.dataset.count = eventsRes.count || 0;
    eventsEl.textContent = eventsRes.count || 0;
  }

  setTimeout(() => {
    if (typeof initCounterAnimation === 'function') initCounterAnimation('[data-count]');
  }, 200);
}

async function loadUpcomingEvents() {
  const container = document.getElementById('upcoming-events');
  if (!container) return;

  const today = new Date().toISOString().split('T')[0];
  const { data } = await supabaseClient
    .from('events')
    .select('*')
    .eq('status', 'approved')
    .gte('event_date', today)
    .order('event_date', { ascending: true })
    .limit(5);

  if (!data?.length) {
    container.innerHTML = '<p class="empty-state">No upcoming events.</p>';
    return;
  }

  container.innerHTML = data.map(e => {
    const d = new Date(e.event_date);
    return `
      <div class="event-list-item">
        <div class="event-date-badge">
          <span class="day">${d.getDate()}</span>
          <span class="month">${d.toLocaleDateString('en', { month: 'short' })}</span>
        </div>
        <div>
          <strong>${escapeHtml(e.title)}</strong>
          <p style="font-size:0.85rem;color:var(--sage)">${escapeHtml(e.location)} · ${formatTime(e.event_time)}</p>
        </div>
      </div>
    `;
  }).join('');
}

document.addEventListener('DOMContentLoaded', initDashboard);
