'use strict';

(() => {
  const dialog = document.getElementById('cvDialog');
  const trigger = document.getElementById('openCv');
  if (!dialog?.showModal || !trigger) return;
  let previousOverflow = '';
  trigger.addEventListener('click', event => {
    // Preserve open-in-new-tab and the direct PDF fallback.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
  });
  document.getElementById('cvClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    trigger.focus({ preventScroll: true });
  });

  const download = dialog.querySelector('.cv-download');
  const status = document.createElement('p');
  status.className = 'cv-download-status';
  status.setAttribute('role', 'status');
  download.after(status);
  let downloading = false;
  download.addEventListener('click', async event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (downloading) return;
    downloading = true;
    download.setAttribute('aria-busy', 'true');
    status.textContent = 'Preparing your PDF…';
    try {
      const response = await fetch(download.href);
      if (!response.ok) throw new Error('PDF unavailable');
      const pdf = await response.blob();
      if (!pdf.size) throw new Error('Empty PDF response');
      const url = URL.createObjectURL(pdf);
      const link = document.createElement('a');
      link.href = url;
      link.download = download.download;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      status.textContent = 'Your PDF is ready. Check your downloads.';
    } catch {
      status.textContent = 'Download unavailable. Open the full-size PDF above to save a copy, or try again.';
    } finally {
      downloading = false;
      download.removeAttribute('aria-busy');
    }
  });
})();
