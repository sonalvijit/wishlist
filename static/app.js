(() => {
  function initGalleries(root = document) {
    root.querySelectorAll('[data-image-gallery]').forEach((gallery) => {
      if (gallery.dataset.galleryReady) return;
      gallery.dataset.galleryReady = 'true';
      const track = gallery.querySelector('.detail-image-track');
      const images = track ? [...track.querySelectorAll('.detail-image')] : [];
      const counter = gallery.querySelector('[data-gallery-count]');
      if (!track || images.length < 2) return;
      const update = () => {
        const index = Math.min(images.length - 1, Math.max(0, Math.round(track.scrollLeft / track.clientWidth)));
        if (counter) counter.textContent = `${index + 1} / ${images.length}`;
      };
      gallery.querySelector('[data-gallery-prev]')?.addEventListener('click', () => track.scrollBy({ left: -track.clientWidth, behavior: 'smooth' }));
      gallery.querySelector('[data-gallery-next]')?.addEventListener('click', () => track.scrollBy({ left: track.clientWidth, behavior: 'smooth' }));
      track.addEventListener('scroll', update, { passive: true });
      track.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') { event.preventDefault(); track.scrollBy({ left: -track.clientWidth, behavior: 'smooth' }); }
        if (event.key === 'ArrowRight') { event.preventDefault(); track.scrollBy({ left: track.clientWidth, behavior: 'smooth' }); }
      });
    });
  }
  initGalleries();
  const backdrop = document.getElementById('item-backdrop');
  if (!backdrop) return;

  const closeButtons = backdrop.querySelectorAll('[data-close-modal]');
  const cardLinks = document.querySelectorAll('.wish-card[data-item-id]');
  let lastFocused = null;

  function closeModal(updateUrl = true) {
    if (!backdrop.classList.contains('is-open')) return;
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (updateUrl) history.replaceState(null, '', location.pathname);
    if (lastFocused) lastFocused.focus();
  }

  function openModal(itemId, url, source) {
    fetch(url, { headers: { 'X-Requested-With': 'fetch' } })
      .then((response) => response.text())
      .then((html) => {
        const parsed = new DOMParser().parseFromString(html, 'text/html');
        const detail = parsed.querySelector('.detail-card');
        if (!detail) {
          location.href = url;
          return;
        }
        lastFocused = source || document.activeElement;
        const existing = backdrop.querySelector('.modal-card');
        if (existing) existing.remove();
        detail.classList.add('modal-card');
        detail.setAttribute('role', 'dialog');
        detail.setAttribute('aria-modal', 'true');
        detail.setAttribute('aria-labelledby', 'modal-title');
        detail.setAttribute('tabindex', '-1');
        const title = detail.querySelector('.detail-info h1');
        if (title) { title.id = 'modal-title'; }
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'modal-close';
        close.setAttribute('aria-label', 'Close item details');
        close.dataset.closeModal = '';
        close.textContent = '×';
        detail.prepend(close);
        const back = detail.querySelector('.detail-back');
        if (back) { back.removeAttribute('href'); back.setAttribute('type', 'button'); back.dataset.closeModal = ''; back.classList.add('modal-back-button'); }
        backdrop.append(detail);
        initGalleries(detail);
        backdrop.classList.add('is-open');
        backdrop.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');
        history.pushState({ wishlistItem: itemId }, '', `${location.pathname}?item=${itemId}`);
        detail.focus();
        backdrop.querySelectorAll('[data-close-modal]').forEach((button) => button.addEventListener('click', () => closeModal()));
      })
      .catch(() => { location.href = url; });
  }

  cardLinks.forEach((link) => link.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openModal(link.dataset.itemId, link.href, link);
  }));

  closeButtons.forEach((button) => button.addEventListener('click', () => closeModal()));
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeModal();
    if (event.key === 'Tab' && backdrop.classList.contains('is-open')) {
      const focusable = [...backdrop.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]')];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('popstate', () => {
    if (location.search.includes('item=')) {
      const id = Number(new URLSearchParams(location.search).get('item'));
      const link = document.querySelector(`.wish-card[data-item-id="${id}"]`);
      if (link) openModal(id, link.href, link);
    } else closeModal(false);
  });

  if (backdrop.classList.contains('is-open')) {
    document.body.classList.add('modal-open');
    const initialClose = backdrop.querySelector('[data-close-modal]');
    initialClose?.addEventListener('click', () => closeModal());
    backdrop.querySelector('.modal-back-button')?.addEventListener('click', () => closeModal());
    backdrop.querySelector('#item-modal')?.focus();
  }
})();
