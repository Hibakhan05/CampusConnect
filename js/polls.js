// Polls module

let currentUserId = null;
let userVotes = new Map();

async function initPolls() {
  const auth = await requireAuth();
  if (!auth) return;

  currentUserId = auth.user.id;
  renderNav(auth.profile, 'polls');

  document.getElementById('create-poll-btn')?.addEventListener('click', () => openModal('poll-modal'));
  document.getElementById('poll-form')?.addEventListener('submit', handleCreatePoll);
  document.getElementById('add-option-btn')?.addEventListener('click', addPollOptionField);

  document.querySelectorAll('.modal-close').forEach(el => {
    el.addEventListener('click', () => closeModal(el.closest('.modal').id));
  });

  await loadUserVotes();
  await loadPolls();
  subscribeToPolls();
}

async function loadUserVotes() {
  const { data } = await supabaseClient.from('poll_votes').select('poll_id, option_id').eq('user_id', currentUserId);
  userVotes = new Map((data || []).map(v => [v.poll_id, v.option_id]));
}

async function loadPolls() {
  const container = document.getElementById('polls-container');
  showSkeleton(container, 2);

  const { data: polls, error } = await supabaseClient
    .from('polls')
    .select(`
      *,
      profiles (full_name),
      poll_options (id, option_text, vote_count)
    `)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    container.innerHTML = '<p class="empty-state">Failed to load polls.</p>';
    return;
  }

  if (!polls?.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">📊</div><p>No polls yet. Create one!</p></div>';
    return;
  }

  container.innerHTML = polls.map(p => renderPollCard(p)).join('');
  attachPollListeners();
  setTimeout(() => initCardStagger('#polls-container'), 100);
}

function renderPollCard(poll) {
  const options = poll.poll_options || [];
  const totalVotes = options.reduce((sum, o) => sum + (o.vote_count || 0), 0);
  const userVote = userVotes.get(poll.id);
  const hasVoted = !!userVote;

  return `
    <div class="poll-card card" data-poll-id="${poll.id}">
      <h3>${escapeHtml(poll.question)}</h3>
      <p style="font-size:0.85rem;color:var(--sage);margin:0.5rem 0">By ${escapeHtml(poll.profiles?.full_name || 'Anonymous')} · ${totalVotes} votes</p>
      ${options.map(opt => {
        const pct = totalVotes > 0 ? Math.round((opt.vote_count / totalVotes) * 100) : 0;
        const isSelected = userVote === opt.id;
        return `
          <div class="poll-option ${isSelected ? 'selected' : ''} ${hasVoted ? 'voted' : ''}"
               data-poll-id="${poll.id}" data-option-id="${opt.id}">
            <div class="poll-option-bar">
              <div class="poll-option-fill" style="width:${hasVoted ? pct : 0}%"></div>
              <div class="poll-option-label">
                <span>${escapeHtml(opt.option_text)}</span>
                <span>${hasVoted ? pct + '%' : ''}</span>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function attachPollListeners() {
  document.querySelectorAll('.poll-option:not(.voted)').forEach(opt => {
    opt.addEventListener('click', () => votePoll(opt.dataset.pollId, opt.dataset.optionId));
  });

  document.querySelectorAll('.poll-option.voted .poll-option-fill').forEach(fill => {
    const width = fill.style.width;
    fill.style.width = '0%';
    setTimeout(() => { fill.style.width = width; }, 100);
  });
}

async function votePoll(pollId, optionId) {
  if (userVotes.has(pollId)) {
    showToast('You already voted on this poll.', 'warning');
    return;
  }

  const { error } = await supabaseClient.from('poll_votes').insert({
    poll_id: pollId,
    option_id: optionId,
    user_id: currentUserId
  });

  if (error) {
    showToast('Failed to vote.', 'error');
    return;
  }

  userVotes.set(pollId, optionId);
  showToast('Vote recorded!', 'success');
  loadPolls();
}

async function handleCreatePoll(e) {
  e.preventDefault();
  const form = e.target;
  const question = form.question.value.trim();
  const optionInputs = form.querySelectorAll('.poll-option-input');
  const options = Array.from(optionInputs).map(i => i.value.trim()).filter(Boolean);

  if (options.length < 2) {
    showToast('Add at least 2 options.', 'warning');
    return;
  }

  const { data: poll, error } = await supabaseClient.from('polls').insert({
    user_id: currentUserId,
    question
  }).select().single();

  if (error) {
    showToast('Failed to create poll.', 'error');
    return;
  }

  const optionRows = options.map(text => ({ poll_id: poll.id, option_text: text }));
  await supabaseClient.from('poll_options').insert(optionRows);

  showToast('Poll created!', 'success');
  form.reset();
  resetPollOptions();
  closeModal('poll-modal');
  loadPolls();
}

function addPollOptionField() {
  const container = document.getElementById('poll-options-container');
  const count = container.querySelectorAll('.poll-option-input').length;
  if (count >= 6) return;

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'form-control poll-option-input';
  input.placeholder = `Option ${count + 1}`;
  input.required = true;
  input.style.marginBottom = '0.5rem';
  container.appendChild(input);
}

function resetPollOptions() {
  const container = document.getElementById('poll-options-container');
  container.innerHTML = `
    <input type="text" class="form-control poll-option-input" placeholder="Option 1" required style="margin-bottom:0.5rem">
    <input type="text" class="form-control poll-option-input" placeholder="Option 2" required style="margin-bottom:0.5rem">
  `;
}

function subscribeToPolls() {
  supabaseClient
    .channel('polls-realtime')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'poll_options' }, () => {
      loadPolls();
    })
    .subscribe();
}

document.addEventListener('DOMContentLoaded', initPolls);
