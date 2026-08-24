// GSAP Animations - 5+ mandatory animations

function initHeroAnimation() {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  gsap.from('.hero-title', { y: 60, opacity: 0, duration: 1, ease: 'power3.out' });
  gsap.from('.hero-subtitle', { y: 40, opacity: 0, duration: 1, delay: 0.2, ease: 'power3.out' });
  gsap.from('.hero-buttons', { y: 30, opacity: 0, duration: 0.8, delay: 0.4, ease: 'power3.out' });
  gsap.from('.hero-image', { x: 80, opacity: 0, duration: 1.2, delay: 0.3, ease: 'power3.out' });
}

function initCardStagger(containerSelector = '.cards-grid') {
  const cards = document.querySelectorAll(`${containerSelector} .card, ${containerSelector} .stat-card, ${containerSelector} .post-card, ${containerSelector} .event-card, ${containerSelector} .student-card, ${containerSelector} .poll-card`);
  if (!cards.length) return;

  gsap.from(cards, {
    scale: 0.85,
    opacity: 0,
    duration: 0.5,
    stagger: 0.1,
    ease: 'back.out(1.4)',
    scrollTrigger: {
      trigger: containerSelector,
      start: 'top 85%',
      toggleActions: 'play none none none'
    }
  });
}

function initButtonHover() {
  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('mouseenter', () => {
      gsap.to(btn, { scale: 1.05, duration: 0.2, ease: 'power2.out' });
    });
    btn.addEventListener('mouseleave', () => {
      gsap.to(btn, { scale: 1, duration: 0.2, ease: 'power2.out' });
    });
  });
}

function initFloatingNotifications() {
  const bell = document.querySelector('.notification-bell');
  if (!bell) return;

  gsap.to(bell, {
    y: -4,
    duration: 1.5,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });
}

function initPulseLikes() {
  document.addEventListener('click', (e) => {
    const likeBtn = e.target.closest('.like-btn');
    if (!likeBtn) return;

    gsap.fromTo(likeBtn, { scale: 1 }, {
      scale: 1.3,
      duration: 0.15,
      yoyo: true,
      repeat: 1,
      ease: 'power2.out'
    });

    const heart = likeBtn.querySelector('.like-icon');
    if (heart) {
      gsap.fromTo(heart, { color: '#D97757' }, {
        scale: 1.5,
        duration: 0.3,
        yoyo: true,
        repeat: 1
      });
    }
  });
}

function initCounterAnimation(selector) {
  document.querySelectorAll(selector).forEach(el => {
    const target = parseInt(el.dataset.count) || 0;
    const obj = { val: 0 };
    gsap.to(obj, {
      val: target,
      duration: 1.5,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 90%',
        toggleActions: 'play none none none'
      },
      onUpdate: () => { el.textContent = Math.round(obj.val); }
    });
  });
}

function initScrollReveal() {
  gsap.utils.toArray('.scroll-reveal').forEach(el => {
    gsap.from(el, {
      y: 50,
      opacity: 0,
      duration: 0.8,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 85%',
        toggleActions: 'play none none none'
      }
    });
  });
}

function initPageAnimations() {
  if (typeof gsap === 'undefined') return;

  gsap.registerPlugin(ScrollTrigger);

  initHeroAnimation();
  initCardStagger();
  initButtonHover();
  initFloatingNotifications();
  initPulseLikes();
  initCounterAnimation('[data-count]');
  initScrollReveal();

  gsap.from('.page-header', { y: -20, opacity: 0, duration: 0.6, ease: 'power2.out' });
}

document.addEventListener('DOMContentLoaded', () => {
  setTimeout(initPageAnimations, 100);
});
