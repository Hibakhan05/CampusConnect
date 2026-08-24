// Utility functions

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container') || createToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  if (typeof gsap !== 'undefined') {
    gsap.fromTo(toast, { x: 300, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, ease: 'power2.out' });
    setTimeout(() => {
      gsap.to(toast, {
        x: 300, opacity: 0, duration: 0.3,
        onComplete: () => toast.remove()
      });
    }, 3000);
  } else {
    setTimeout(() => toast.remove(), 3000);
  }
}

function createToastContainer() {
  const container = document.createElement('div');
  container.id = 'toast-container';
  document.body.appendChild(container);
  return container;
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime(timeStr) {
  const [h, m] = timeStr.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 || 12;
  return `${h12}:${m} ${ampm}`;
}

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
  if (typeof gsap !== 'undefined') {
    gsap.fromTo(modal.querySelector('.modal-content'),
      { scale: 0.7, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(1.7)' }
    );
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  if (typeof gsap !== 'undefined') {
    gsap.to(modal.querySelector('.modal-content'), {
      scale: 0.7, opacity: 0, duration: 0.25,
      onComplete: () => {
        modal.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  } else {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

function validateImageFile(file) {
  if (!file) return 'No file selected';
  if (!CONFIG.allowedImageTypes.includes(file.type)) return 'Invalid file type. Use JPEG, PNG, GIF, or WebP.';
  if (file.size > CONFIG.maxFileSize) return 'File too large. Max 5MB.';
  return null;
}

async function uploadImage(file, bucket, path) {
  const error = validateImageFile(file);
  if (error) throw new Error(error);

  const ext = file.name.split('.').pop();
  const fileName = `${path}/${Date.now()}.${ext}`;

  const { error: uploadError } = await supabaseClient.storage
    .from(bucket)
    .upload(fileName, file, { upsert: true });

  if (uploadError) throw uploadError;

  const { data } = supabaseClient.storage.from(bucket).getPublicUrl(fileName);
  return data.publicUrl;
}

function showSkeleton(container, count = 3) {
  container.innerHTML = Array(count).fill(
    '<div class="skeleton-card"><div class="skeleton-line"></div><div class="skeleton-line short"></div><div class="skeleton-line medium"></div></div>'
  ).join('');
}

function getInitials(name) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function renderAvatar(profile, size = 'md') {
  if (profile?.avatar_url) {
    return `<img src="${escapeHtml(profile.avatar_url)}" alt="${escapeHtml(profile.full_name)}" class="avatar avatar-${size}">`;
  }
  return `<div class="avatar avatar-${size} avatar-placeholder">${getInitials(profile?.full_name || '?')}</div>`;
}

// ============================================
// THEME (dark/light mode) - shared across every page
// ============================================

// Apply saved theme immediately so every page opens in the right mode,
// not just the pages that had their own toggle button.
(function applyStoredTheme() {
  const saved = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
})();

// Inject the animated moon + twinkling stars background once per page.
// Hidden via CSS in light mode, shown automatically in dark mode.
(function createNightSky() {
  if (document.getElementById('night-sky')) return;
  if (!document.body) return;

  const sky = document.createElement('div');
  sky.className = 'night-sky';
  sky.id = 'night-sky';

  const moon = document.createElement('div');
  moon.className = 'night-sky-moon';
  sky.appendChild(moon);

  const cloud = document.createElement('div');
  cloud.className = 'night-sky-cloud';
  sky.appendChild(cloud);

  const starCount = 70;
  for (let i = 0; i < starCount; i++) {
    const star = document.createElement('span');
    const isSparkle = Math.random() < 0.18;
    const isAccent = Math.random() < 0.2;
    star.className =
      'night-sky-star' +
      (isSparkle ? ' sparkle' : '') +
      (isAccent ? ' gold' : '');
    const size = isSparkle
      ? (Math.random() * 3 + 5).toFixed(1)
      : (Math.random() * 2 + 1).toFixed(1);
    star.style.top = `${(Math.random() * 100).toFixed(2)}%`;
    star.style.left = `${(Math.random() * 100).toFixed(2)}%`;
    star.style.width = `${size}px`;
    star.style.height = `${size}px`;
    star.style.animationDelay = `${(Math.random() * 4).toFixed(2)}s`;
    star.style.animationDuration = `${(Math.random() * 2.5 + 2).toFixed(2)}s`;
    sky.appendChild(star);
  }

  document.body.prepend(sky);
})();

function updateThemeToggleIcon(button) {
  if (!button) return;
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  button.textContent = isDark ? '☀️' : '🌙';
}

// Wires up a theme toggle button by id. Safe to call on any page;
// does nothing if the button isn't present.
function initThemeToggle(buttonId = 'theme-toggle') {
  const toggle = document.getElementById(buttonId);
  if (!toggle) return;

  updateThemeToggleIcon(toggle);

  toggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    updateThemeToggleIcon(toggle);
  });
}
