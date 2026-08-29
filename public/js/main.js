// Remove intro from DOM flow after animation
const intro = document.getElementById('intro');
if (intro) {
  setTimeout(() => intro.remove(), 4500);
}

// Password show/hide toggle
document.querySelectorAll('.password-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.target);
    if (!input) return;
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    btn.classList.toggle('showing', !showing);
  });
});

// Mobile nav menu
const navBurger = document.getElementById('navBurger');
const mobileMenu = document.getElementById('mobileMenu');
if (navBurger && mobileMenu) {
  navBurger.addEventListener('click', () => {
    navBurger.classList.toggle('open');
    mobileMenu.classList.toggle('open');
    document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
  });
  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navBurger.classList.remove('open');
      mobileMenu.classList.remove('open');
      document.body.style.overflow = '';
    });
  });
}

// Magnetic buttons (desktop pointer only — skip on touch devices)
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (canHover && !reduceMotion) {
  document.querySelectorAll('.btn-dark, .btn-outline, .nav-cta, .contact-form button').forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.15}px, ${y * 0.25}px)`;
    });
    btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
  });

  // 3D tilt on service showcase panels
  document.querySelectorAll('.showcase-panel, .feature, .lead-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-2px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });

  // Cursor spotlight — soft glow that follows the pointer
  const spotlight = document.createElement('div');
  spotlight.className = 'cursor-spotlight';
  document.body.appendChild(spotlight);
  let sx = 0, sy = 0, cx = 0, cy = 0;
  window.addEventListener('mousemove', (e) => { sx = e.clientX; sy = e.clientY; }, { passive: true });
  (function trackSpotlight() {
    cx += (sx - cx) * 0.12;
    cy += (sy - cy) * 0.12;
    spotlight.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(trackSpotlight);
  })();
}

// Contact form
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = document.getElementById('formStatus');
    const data = Object.fromEntries(new FormData(contactForm));
    status.textContent = 'A enviar...';
    try {
      const res = await fetch('/contacto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const json = await res.json();
      if (json.ok) {
        status.textContent = 'Pedido enviado! Entraremos em contacto em breve.';
        contactForm.reset();
      } else {
        status.textContent = 'Ocorreu um erro. Tenta novamente.';
      }
    } catch (err) {
      status.textContent = 'Ocorreu um erro. Tenta novamente.';
    }
  });
}
