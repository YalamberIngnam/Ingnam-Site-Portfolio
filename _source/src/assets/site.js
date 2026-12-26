(() => {
  /* the plates of the name slide a little as the pointer moves */
  const name = document.querySelector('.plates');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  if (name && matchMedia('(hover: hover)').matches) {
    let frame = 0, x = 0, y = 0;
    addEventListener('pointermove', (e) => {
      x = (e.clientX / innerWidth - 0.5) * 2; y = (e.clientY / innerHeight - 0.5) * 2;
      if (frame || still.matches) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        name.style.setProperty('--px', x.toFixed(3)); name.style.setProperty('--py', y.toFixed(3));
      });
    }, { passive: true });
  }

  /* copy the email address */
  document.querySelectorAll('[data-copy]').forEach((button) => {
    const label = button.textContent;
    button.hidden = false;
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(button.dataset.copy); button.textContent = 'Copied'; }
      catch { button.textContent = 'Select the address to copy it'; }
      setTimeout(() => (button.textContent = label), 2400);
    });
  });
})();
