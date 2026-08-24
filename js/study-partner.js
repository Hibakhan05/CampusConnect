// Study Partner Finder

async function initStudyPartner() {
  const auth = await requireAuth();
  if (!auth) return;

  renderNav(auth.profile, 'study-partner');

  document.getElementById('search-subject')?.addEventListener('input', debounce(filterStudents, 300));
  document.getElementById('filter-skill')?.addEventListener('change', filterStudents);
  document.getElementById('filter-experience')?.addEventListener('change', filterStudents);

  await loadStudents();
}

async function loadStudents(filters = {}) {
  const container = document.getElementById('students-container');
  showSkeleton(container, 6);

  let query = supabaseClient
    .from('profiles')
    .select('*')
    .eq('is_blocked', false)
    .neq('id', (await getCurrentUser()).id);

  if (filters.experience) {
    query = query.eq('skill_level', filters.experience);
  }

  const { data, error } = await query;

  if (error) {
    container.innerHTML = '<p class="empty-state">Failed to load students.</p>';
    return;
  }

  let students = data || [];

  if (filters.subject) {
    const sub = filters.subject.toLowerCase();
    students = students.filter(s =>
      s.subjects?.some(subj => subj.toLowerCase().includes(sub))
    );
  }

  if (filters.skill) {
    const skill = filters.skill.toLowerCase();
    students = students.filter(s =>
      s.subjects?.some(subj => subj.toLowerCase().includes(skill)) ||
      s.bio?.toLowerCase().includes(skill)
    );
  }

  if (!students.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">🎓</div><p>No study partners found. Try different filters.</p></div>';
    return;
  }

  container.innerHTML = students.map(s => renderStudentCard(s)).join('');
  setTimeout(() => initCardStagger('#students-container'), 100);
}

function renderStudentCard(student) {
  const subjects = (student.subjects || []).map(s =>
    `<span class="skill-badge">${escapeHtml(s)}</span>`
  ).join('');

  return `
    <div class="student-card card">
      ${renderAvatar(student, 'xl')}
      <h3>${escapeHtml(student.full_name || 'Student')}</h3>
      <span class="status-badge status-approved">${student.skill_level || 'beginner'}</span>
      <p style="margin:0.75rem 0;font-size:0.9rem;color:var(--sage)">${escapeHtml(student.bio || 'No bio yet.')}</p>
      <div style="margin-top:0.5rem">${subjects || '<span class="skill-badge">No subjects listed</span>'}</div>
    </div>
  `;
}

function filterStudents() {
  loadStudents({
    subject: document.getElementById('search-subject')?.value.trim(),
    skill: document.getElementById('filter-skill')?.value,
    experience: document.getElementById('filter-experience')?.value
  });
}

function debounce(fn, delay) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}

document.addEventListener('DOMContentLoaded', initStudyPartner);
