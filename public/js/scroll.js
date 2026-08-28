(function () {
  if (typeof gsap === 'undefined') return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
  }

  // Nav gains a stronger backdrop once the page scrolls
  const nav = document.querySelector('.site-nav');
  if (nav) {
    const onScroll = function () {
      if (window.scrollY > 12) nav.classList.add('scrolled');
      else nav.classList.remove('scrolled');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (reduce) return; // Respect reduced-motion: keep content visible, skip all motion below

  // Hero entrance choreography (home page)
  const hero = document.querySelector('.hero');
  if (hero) {
    const hasIntro = !!document.getElementById('intro');
    const delay = hasIntro ? 2.9 : 0.15;
    gsap.timeline({ delay: delay, defaults: { ease: 'power3.out' } })
      .from('.vertical-label', { opacity: 0, x: -18, duration: 0.6 })
      .from('.hero-coin-stage', { opacity: 0, scale: 0.86, duration: 0.9 }, '<0.05')
      .from('.hero-title .outline-text', { opacity: 0, y: 22, duration: 0.65 }, '-=0.5')
      .from('.hero-title .metal-text', { opacity: 0, y: 22, duration: 0.65 }, '-=0.45')
      .from('.hero-sub', { opacity: 0, y: 16, duration: 0.6 }, '-=0.35')
      .from('.hero-actions', { opacity: 0, y: 14, duration: 0.6 }, '-=0.3');
  }

  // Inner-page hero entrance (sites / cartoes / etc.)
  const pageHero = document.querySelector('.page-hero');
  if (pageHero && pageHero.children.length) {
    gsap.from(pageHero.children, { opacity: 0, y: 22, duration: 0.65, stagger: 0.1, ease: 'power3.out', delay: 0.1 });
  }

  if (typeof ScrollTrigger === 'undefined') return;

  // Generic progressive reveal for repeating content blocks
  const revealSelectors = ['.showcase-panel', '.stat-card', '.feature', '.process-step', '.contact-inner', '.about-text', '.lead-card', '.product-stage'];
  revealSelectors.forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (el, i) {
      gsap.from(el, {
        opacity: 0, y: 32, duration: 0.7, ease: 'power2.out',
        delay: (i % 4) * 0.06,
        scrollTrigger: { trigger: el, start: 'top 88%' }
      });
    });
  });

  // Section headings fade in
  document.querySelectorAll('.services-heading, .about h2, .contact h2, .cta-band h2, .process h2, .services-heading span').forEach(function (el) {
    gsap.from(el, { opacity: 0, y: 20, duration: 0.6, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
  });

  // Subtle parallax on the hero as the page scrolls away from it
  if (hero) {
    gsap.to('.hero-glow', { yPercent: 20, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    const stage = document.querySelector('.hero-coin-stage');
    if (stage) {
      gsap.to(stage, { yPercent: 14, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    }
  }
})();
