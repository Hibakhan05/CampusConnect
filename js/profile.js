// Profile page

async function initProfile() {
  const auth = await requireAuth();
  if (!auth) return;

  const { user, profile } = auth;
  renderNav(profile, 'profile');

  populateProfileForm(profile);

  document.getElementById('profile-form')?.addEventListener('submit', (e) => handleUpdateProfile(e, user.id));
  document.getElementById('avatar-input')?.addEventListener('change', (e) => handleAvatarUpload(e, user.id));
}

function populateProfileForm(profile) {
  const form = document.getElementById('profile-form');
  if (!form) return;

  form.full_name.value = profile.full_name || '';
  form.bio.value = profile.bio || '';
  form.skill_level.value = profile.skill_level || 'beginner';
  form.subjects.value = (profile.subjects || []).join(', ');

  const avatarEl = document.getElementById('profile-avatar');
  if (avatarEl) {
    avatarEl.innerHTML = renderAvatar(profile, 'xl');
  }
}

async function handleUpdateProfile(e, userId) {
  e.preventDefault();
  const form = e.target;

  const subjects = form.subjects.value
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  const { error } = await supabaseClient.from('profiles').update({
    full_name: form.full_name.value.trim(),
    bio: form.bio.value.trim(),
    skill_level: form.skill_level.value,
    subjects
  }).eq('id', userId);

  if (error) {
    showToast('Failed to update profile.', 'error');
    return;
  }

  showToast('Profile updated!', 'success');
}

async function handleAvatarUpload(e, userId) {
  const file = e.target.files[0];
  if (!file) return;

  try {
    const url = await uploadImage(file, CONFIG.buckets.avatars, userId);
    await supabaseClient.from('profiles').update({ avatar_url: url }).eq('id', userId);

    const avatarEl = document.getElementById('profile-avatar');
    if (avatarEl) avatarEl.innerHTML = `<img src="${url}" alt="Avatar" class="avatar avatar-xl">`;

    showToast('Avatar updated!', 'success');
  } catch (err) {
    showToast(err.message || 'Upload failed.', 'error');
  }
}

document.addEventListener('DOMContentLoaded', initProfile);
