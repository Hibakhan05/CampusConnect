// Events module

let currentUserId = null;
let userRegistrations = new Set();

async function initEvents() {
  const auth = await requireAuth();
  if (!auth) return;

  currentUserId = auth.user.id;
  renderNav(auth.profile, 'events');

  document.getElementById('create-event-btn')?.addEventListener('click', () => openModal('event-modal'));
  document.getElementById('event-form')?.addEventListener('submit', handleCreateEvent);
  document.getElementById('search-events')?.addEventListener('input', debounce(filterEvents, 300));
  document.getElementById('filter-status')?.addEventListener('change', filterEvents);
  document.getElementById('filter-date')?.addEventListener('change', filterEvents);

  document.querySelectorAll('.modal-close').forEach(el => {
    el.addEventListener('click', () => closeModal(el.closest('.modal').id));
  });

  await loadUserRegistrations();
  await loadEvents();
}

async function loadUserRegistrations() {
  const { data } = await supabaseClient.from('event_registrations').select('event_id').eq('user_id', currentUserId);
  userRegistrations = new Set((data || []).map(r => r.event_id));
}

async function loadEvents(filters = {}) {
  const container = document.getElementById('events-container');
  showSkeleton(container, 3);

  let query = supabaseClient
    .from('events')
    .select(`
      *,
      profiles (full_name, avatar_url),
      event_registrations (id)
    `)
    .order('event_date', { ascending: true });

  if (filters.search) {
    query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%,location.ilike.%${filters.search}%`);
  }
  if (filters.date) {
    query = query.gte('event_date', filters.date);
  }

  const { data, error } = await query;

  if (error) {
    container.innerHTML = '<p class="empty-state">Failed to load events.</p>';
    return;
  }

  let events = data || [];
  if (filters.status) {
    events = events.filter(e => e.status === filters.status);
  } else {
    events = events.filter(e => e.status === 'approved' || e.user_id === currentUserId);
  }

  if (!events.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">📅</div><p>No events found.</p></div>';
    return;
  }

  container.innerHTML = events.map(e => renderEventCard(e)).join('');
  attachEventListeners();
  setTimeout(() => initCardStagger('#events-container'), 100);
}

function renderEventCard(event) {
  const isRegistered = userRegistrations.has(event.id);
  const participantCount = event.event_registrations?.length || 0;
  const isOwner = event.user_id === currentUserId;

  return `
    <div class="event-card card" data-event-id="${event.id}">
      ${event.image_url
        ? `<img src="${escapeHtml(event.image_url)}" alt="${escapeHtml(event.title)}" class="event-card-image">`
        : '<div class="event-card-image" style="display:flex;align-items:center;justify-content:center;font-size:3rem">📅</div>'
      }
      <div class="event-card-body">
        <div style="display:flex;justify-content:space-between;align-items:start">
          <h3>${escapeHtml(event.title)}</h3>
          <span class="status-badge status-${event.status}">${event.status}</span>
        </div>
        <p style="margin:0.5rem 0;font-size:0.9rem">${escapeHtml(event.description)}</p>
        <div class="event-meta">
          <span>📅 ${formatDate(event.event_date)}</span>
          <span>🕐 ${formatTime(event.event_time)}</span>
          <span>📍 ${escapeHtml(event.location)}</span>
          <span>👥 ${participantCount} registered</span>
        </div>
        <div style="display:flex;gap:0.5rem;margin-top:1rem;flex-wrap:wrap">
          ${event.status === 'approved' ? `
            <button class="btn ${isRegistered ? 'btn-outline' : 'btn-primary'} btn-sm register-btn" data-id="${event.id}">
              ${isRegistered ? 'Cancel Registration' : 'Join Event'}
            </button>
          ` : ''}
          ${isOwner ? `
            <button class="btn btn-danger btn-sm delete-event-btn" data-id="${event.id}">Delete</button>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}

function attachEventListeners() {
  document.querySelectorAll('.register-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleRegistration(btn.dataset.id, btn));
  });

  document.querySelectorAll('.delete-event-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteEvent(btn.dataset.id));
  });
}

async function toggleRegistration(eventId, btn) {
  if (userRegistrations.has(eventId)) {
    await supabaseClient.from('event_registrations').delete().eq('event_id', eventId).eq('user_id', currentUserId);
    userRegistrations.delete(eventId);
    showToast('Registration cancelled.', 'info');
  } else {
    await supabaseClient.from('event_registrations').insert({ event_id: eventId, user_id: currentUserId });
    userRegistrations.add(eventId);
    showToast('Registered for event!', 'success');
  }
  filterEvents();
}

async function handleCreateEvent(e) {
  e.preventDefault();
  const form = e.target;

  try {
    let imageUrl = null;
    if (form.image.files[0]) {
      imageUrl = await uploadImage(form.image.files[0], CONFIG.buckets.events, currentUserId);
    }

    await supabaseClient.from('events').insert({
      user_id: currentUserId,
      title: form.title.value.trim(),
      description: form.description.value.trim(),
      event_date: form.event_date.value,
      event_time: form.event_time.value,
      location: form.location.value.trim(),
      image_url: imageUrl,
      status: 'pending'
    });

    showToast('Event submitted for approval!', 'success');
    form.reset();
    closeModal('event-modal');
    filterEvents();
  } catch (err) {
    showToast(err.message || 'Failed to create event.', 'error');
  }
}

async function deleteEvent(eventId) {
  if (!confirm('Delete this event?')) return;
  await supabaseClient.from('events').delete().eq('id', eventId);
  showToast('Event deleted.', 'success');
  filterEvents();
}

function filterEvents() {
  loadEvents({
    search: document.getElementById('search-events')?.value.trim(),
    status: document.getElementById('filter-status')?.value,
    date: document.getElementById('filter-date')?.value
  });
}

function debounce(fn, delay) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}

document.addEventListener('DOMContentLoaded', initEvents);
