// Remove intro from DOM flow after animation
const intro = document.getElementById('intro');
if (intro) {
  setTimeout(() => intro.remove(), 3500);
}

// Cursor spotlight
const spotlight = document.getElementById('spotlight');
if (spotlight && window.matchMedia('(pointer: fine)').matches) {
  document.addEventListener('mousemove', (e) => {
    spotlight.style.setProperty('--sx', e.clientX + 'px');
    spotlight.style.setProperty('--sy', e.clientY + 'px');
  });
} else if (spotlight) {
  spotlight.style.display = 'none';
}

// Magnetic buttons
document.querySelectorAll('.btn-primary, .contact-form button').forEach(btn => {
  btn.addEventListener('mousemove', (e) => {
    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    btn.style.transform = `translate(${x * 0.18}px, ${y * 0.3}px)`;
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
