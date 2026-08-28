// Remove intro from DOM flow after animation
const intro = document.getElementById('intro');
if (intro) {
  setTimeout(() => intro.remove(), 3400);
}

// Build a real 3D coin edge (cylinder made of thin rotated slices)
document.querySelectorAll('.badge-3d-scene').forEach(scene => {
  const radius = scene.offsetWidth / 2 || 150;
  const slices = 44;
  for (let i = 0; i < slices; i++) {
    const angle = (360 / slices) * i;
    const rad = (angle * Math.PI) / 180;
    const light = (Math.cos(rad) + 1) / 2; // 0 (dark) -> 1 (bright)
    const shade = Math.round(20 + light * 200);
    const slice = document.createElement('div');
    slice.className = 'rim-slice';
    slice.style.background = `rgb(${shade},${shade},${shade + 4})`;
    slice.style.transform = `rotateY(${angle}deg) translateZ(${radius}px)`;
    scene.appendChild(slice);
  }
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

// Magnetic buttons
document.querySelectorAll('.btn-dark, .contact-form button').forEach(btn => {
  btn.addEventListener('mousemove', (e) => {
    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    btn.style.transform = `translate(${x * 0.15}px, ${y * 0.25}px)`;
  });
  btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
});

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
