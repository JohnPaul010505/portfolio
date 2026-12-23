'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Compact mobile navigation
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');
  menuToggle.addEventListener('click', () => {
    const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!expanded));
    menuToggle.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
    navLinks.classList.toggle('open', !expanded);
  });
  document.querySelectorAll('.nav-links a, .nav-actions a').forEach(link => link.addEventListener('click', () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    navLinks.classList.remove('open');
  }));

  function closeNavigation() {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    navLinks.classList.remove('open');
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navLinks.classList.contains('open')) {
      closeNavigation();
      menuToggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.nav-shell')) closeNavigation();
  });

  // Section-aware navigation and reading progress
  const navItems = [...document.querySelectorAll('.nav-link')];
  const sections = [...document.querySelectorAll('main section[id]')];
  const navObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navItems.forEach(link => {
        const section = entry.target.id === 'approach' ? 'stack' : entry.target.id;
        const active = link.hash === `#${section}`;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-34% 0px -55% 0px' });
  sections.forEach(section => navObserver.observe(section));
  const progress = document.getElementById('scrollProgress');
  let scrollQueued = false;
  let scrollMax = 0;
  function measureScroll() {
    scrollMax = document.documentElement.scrollHeight - window.innerHeight;
    updateScroll();
  }
  function updateScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      const max = scrollMax;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0})`;
      scrollQueued = false;
    });
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', measureScroll, { passive: true });
  new ResizeObserver(measureScroll).observe(document.querySelector('main'));
  measureScroll();

  // Both base portraits reveal the other version under the pointer.
  const portrait = document.getElementById('portraitCard');
  const portraitMode = document.getElementById('portraitMode');
  const portraitHint = portrait.querySelector('.portrait-hint');
  const coarsePointer = window.matchMedia('(pointer: coarse)');
  let sketchMode = false;
  function updatePortraitMode() {
    portrait.classList.toggle('is-sketch', sketchMode);
    portrait.setAttribute('aria-pressed', String(sketchMode));
    portraitMode.textContent = sketchMode ? 'SKETCH / 02' : 'COLOR / 01';
    portrait.setAttribute('aria-label', `Switch to ${sketchMode ? 'color' : 'sketch'} portrait`);
    portraitHint.lastChild.textContent = ` ${coarsePointer.matches ? 'Tap' : 'Move'} for ${sketchMode ? 'color' : 'sketch'}`;
  }
  portrait.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const rect = portrait.getBoundingClientRect();
    portrait.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    portrait.style.setProperty('--my', `${event.clientY - rect.top}px`);
  });
  portrait.addEventListener('pointerleave', () => {
    portrait.style.setProperty('--mx', '50%');
    portrait.style.setProperty('--my', '50%');
  });
  portrait.addEventListener('click', () => {
    sketchMode = !sketchMode;
    updatePortraitMode();
  });
  coarsePointer.addEventListener('change', updatePortraitMode);
  updatePortraitMode();

  // Project case studies retain the original screenshots and captions.
  const cases = {
    capstone: {
      eyebrow: 'Desktop web + mobile app \u00b7 Capstone project',
      title: 'Triple J Gym Management',
      repository: 'https://github.com/JohnPaul010505/capstsh.git',
      layout: 'desktop',
      description: 'Gym staff need a record of visits without making members wait at the desk. Triple J separates a quick mobile check-in from the desktop tools staff use to review attendance, renewals, and membership trends.',
      workflow: 'Follow a gym visit',
      steps: [
        ['View the check-in QR code', 'desktop', 7],
        ['Check today’s visits as a trainer', 'mobile', 4],
        ['Review attendance records', 'desktop', 9]
      ],
      tags: ['Web application', 'Member app', 'Trainer app', 'QR check-in', 'Reports'],
      slides: [
        ['assets/capstone/login.jpg', 'Desktop web \u00b7 Administrator sign-in'],
        ['assets/capstone/dashboard.jpg', 'Desktop web \u00b7 Admin dashboard with check-ins and attendance trends'],
        ['assets/capstone/member-overview.jpg', 'Desktop web \u00b7 Member activity and distribution overview'],
        ['assets/capstone/members.jpg', 'Desktop web \u00b7 Member directory and account records'],
        ['assets/capstone/trainers.jpg', 'Desktop web \u00b7 Trainer directory, specialties, and availability'],
        ['assets/capstone/memberships.jpg', 'Desktop web \u00b7 Membership plans, renewals, and status'],
        ['assets/capstone/qr-codes.jpg', 'Desktop web \u00b7 QR codes for enrollment and gym check-in'],
        ['assets/capstone/enrollments.jpg', 'Desktop web \u00b7 Pending enrollment review and approval'],
        ['assets/capstone/attendance.jpg', 'Desktop web \u00b7 Member attendance, check-in, and check-out records'],
        ['assets/capstone/inactive-reports.jpg', 'Desktop web \u00b7 Inactive member and trainer reports'],
        ['assets/capstone/report-export.jpg', 'Desktop web \u00b7 Report generation and export preview'],
        ['assets/capstone/feedback.jpg', 'Desktop web \u00b7 Coach feedback and member ratings'],
        ['assets/capstone/predictions.jpg', 'Desktop web \u00b7 Body-weight trend and member retention estimates'],
        ['assets/capstone/notifications.jpg', 'Desktop web \u00b7 Announcements and recent notifications'],
      ],
      mobileSlides: [
        ['assets/capstone/mobile-sign-in.jpg', 'Mobile app \u00b7 Sign-in for Triple J accounts'],
        ['assets/capstone/member-dashboard.jpg', 'Member app \u00b7 Home dashboard and gym activity'],
        ['assets/capstone/member-settings.jpg', 'Member app \u00b7 Profile, membership, and account settings'],
        ['assets/capstone/trainer-check-ins.jpg', 'Trainer app \u00b7 Daily check-ins and attendance overview'],
        ['assets/capstone/trainer-profile.jpg', 'Trainer app \u00b7 Profile, training plan, and preferences']
      ]
    },
    scheduling: {
      eyebrow: 'Desktop web + mobile \u00b7 Hackathon project',
      title: 'Global Reciprocal College Scheduling',
      repository: 'https://github.com/JohnPaul010505/amcfinals.git',
      layout: 'desktop',
      description: 'A timetable conflict can leave a teacher searching for a room between classes. This Flutter app puts conflict alerts beside today’s classes and connects teachers with administrators when a schedule needs to change.',
      workflow: 'Resolve a scheduling conflict',
      steps: [
        ['Spot a clash on the dashboard', 'mobile', 3],
        ['Find an available room', 'mobile', 4],
        ['Message the college office', 'mobile', 9]
      ],
      tags: ['Flutter', 'Dart', 'Supabase', 'Firebase'],
      live: 'https://amcc-8d73f.web.app',
      slides: [
        ['assets/scheduling-desktop.jpg', 'Desktop web sign-in page']
      ],
      mobileSlides: [
        ['assets/16.jpg', 'Mobile welcome screen for the scheduling app'],
        ['assets/17.jpg', 'Teacher and administrator sign-in'],
        ['assets/18.jpg', 'Teacher dashboard with today’s classes and conflict alerts'],
        ['assets/19.jpg', 'Available rooms by floor'],
        ['assets/20.jpg', 'Assigned subjects'],
        ['assets/21.jpg', 'Weekly teacher schedule'],
        ['assets/22.jpg', 'Teacher profile'],
        ['assets/23.jpg', 'Schedule notifications'],
        ['assets/24.jpg', 'Messages to the administration team']
      ]
    },
    expenses: {
      eyebrow: 'Mobile app · Personal finance',
      title: 'Personal Expense Tracker',
      repository: 'https://github.com/JohnPaul010505/14.git',
      description: 'A monthly total tells you how much you spent, but it leaves out the context. This Flutter app pairs expenses with a journal and brings both into a calendar so you can revisit individual days.',
      workflow: 'Review a month of spending',
      steps: [
        ['Log a purchase', 'mobile', 4],
        ['Review spending by category', 'mobile', 3],
        ['Compare purchases and entries', 'mobile', 7]
      ],
      tags: ['Flutter', 'Dart', 'Firebase'],
      slides: [
        ['assets/1.jpg', 'Expense Tracker welcome screen'],
        ['assets/2.jpg', 'Monthly expense overview'],
        ['assets/3.jpg', 'Spending by category'],
        ['assets/9.jpg', 'Add an expense'],
        ['assets/8.jpg', 'Journal entries'],
        ['assets/7.jpg', 'Journal mood analysis'],
        ['assets/11.jpg', 'Calendar of expenses and entries'],
        ['assets/5.jpg', 'Profile and budget settings'],
        ['assets/6.jpg', 'Dark mode'],
        ['assets/10.jpg', 'Monthly spending limit alert']
      ]
    },
    products: {
      eyebrow: 'Mobile web · Inventory utility',
      title: 'Product Tracker',
      repository: 'https://github.com/JohnPaul010505/Product_trackerV2.git',
      description: 'It’s easy to forget a nearly empty bottle until it runs out. This mobile web app estimates how many days of each product remain and keeps a restock checklist handy for the next shopping trip.',
      workflow: 'Plan a restock',
      steps: [
        ['Add an essential', 'mobile', 2],
        ['See a low-stock reminder', 'mobile', 4],
        ['Review the shopping list', 'mobile', 3]
      ],
      tags: ['Express', 'Vite.js', 'Supabase'],
      slides: [
        ['assets/12.jpg', 'Mobile view · Product dashboard and stock overview'],
        ['assets/13.jpg', 'Mobile view · Add a personal care product'],
        ['assets/14.jpg', 'Mobile view · Restock checklist'],
        ['assets/15.jpg', 'Mobile view · Low-stock reminder']
      ]
    }
  };
  const dialog = document.getElementById('caseDialog');
  const dialogTitle = document.getElementById('dialogTitle');
  const dialogEyebrow = document.getElementById('dialogEyebrow');
  const dialogDescription = document.getElementById('dialogDescription');
  const dialogImage = document.getElementById('dialogImage');
  const workflowSteps = document.getElementById('workflowSteps');
  const studyStatus = document.getElementById('studyStatus');
  const galleryCaption = document.getElementById('galleryCaption');
  const galleryCount = document.getElementById('galleryCount');
  const dialogTags = document.getElementById('dialogTags');
  const liveLink = document.getElementById('dialogLiveLink');
  const repositoryLink = document.getElementById('dialogRepositoryLink');
  const platforms = document.getElementById('galleryPlatforms');
  const previousSlide = document.getElementById('galleryPrev');
  const nextSlide = document.getElementById('galleryNext');
  const enlarge = document.getElementById('enlargeScreen');
  const galleryStatus = document.getElementById('galleryStatus');
  const retryScreen = document.getElementById('retryScreen');
  const screenDialog = document.getElementById('screenDialog');
  const screenImage = document.getElementById('screenImage');
  const screenTitle = document.getElementById('screenTitle');
  const actualSize = document.getElementById('screenActualSize');
  let caseTrigger = null;
  let savedOverflow = '';
  let savedScroll = 0;
  let closingCase = false;
  let currentPlatform = 'desktop';
  let activeSlides = [];
  let currentCase = null;
  let slideIndex = 0;
  let deviceKind = 'laptop';
  const deviceGallery = new window.PortfolioDevices(document.getElementById('deviceCarousel'), enlarge, dialogImage,
    (index, direction) => showSlide(index, direction));
  function showSlide(index, direction = index - slideIndex) {
    if (!currentCase || closingCase) return;
    slideIndex = (index + activeSlides.length) % activeSlides.length;
    const [src, caption] = activeSlides[slideIndex];
    dialogImage.classList.remove('is-portrait');
    enlarge.disabled = true;
    enlarge.setAttribute('aria-busy', 'true');
    galleryStatus.hidden = false;
    galleryStatus.querySelector('span').textContent = 'Loading screen…';
    retryScreen.hidden = true;
    const ready = () => {
      dialogImage.classList.toggle('is-portrait', dialogImage.naturalHeight > dialogImage.naturalWidth);
      enlarge.disabled = false;
      enlarge.removeAttribute('aria-busy');
      galleryStatus.hidden = true;
    };
    dialogImage.onload = ready;
    dialogImage.onerror = () => {
      enlarge.removeAttribute('aria-busy');
      galleryStatus.querySelector('span').textContent = 'This screen could not load.';
      retryScreen.hidden = false;
    };
    dialogImage.src = src;
    if (dialogImage.complete && dialogImage.naturalWidth) ready();
    dialogImage.alt = caption;
    galleryCaption.textContent = caption;
    currentCase.steps.forEach(([, platform, number], i) => {
      const button = workflowSteps.children[i];
      if (currentPlatform === platform && slideIndex === number - 1) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    galleryCount.textContent = `${String(slideIndex + 1).padStart(2, '0')} / ${String(activeSlides.length).padStart(2, '0')}`;
    if (dialog.open) deviceGallery.render(activeSlides, slideIndex, deviceKind, direction);
    if (screenDialog.open) {
      screenImage.src = src;
      screenImage.alt = screenTitle.textContent = caption;
    }
  }
  retryScreen.addEventListener('click', () => showSlide(slideIndex));
  let suppressEnlargeUntil = 0;
  enlarge.addEventListener('click', () => {
    if (performance.now() < suppressEnlargeUntil) return;
    screenImage.src = dialogImage.src;
    screenImage.alt = screenTitle.textContent = dialogImage.alt;
    screenDialog.classList.remove('is-actual');
    actualSize.setAttribute('aria-pressed', 'false');
    screenDialog.showModal();
  });
  actualSize.addEventListener('click', () => {
    const actual = screenDialog.classList.toggle('is-actual');
    actualSize.setAttribute('aria-pressed', String(actual));
    actualSize.textContent = actual ? 'Fit to screen' : 'Actual size';
  });
  screenDialog.addEventListener('close', () => {
    actualSize.textContent = 'Actual size';
    enlarge.focus({ preventScroll: true });
  });
  document.getElementById('screenClose').addEventListener('click', () => screenDialog.close());
  let touchStart = null;
  enlarge.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch') touchStart = { x: event.clientX, y: event.clientY };
  });
  enlarge.addEventListener('pointercancel', () => { touchStart = null; });
  enlarge.addEventListener('pointerup', event => {
    if (!touchStart) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      showSlide(slideIndex + (dx < 0 ? 1 : -1));
      // Ignore only the synthetic click belonging to this gesture.
      suppressEnlargeUntil = performance.now() + 400;
    }
  });
  function selectPlatform(platform, index = 0) {
    if (closingCase) return;
    if (dialog.open && platform === currentPlatform) {
      if (slideIndex !== index) showSlide(index);
      return;
    }
    currentPlatform = platform;
    activeSlides = platform === 'mobile' && currentCase.mobileSlides ? currentCase.mobileSlides : currentCase.slides;
    deviceKind = platform === 'mobile' ? 'phone' : 'laptop';
    // Platform changes only the media presentation, never the panel's layout.
    platforms.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.platform === currentPlatform));
    });
    previousSlide.disabled = nextSlide.disabled = activeSlides.length < 2;
    showSlide(index, 0);
  }
  platforms.addEventListener('click', event => {
    const button = event.target.closest('[data-platform]');
    if (button && currentCase?.mobileSlides && button.dataset.platform !== currentPlatform) selectPlatform(button.dataset.platform);
  });
  document.querySelectorAll('[data-project]').forEach(button => button.addEventListener('click', () => {
    currentCase = cases[button.dataset.project];
    if (!currentCase) return;
    deviceGallery.lastSrc = null;
    caseTrigger = button;
    closingCase = false;
    savedScroll = window.scrollY;
    savedOverflow = document.body.style.overflow;
    platforms.hidden = !currentCase.mobileSlides;
    dialogTitle.textContent = currentCase.title;
    dialogEyebrow.textContent = currentCase.eyebrow;
    dialogDescription.textContent = currentCase.description;
    studyStatus.textContent = '';
    document.getElementById('workflowTitle').textContent = currentCase.workflow;
    workflowSteps.replaceChildren(...currentCase.steps.map(([label, platform, number], i) => {
      const step = document.createElement('button');
      step.type = 'button';
      const count = document.createElement('span');
      count.textContent = String(i + 1).padStart(2, '0');
      step.append(count, label);
      step.addEventListener('click', () => {
        selectPlatform(platform, number - 1);
        // Keep the new screen in sight on stacked phone/tablet layouts.
        if (matchMedia('(max-width: 960px)').matches) {
          dialog.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
          nextSlide.focus({ preventScroll: true });
        }
      });
      return step;
    }));
    dialogTags.replaceChildren(...currentCase.tags.map(tag => { const chip = document.createElement('span'); chip.textContent = tag; return chip; }));
    if (currentCase.live) { liveLink.href = currentCase.live; liveLink.hidden = false; }
    else { liveLink.hidden = true; liveLink.removeAttribute('href'); }
    repositoryLink.hidden = !currentCase.repository;
    if (currentCase.repository) {
      repositoryLink.href = currentCase.repository;
      repositoryLink.setAttribute('aria-label', `View ${currentCase.title} on GitHub (opens in a new tab)`);
      repositoryLink.title = `View ${currentCase.title} on GitHub`;
    } else repositoryLink.removeAttribute('href');
    selectPlatform(currentCase.layout === 'desktop' ? 'desktop' : 'mobile');
    dialog.showModal();
    dialog.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    deviceGallery.render(activeSlides, slideIndex, deviceKind);
    deviceGallery.openFrom();
  }));
  // A shared link opens the same study without changing the visitor's
  // current position or creating a history entry on every gallery action.
  document.getElementById('copyStudy').addEventListener('click', async () => {
    const url = new URL(location.href);
    url.hash = 'case-' + caseTrigger.dataset.project;
    try {
      await navigator.clipboard.writeText(url.href);
      studyStatus.textContent = 'Link copied';
    } catch {
      studyStatus.textContent = url.href;
    }
  });
  function openSharedStudy() {
    if (dialog.open) return;
    const trigger = [...document.querySelectorAll('[data-project]')].find(button =>
      location.hash === '#case-' + button.dataset.project);
    if (!trigger) return;
    if (trigger.closest('.is-filtered')) document.querySelector('[data-filter="all"]').click();
    trigger.closest('article').scrollIntoView({ behavior: 'instant', block: 'start' });
    trigger.click();
  }
  window.addEventListener('hashchange', openSharedStudy);
  openSharedStudy();
  dialog.addEventListener('close', () => {
    if (location.hash === '#case-' + caseTrigger.dataset.project) {
      history.replaceState(history.state, '', '#study-' + caseTrigger.dataset.project);
    }
    deviceGallery.stop();
    document.body.style.overflow = savedOverflow;
    window.scrollTo({ top: savedScroll, behavior: 'instant' });
    closingCase = false;
    dialog.querySelector('.dialog-shell').inert = false;
    caseTrigger?.focus({ preventScroll: true });
  });
  window.addEventListener('resize', () => {
    if (dialog.open) {
      deviceGallery.stop();
      deviceGallery.render(activeSlides, slideIndex, deviceKind);
    }
  }, { passive: true });
  function closeCase() {
    if (!dialog.open || closingCase) return;
    closingCase = true;
    dialog.querySelector('.dialog-shell').inert = true;
    deviceGallery.stop();
    if (dialog.open) dialog.close();
  }
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeCase(); });
  document.getElementById('dialogClose').addEventListener('click', closeCase);
  document.getElementById('galleryPrev').addEventListener('click', () => showSlide(slideIndex - 1));
  document.getElementById('galleryNext').addEventListener('click', () => showSlide(slideIndex + 1));
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) closeCase();
  });
  document.addEventListener('keydown', event => {
    if (!dialog.open) return;
    if (screenDialog.open) return;
    if (dialog.matches('.is-device-opening, .is-device-content-pending, .is-device-content-revealing')) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); showSlide(slideIndex - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); showSlide(slideIndex + 1); }
  });

  // Project filters
  document.querySelectorAll('.filter-button').forEach(filterButton => filterButton.addEventListener('click', () => {
    if (filterButton.classList.contains('active')) return;
    const filter = filterButton.dataset.filter;
    document.querySelectorAll('.filter-button').forEach(button => {
      const active = button === filterButton;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('.project-card').forEach(card => {
      const show = filter === 'all' || card.dataset.kind.split(' ').includes(filter);
      card.classList.toggle('is-filtered', !show);
    });
    document.dispatchEvent(new Event('portfolio:filterchange'));
  }));

  // Keep the panels in layout while the grid rows transition.
  const services = document.querySelectorAll('.expertise-trigger');
  services.forEach(trigger => trigger.addEventListener('click', () => {
    const opening = trigger.getAttribute('aria-expanded') !== 'true';
    services.forEach(button => {
      const expanded = opening && button === trigger;
      if (button.getAttribute('aria-expanded') === String(expanded)) return;
      button.setAttribute('aria-expanded', String(expanded));
      button.parentElement.classList.toggle('is-open', expanded);
      const panel = button.nextElementSibling;
      panel.setAttribute('aria-hidden', String(!expanded));
      panel.toggleAttribute('inert', !expanded);
    });
  }));

  // Contact copy action does not claim to send the message.
  const copyButton = document.getElementById('copyEmail');
  const copyStatus = document.getElementById('copyStatus');
  copyButton.addEventListener('click', async () => {
    const email = copyButton.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      copyStatus.textContent = 'Copied to clipboard';
    } catch {
      window.location.href = `mailto:${email}`;
      copyStatus.textContent = 'Opening your email app…';
    }
    window.setTimeout(() => { copyStatus.textContent = email; }, 2500);
  });

  // Preserve the original email-form flow without implying a server-side send.
  const messageDialog = document.getElementById('messageDialog');
  document.getElementById('openMessage').addEventListener('click', () => messageDialog.showModal());
  document.getElementById('messageClose').addEventListener('click', () => messageDialog.close());
  messageDialog.addEventListener('click', event => { if (event.target === messageDialog) messageDialog.close(); });
  document.getElementById('messageForm').addEventListener('submit', event => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const subject = encodeURIComponent(values.get('subject'));
    const body = encodeURIComponent(`Hi John Paul,\n\n${values.get('message')}\n\nFrom: ${values.get('name')} (${values.get('email')})`);
    document.getElementById('messageStatus').textContent = 'Opening your email app with this draft…';
    window.location.href = `mailto:johnpaulhoquiton899@gmail.com?subject=${subject}&body=${body}`;
  });

  // Small CSS starfield; no continuously running canvas loop.
  const starHost = document.getElementById('contactStars');
  if (!reduceMotion) {
    const count = window.matchMedia('(max-width: 700px)').matches ? 54 : 105;
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const star = document.createElement('i');
      star.className = 'star';
      star.style.left = `${Math.random() * 100}%`;
      star.style.top = `${Math.random() * 100}%`;
      star.style.setProperty('--opacity', `${.18 + Math.random() * .58}`);
      star.style.setProperty('--duration', `${2.5 + Math.random() * 5}s`);
      fragment.appendChild(star);
    }
    starHost.appendChild(fragment);
  }

  // Pause decorative strips offscreen and when the tab is hidden.
  const marquees = [...document.querySelectorAll('.marquee, .expertise-orbit'), starHost];
  const visibleMarquees = new Set();
  function updateMarquees() {
    marquees.forEach(element => element.classList.toggle('is-paused',
      document.hidden || !visibleMarquees.has(element)));
  }
  const marqueeObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) visibleMarquees.add(entry.target);
      else visibleMarquees.delete(entry.target);
    });
    updateMarquees();
  });
  marquees.forEach(element => { element.classList.add('is-paused'); marqueeObserver.observe(element); });
  document.addEventListener('visibilitychange', updateMarquees);

  document.getElementById('yearNow').textContent = new Date().getFullYear();
});
