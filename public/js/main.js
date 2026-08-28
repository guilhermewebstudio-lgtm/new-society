// Remove intro from DOM flow after animation
const intro = document.getElementById('intro');
if (intro) {
  setTimeout(() => intro.remove(), 3100);
}

// 3D tilt on path cards
document.querySelectorAll('.path-card').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateX = ((y / rect.height) - 0.5) * -8;
    const rotateY = ((x / rect.width) - 0.5) * 8;
    card.style.transform = `perspective(700px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = 'perspective(700px) rotateX(0) rotateY(0) translateY(0)';
  });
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
