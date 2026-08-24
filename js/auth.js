// // Authentication helpers

async function getSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  return session;
}

async function getCurrentUser() {
  const session = await getSession();
  return session?.user ?? null;
}

async function getProfile(userId) {
  const { data, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) return null;
  return data;
}

async function requireAuth(redirectTo = 'login.html') {
  const user = await getCurrentUser();

  if (!user) {
    window.location.href = redirectTo;
    return null;
  }

  const profile = await getProfile(user.id);

  if (profile?.is_blocked) {
    await supabaseClient.auth.signOut();
    showToast('Your account has been blocked.', 'error');
    window.location.href = 'login.html';
    return null;
  }

  return { user, profile };
}

async function requireAdmin() {
  const auth = await requireAuth();

  if (!auth) return null;

  if (auth.profile.role !== 'admin') {
    showToast('Admin access required.', 'error');
    window.location.href = 'dashboard.html';
    return null;
  }

  return auth;
}

async function redirectIfAuthenticated() {
  const user = await getCurrentUser();

  if (user) {
    window.location.href = 'dashboard.html';
  }
}

async function signUp(email, password, fullName) {
  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName
      }
    }
  });

  if (error) throw error;

  return data;
}

async function signIn(email, password) {
  const { data, error } =
    await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

  if (error) throw error;

  return data;
}

async function signOut() {
  await supabaseClient.auth.signOut();
  window.location.href = 'index.html';
}

async function resetPassword(email) {
  const { error } =
    await supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/login.html'
    });

  if (error) throw error;
}

function renderNav(profile, activePage = '') {
  const nav = document.getElementById('main-nav');

  if (!nav) return;

  const isAdmin = profile?.role === 'admin';

  const links = [
    {
      href: 'dashboard.html',
      label: 'Dashboard',
      id: 'dashboard'
    },
    {
      href: 'posts.html',
      label: 'Posts',
      id: 'posts'
    },
    {
      href: 'events.html',
      label: 'Events',
      id: 'events'
    },
    {
      href: 'study-partner.html',
      label: 'Study Partners',
      id: 'study-partner'
    },
    {
      href: 'polls.html',
      label: 'Polls',
      id: 'polls'
    },
    {
      href: 'profile.html',
      label: 'Profile',
      id: 'profile'
    }
  ];

  if (isAdmin) {
    links.push({
      href: 'admin-dashboard.html',
      label: 'Admin',
      id: 'admin'
    });
  }

  nav.innerHTML = `
    <div class="nav-brand">
      <a href="dashboard.html">CampusConnect</a>
    </div>

    <button class="nav-toggle" id="nav-toggle" aria-label="Toggle menu">
      <span></span>
      <span></span>
      <span></span>
    </button>

    <div class="nav-links" id="nav-links">
      ${links.map(l => `
        <a href="${l.href}"
           class="nav-link ${activePage === l.id ? 'active' : ''}">
          ${l.label}
        </a>
      `).join('')}

      <button class="btn btn-outline btn-sm" id="logout-btn">
        Logout
      </button>
    </div>

    <button class="theme-toggle" id="theme-toggle" aria-label="Toggle theme">🌙</button>

    <div class="nav-notifications">
      <button
        class="notification-bell"
        id="notification-bell"
        aria-label="Notifications"
      >
        🔔
        <span
          class="notification-badge"
          id="notification-badge"
          style="display:none"
        >
          0
        </span>
      </button>
      <div class="notification-dropdown" id="notification-dropdown" style="display:none">
        <div class="notification-dropdown-header">
          <h3>Notifications</h3>
          <button class="btn btn-sm btn-outline" id="dropdown-mark-all-read">Mark All Read</button>
        </div>
        <div class="notification-dropdown-list" id="notification-dropdown-list"></div>
      </div>
    </div>
  `;

  document
    .getElementById('logout-btn')
    ?.addEventListener('click', signOut);

  document
    .getElementById('nav-toggle')
    ?.addEventListener('click', () => {
      document
        .getElementById('nav-links')
        .classList.toggle('open');
    });

  initThemeToggle();

  if (profile?.id) {
    loadNotificationCount(profile.id);

    const bell = document.getElementById('notification-bell');
    const dropdown = document.getElementById('notification-dropdown');

    bell?.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = dropdown.style.display !== 'none';
      dropdown.style.display = isOpen ? 'none' : 'block';
      if (!isOpen && typeof loadNotifications === 'function') {
        loadNotifications(profile.id, 'notification-dropdown-list');
      }
    });

    document.addEventListener('click', (e) => {
      if (dropdown && !dropdown.contains(e.target) && e.target !== bell) {
        dropdown.style.display = 'none';
      }
    });

    document
      .getElementById('dropdown-mark-all-read')
      ?.addEventListener('click', async () => {
        if (typeof markAllNotificationsRead === 'function') {
          await markAllNotificationsRead(profile.id);
          loadNotifications(profile.id, 'notification-dropdown-list');
        }
      });
  }
}

async function loadNotificationCount(userId) {
  const { count } = await supabaseClient
    .from('notifications')
    .select('*', {
      count: 'exact',
      head: true
    })
    .eq('user_id', userId)
    .eq('is_read', false);

  const badge = document.getElementById('notification-badge');
  if (!badge) return;

  if (count > 0) {
    badge.textContent = count > 99 ? '99+' : count;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
}