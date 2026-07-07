'use strict';

document.addEventListener('DOMContentLoaded', () => {

  // ==========================================
  // TYPEWRITER EFFECT
  // ==========================================
  (function typewriter() {
    const el = document.getElementById('typewriter');
    if (!el) return;

    const roles = [
      'Flutter Developer',
      'Supabase Developer',
      'Web Developer',
    ];

    let roleIndex = 0;
    let charIndex = 0;
    let isDeleting = false;

    function tick() {
      const currentRole = roles[roleIndex];

      if (isDeleting) {
        el.textContent = currentRole.substring(0, charIndex - 1);
        charIndex--;
      } else {
        el.textContent = currentRole.substring(0, charIndex + 1);
        charIndex++;
      }

      if (!isDeleting && charIndex === currentRole.length) {
        isDeleting = true;
        setTimeout(tick, 2000);
        return;
      }

      if (isDeleting && charIndex === 0) {
        isDeleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        setTimeout(tick, 500);
        return;
      }

      const speed = isDeleting ? 40 : 80;
      setTimeout(tick, speed);
    }

    tick();
  })();

  // ==========================================
  // SCROLLSPY NAV
  // ==========================================
  (function scrollspy() {
    const links = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('section[id]');

    function updateActive() {
      const scrollPos = window.scrollY + 120;

      // If the page is scrolled (at or near) all the way to the bottom,
      // force the last section active. A fixed "+120" look-ahead offset
      // can never reach a short final section's top when there isn't
      // enough room left below it to scroll further - without this,
      // the nav can get stuck on the second-to-last section forever.
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;

      let current = '';

      if (atBottom && sections.length) {
        current = sections[sections.length - 1].getAttribute('id');
      } else {
        for (let i = 0; i < sections.length; i++) {
          const top = sections[i].offsetTop;
          const nextTop = sections[i + 1] ? sections[i + 1].offsetTop : Infinity;
          if (scrollPos >= top && scrollPos < nextTop) {
            current = sections[i].getAttribute('id');
            break;
          }
        }
      }

      links.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
      });
    }

    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive, { passive: true });
    updateActive();
  })();

  // ==========================================
  // NAV SCROLL EFFECT
  // ==========================================
  (function navScroll() {
    const nav = document.getElementById('navbar');

    function updateNav() {
      nav.classList.toggle('scrolled', window.scrollY > 50);
    }

    window.addEventListener('scroll', updateNav, { passive: true });
    updateNav();
  })();

  // ==========================================
  // MOBILE NAV TOGGLE
  // ==========================================
  (function mobileNav() {
    const burger = document.getElementById('burger');
    const navLinks = document.getElementById('navLinks');
    const links = navLinks.querySelectorAll('.nav-link');

    if (!burger || !navLinks) return;

    burger.addEventListener('change', () => {
      navLinks.classList.toggle('open', burger.checked);
    });

    links.forEach(link => {
      link.addEventListener('click', () => {
        burger.checked = false;
        navLinks.classList.remove('open');
      });
    });
  })();

  // ==========================================
  // SMOOTH SCROLL
  // ==========================================
  (function smoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', e => {
        const target = document.querySelector(anchor.getAttribute('href'));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  })();

  // ==========================================
  // PROJECT TABS
  // ==========================================
  (function projectTabs() {
    const tabs = document.querySelectorAll('.project-tab');
    const contents = document.querySelectorAll('.project-tab-content');

    if (!tabs.length) return;

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-tab');

        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        contents.forEach(c => c.classList.remove('active'));
        document.getElementById(`tab-${target}`)?.classList.add('active');

        if (target === 'app') {
          document.dispatchEvent(new Event('appTabActive'));
        }
      });
    });
  })();

  // ==========================================
  // APP PAGES SLIDER (switches between Application 1 / 2 / 3)
  // ==========================================
  (function appPagesSlider() {
    const track = document.getElementById('appPagesTrack');
    const dots = document.querySelectorAll('.app-page-dot');
    const prevBtn = document.getElementById('appPagePrev');
    const nextBtn = document.getElementById('appPageNext');
    if (!track || !dots.length) return;

    let currentPage = 0;
    const totalPages = dots.length;
    const pages = track.querySelectorAll('.app-page');
    const wrapper = document.querySelector('.app-pages-wrapper');

    function syncWrapperHeight() {
      if (!wrapper || !pages[currentPage]) return;
      // Only the active page should determine the visible container height.
      // Without this, the tallest of the 3 pages (even off-screen ones)
      // stretches the whole Project section, throwing off scrollspy.
      wrapper.style.height = `${pages[currentPage].offsetHeight}px`;
    }

    function updateNavButtons() {
      if (prevBtn) {
        if (currentPage === 0) {
          prevBtn.classList.add('hidden');
        } else {
          prevBtn.classList.remove('hidden');
        }
      }
      if (nextBtn) {
        if (currentPage === totalPages - 1) {
          nextBtn.classList.add('hidden');
        } else {
          nextBtn.classList.remove('hidden');
        }
      }
    }

    function goToPage(index) {
      if (index < 0 || index >= totalPages) return;
      currentPage = index;
      track.style.transform = `translateX(-${currentPage * (100 / totalPages)}%)`;
      dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === currentPage);
      });
      updateNavButtons();
      syncWrapperHeight();
      // Let layout/scrollspy re-check after the height/transform settle.
      window.dispatchEvent(new Event('scroll'));
    }

    // Re-sync on resize since page heights change across breakpoints.
    // (Also doubles as the hook the per-app image carousel below uses
    // to request a re-measure when a slide's caption changes height.)
    window.addEventListener('resize', syncWrapperHeight);

    dots.forEach(dot => {
      dot.addEventListener('click', () => {
        goToPage(parseInt(dot.dataset.page));
      });
    });

    if (prevBtn) prevBtn.addEventListener('click', () => goToPage(currentPage - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goToPage(currentPage + 1));

    // Re-init when tab becomes active
    document.addEventListener('appTabActive', () => {
      goToPage(currentPage);
    });

    // Touch swipe support
    let touchStartX = 0;
    let touchEndX = 0;

    if (wrapper) {
      wrapper.addEventListener('touchstart', e => {
        touchStartX = e.changedTouches[0].screenX;
      }, { passive: true });

      wrapper.addEventListener('touchend', e => {
        touchEndX = e.changedTouches[0].screenX;
        const diff = touchStartX - touchEndX;
        if (Math.abs(diff) > 50) {
          if (diff > 0) goToPage(currentPage + 1);
          else goToPage(currentPage - 1);
        }
      }, { passive: true });

      // Mouse drag swipe for desktop
      let mouseDown = false;
      let mouseStartX = 0;

      wrapper.addEventListener('mousedown', e => {
        mouseDown = true;
        mouseStartX = e.clientX;
        wrapper.style.cursor = 'grabbing';
      });

      wrapper.addEventListener('mousemove', e => {
        if (mouseDown) e.preventDefault();
      });

      wrapper.addEventListener('mouseup', e => {
        if (!mouseDown) return;
        mouseDown = false;
        wrapper.style.cursor = 'grab';
        const diff = mouseStartX - e.clientX;
        if (Math.abs(diff) > 50) {
          if (diff > 0) goToPage(currentPage + 1);
          else goToPage(currentPage - 1);
        }
      });

      wrapper.addEventListener('mouseleave', () => {
        mouseDown = false;
        wrapper.style.cursor = 'grab';
      });
    }

    goToPage(0);
  })();

  // ==========================================
  // APP CAROUSELS (screenshots inside each app page)
  // ==========================================
  (function appCarousels() {
    const carouselConfigs = {
      app1: {
        imgId: 'appImage1',
        dotsId: 'carouselDots1',
        descId: 'carouselDesc1',
        screenId: 'appScreen1',
        slides: [
          { src: 'assets/16.jpg', label: 'Loading screen for the scheduling app' },
          { src: 'assets/17.jpg', label: 'Login screen for teachers and admin access' },
          { src: 'assets/18.jpg', label: 'Teacher dashboard showing today\'s classes and conflict alerts' },
          { src: 'assets/19.jpg', label: 'Rooms screen displaying available rooms by floor' },
          { src: 'assets/20.jpg', label: 'Subjects screen listing all assigned subjects' },
          { src: 'assets/21.jpg', label: 'Full weekly schedule view for the teacher' },
          { src: 'assets/22.jpg', label: 'Teacher profile screen' },
          { src: 'assets/23.jpg', label: 'Notifications for conflicts and schedule updates' },
          { src: 'assets/24.jpg', label: 'Messaging feature to communicate with admin about conflicts and requests' },
        ],
      },
      app2: {
        imgId: 'appImage2',
        dotsId: 'carouselDots2',
        descId: 'carouselDesc2',
        screenId: 'appScreen2',
        slides: [
          { src: 'assets/1.jpg', label: 'Splash screen with a personalized profile picture' },
          { src: 'assets/2.jpg', label: 'Home dashboard providing a quick overview of finances' },
          { src: 'assets/3.jpg', label: 'Expense dashboard for tracking spending by category' },
          { src: 'assets/9.jpg', label: 'Add new expenses that appear on both dashboards' },
          { src: 'assets/8.jpg', label: 'Journal dashboard listing daily entries' },
          { src: 'assets/7.jpg', label: 'Auto-generated mood analysis from journal entries' },
          { src: 'assets/11.jpg', label: 'Calendar view showing expenses and journal entries' },
          { src: 'assets/5.jpg', label: 'Profile settings for dark mode and monthly budget' },
          { src: 'assets/6.jpg', label: 'Dark mode view of the application' },
          { src: 'assets/10.jpg', label: 'Notification shown when the monthly spending limit is reached' },
        ],
      },
      app3: {
        imgId: 'appImage3',
        dotsId: 'carouselDots3',
        descId: 'carouselDesc3',
        screenId: 'appScreen3',
        slides: [
          { src: 'assets/12.jpg', label: 'Dashboard displaying total products, stock status, and product cards' },
          { src: 'assets/13.jpg', label: 'Add new products for hair care, skincare, body care, and more' },
          { src: 'assets/14.jpg', label: 'Checklist view to organize and cross off added products' },
          { src: 'assets/15.jpg', label: 'Restock alerts notifying the user when items need replenishing' },
        ],
      },
    };

    Object.entries(carouselConfigs).forEach(([key, config]) => {
      const img = document.getElementById(config.imgId);
      const dots = document.getElementById(config.dotsId);
      const desc = document.getElementById(config.descId);
      const screen = document.getElementById(config.screenId);
      const prevBtn = document.querySelector(`.carousel-prev[data-carousel="${key}"]`);
      const nextBtn = document.querySelector(`.carousel-next[data-carousel="${key}"]`);

      if (!img || !dots || !desc) return;

      let current = 0;

      function renderDots() {
        dots.innerHTML = '';
        config.slides.forEach((_, i) => {
          const dot = document.createElement('button');
          dot.className = `carousel-dot${i === current ? ' active' : ''}`;
          dot.setAttribute('aria-label', `Slide ${i + 1}`);
          dot.addEventListener('click', () => goTo(i));
          dots.appendChild(dot);
        });
      }

      function updateSlide() {
        const slide = config.slides[current];
        img.style.opacity = '0';
        desc.classList.add('fade');

        setTimeout(() => {
          img.src = slide.src;
          img.alt = slide.label;
          img.style.opacity = '1';
        }, 150);

        setTimeout(() => {
          desc.textContent = slide.label;
          desc.classList.remove('fade');
          // Captions vary in length, so the page's rendered height can
          // change between slides even though we're not switching
          // Application 1/2/3. Reuse the page-slider's resize hook so
          // the wrapper's fixed height (and scrollspy) stay accurate
          // instead of clipping a longer caption via overflow:hidden.
          window.dispatchEvent(new Event('resize'));
        }, 200);

        renderDots();
      }

      function goTo(index) {
        if (index < 0 || index >= config.slides.length) return;
        current = index;
        updateSlide();
      }

      function next() {
        goTo((current + 1) % config.slides.length);
      }

      function prev() {
        goTo((current - 1 + config.slides.length) % config.slides.length);
      }

      if (prevBtn) prevBtn.addEventListener('click', prev);
      if (nextBtn) nextBtn.addEventListener('click', next);

      // Touch swipe
      let touchStartX = 0;
      let touchEndX = 0;

      if (screen) {
        screen.addEventListener('touchstart', e => {
          touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });

        screen.addEventListener('touchend', e => {
          touchEndX = e.changedTouches[0].screenX;
          const diff = touchStartX - touchEndX;
          if (Math.abs(diff) > 40) {
            if (diff > 0) next();
            else prev();
          }
        }, { passive: true });

        // Mouse swipe for desktop
        let mouseDown = false;
        let mouseStartX = 0;

        screen.addEventListener('mousedown', e => {
          mouseDown = true;
          mouseStartX = e.screenX;
        });

        screen.addEventListener('mousemove', e => {
          if (mouseDown) e.preventDefault();
        });

        screen.addEventListener('mouseup', e => {
          if (!mouseDown) return;
          mouseDown = false;
          const diff = mouseStartX - e.screenX;
          if (Math.abs(diff) > 40) {
            if (diff > 0) next();
            else prev();
          }
        });

        screen.addEventListener('mouseleave', () => {
          mouseDown = false;
        });
      }

      // Keyboard
      document.addEventListener('keydown', e => {
        const tabApp = document.getElementById('tab-app');
        if (!tabApp || !tabApp.classList.contains('active')) return;
        if (e.key === 'ArrowLeft') prev();
        if (e.key === 'ArrowRight') next();
      });

      // Init
      goTo(0);
    });
  })();

  // ==========================================
  // SCROLL REVEAL (Intersection Observer)
  // ==========================================
  (function scrollReveal() {
    const reveals = document.querySelectorAll('.reveal');

    if (!reveals.length) return;

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    reveals.forEach(el => observer.observe(el));
  })();

});