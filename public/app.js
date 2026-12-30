// Chroma-Ator Luxury Power Systems - Application Core
(function () {
  const LOCAL_PRODUCT_PHOTOS = {
    'gas-generators': '/images/gas-generator-set.jpg',
    'gas-engines': '/images/gas-engine.jpg',
    'dual-fuel-systems': '/images/dual-fuel-engine.jpg',
    'composite-dispensing-units': '/images/cdu-unit.jpg',
    'cng-dispensers': '/images/dispenser-products.jpg',
    'mobile-refuelling-units': '/images/mobile-cng-truck.jpg'
  };

  // Alternate product photo used on the home page where a different crop works better.
  const HOME_PRODUCT_PHOTOS = {
    'cng-dispensers': '/images/dispenser-home.jpg'
  };

  const STUDIO_360_UNITS = {
    generator: {
      label: 'Gas Generator',
      name: 'Chroma-Ator Gas Generator',
      spec: '5 kVA – 20 MW • CNG / PNG / Bio-Gas',
      image: '/images/360-generator.jpg',
      alt: 'Chroma-Ator gas generator set'
    },
    engine: {
      label: 'Gas Engine',
      name: 'Chroma-Ator Gas Engine',
      spec: 'CPCB Approved • CNG / PNG / Bio-Gas',
      image: '/images/360-engine.jpg',
      alt: 'Chroma-Ator gas engine'
    },
    dfs: {
      label: 'Dual-Fuel System',
      name: 'Chroma-Ator Dual-Fuel System',
      spec: 'Up to 70% diesel saving • No engine modification',
      image: '/images/360-dfs.jpg',
      alt: 'Chroma-Ator dual-fuel system'
    },
    cdu: {
      label: 'Composite Dispensing Unit',
      name: 'Chroma-Ator Composite Dispensing Unit (CDU)',
      spec: 'PESO Approved • Storage, booster and dispenser in one',
      image: '/images/360-cdu.jpg',
      alt: 'Chroma-Ator composite dispensing unit'
    },
    mru: {
      label: 'Mobile Refuelling Unit',
      name: 'Chroma-Ator Mobile Refuelling Unit (MRU)',
      spec: 'PESO Approved • Around 2,000 kg gas payload',
      image: '/images/360-mru.jpg',
      alt: 'Chroma-Ator mobile refuelling unit'
    }
  };

  const STUDIO_360_BY_PRODUCT = {
    'gas-generators': 'generator',
    'gas-engines': 'engine',
    'dual-fuel-systems': 'dfs',
    'composite-dispensing-units': 'cdu',
    'mobile-refuelling-units': 'mru'
  };

  const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  const STUDIO_360_STATE = {
    unit: 'generator',
    spinning: !REDUCED_MOTION
  };

  function has360Photo(slug) {
    return Boolean(STUDIO_360_BY_PRODUCT[slug]);
  }

  function withLocalProductPhotos(products) {
    return products.map(product => {
      const image = LOCAL_PRODUCT_PHOTOS[product.slug] || product.image;
      return {
        ...product,
        image,
        homeImage: HOME_PRODUCT_PHOTOS[product.slug] || image
      };
    });
  }

  const STATE = {
    route: 'home',
    products: [],
    selectedProduct: null,
    productCategory: 'all',
    catalogProduct: null,
    catalogPage: 0,
    catalogOpen: false,
  };

  // DOM Elements
  const appContainer = document.getElementById('app-main') || document.getElementById('app-root') || document.body;
  let scrollRevealObserver = null;

  function setupScrollReveals() {
    const revealTargets = [
      ...appContainer.querySelectorAll('section, h1, h2, h3, h4, .glass-panel, .industry-sector-card, .motion-card, .journey-list'),
      ...document.querySelectorAll('#site-footer, #site-footer .footer__grid > div, #site-footer .footer__bottom')
    ];

    if (!('IntersectionObserver' in window)) {
      revealTargets.forEach(element => element.classList.add('reveal-on-scroll', 'is-visible'));
      return;
    }

    scrollRevealObserver?.disconnect();
    scrollRevealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          scrollRevealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -36px 0px' });

    revealTargets.forEach(element => {
      element.classList.add('reveal-on-scroll');
      scrollRevealObserver.observe(element);
    });
  }

  // Founder message heading: types itself out character by character the first
  // time it scrolls into view. Words are wrapped so the text never breaks in the
  // middle of a word, and every character keeps its final position from the
  // start, so the heading does not jump around while it prints.
  function setupFounderTyping() {
    const heading = appContainer.querySelector('[data-founder-typing]');
    if (!heading) return;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const text = (heading.dataset.founderTyping || heading.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return;

    heading.classList.add('founder-typing');
    heading.setAttribute('aria-label', text);
    heading.textContent = '';

    const chars = [];
    const words = text.split(' ');
    words.forEach((word, wordIndex) => {
      const wordSpan = document.createElement('span');
      wordSpan.className = 'founder-typing__word';
      wordSpan.setAttribute('aria-hidden', 'true');
      Array.from(word).forEach(letter => {
        const charSpan = document.createElement('span');
        charSpan.className = 'founder-typing__char';
        charSpan.textContent = letter;
        wordSpan.appendChild(charSpan);
        chars.push(charSpan);
      });
      heading.appendChild(wordSpan);
      if (wordIndex < words.length - 1) heading.appendChild(document.createTextNode(' '));
    });

    const caret = document.createElement('span');
    caret.className = 'founder-typing__caret';
    caret.setAttribute('aria-hidden', 'true');
    heading.appendChild(caret);

    const startTyping = () => {
      let index = 0;
      const step = () => {
        if (index >= chars.length) {
          heading.classList.add('is-complete');
          return;
        }
        const char = chars[index++];
        char.classList.add('is-typed');
        char.after(caret);
        // Slightly longer beats after punctuation make it read like real typing.
        const pause = /[.,!?;:—–]/.test(char.textContent) ? 180 : 34;
        window.setTimeout(step, pause);
      };

      // Let the card's own reveal animation settle before typing starts.
      window.setTimeout(step, 220);
    };

    if (!('IntersectionObserver' in window)) {
      startTyping();
      return;
    }

    let started = false;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting || started) return;
        started = true;
        observer.disconnect();
        startTyping();
      });
    }, { threshold: 0.2 });
    observer.observe(heading);
  }

  // ================= STAT COUNTERS =================
  // Any element with data-count-to counts up from zero the first time it
  // scrolls into view. Markup keeps the final value, so with reduced motion
  // or no JavaScript the real numbers are shown immediately.
  let statCounterObserver = null;

  function setupStatCounters() {
    if (statCounterObserver) {
      statCounterObserver.disconnect();
      statCounterObserver = null;
    }

    const elements = [...appContainer.querySelectorAll('[data-count-to]')];
    if (!elements.length) return;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !('IntersectionObserver' in window) || typeof window.requestAnimationFrame !== 'function') return;

    const formatValue = (el, value) => {
      const rounded = Math.round(value);
      const number = el.dataset.countGroup === 'true' ? rounded.toLocaleString('en-US') : String(rounded);
      return `${el.dataset.countPrefix || ''}${number}${el.dataset.countSuffix || ''}`;
    };

    const animate = (el) => {
      const target = Number(el.dataset.countTo);
      if (!Number.isFinite(target)) return;

      const duration = Math.max(500, parseInt(el.dataset.countDuration || '1400', 10) || 1400);
      const finalText = el.textContent.trim();
      // Hold the final width so counting digits never nudge neighbouring stats.
      const finalWidth = el.getBoundingClientRect().width;
      if (finalWidth > 0) el.style.minWidth = `${finalWidth}px`;

      const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
      const start = window.performance.now();
      const tick = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        if (progress >= 1) {
          el.textContent = finalText;
          return;
        }
        el.textContent = formatValue(el, target * easeOutCubic(progress));
        window.requestAnimationFrame(tick);
      };

      el.textContent = formatValue(el, 0);
      window.requestAnimationFrame(tick);
    };

    statCounterObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        statCounterObserver.unobserve(entry.target);
        animate(entry.target);
      });
    }, { threshold: 0.4 });

    elements.forEach(el => statCounterObserver.observe(el));
  }

  // ================= ROUTE TRANSITIONS =================
  let hasRenderedRoute = false;
  let routeTransitionTimer = 0;
  let routeTransitionHandler = null;

  function playRouteTransition() {
    if (!hasRenderedRoute) {
      hasRenderedRoute = true;
      return;
    }

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    if (routeTransitionHandler) {
      appContainer.removeEventListener('animationend', routeTransitionHandler);
      routeTransitionHandler = null;
    }
    window.clearTimeout(routeTransitionTimer);
    appContainer.classList.remove('route-transition');
    // Force a reflow so the animation restarts on every route change.
    void appContainer.offsetWidth;
    appContainer.classList.add('route-transition');

    const finish = () => {
      window.clearTimeout(routeTransitionTimer);
      if (routeTransitionHandler) {
        appContainer.removeEventListener('animationend', routeTransitionHandler);
        routeTransitionHandler = null;
      }
      appContainer.classList.remove('route-transition');
    };
    routeTransitionHandler = (event) => {
      if (event.target === appContainer && event.animationName === 'route-enter') finish();
    };
    appContainer.addEventListener('animationend', routeTransitionHandler);
    routeTransitionTimer = window.setTimeout(finish, 480);
  }

  // ================= SCROLL PROGRESS BAR =================
  let scrollProgressFrame = 0;

  function updateScrollProgress() {
    scrollProgressFrame = 0;
    const bar = document.getElementById('scroll-progress-bar');
    if (!bar) return;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    bar.style.transform = `scaleX(${progress.toFixed(4)})`;
  }

  function queueScrollProgress() {
    if (scrollProgressFrame) return;
    scrollProgressFrame = window.requestAnimationFrame(updateScrollProgress);
  }

  function setupScrollProgress() {
    if (!document.getElementById('scroll-progress-bar')) return;
    window.addEventListener('scroll', queueScrollProgress, { passive: true });
    window.addEventListener('resize', queueScrollProgress);
    if ('ResizeObserver' in window) {
      new ResizeObserver(queueScrollProgress).observe(document.body);
    }
    updateScrollProgress();
  }

  // ================= SECTION DOT NAVIGATION =================
  const SECTION_DOTS = {
    about: [
      { target: 'about-company', label: 'Overview' },
      { target: 'about-founder', label: 'Founder' },
      { target: 'about-journey', label: 'Journey' },
      { target: 'factory', label: 'Facility' },
      { target: 'about-why', label: 'Why Chroma-Ator' },
      { target: 'about-purpose', label: 'Purpose' },
    ],
    international: [
      { target: 'intl-about', label: 'About' },
      { target: 'intl-who', label: 'Network' },
      { target: 'intl-products', label: 'Products' },
      { target: 'intl-presence', label: 'Presence' },
      { target: 'intl-globe', label: 'Global Reach' },
      { target: 'intl-markets', label: 'Industries' },
      { target: 'intl-partners', label: 'Partnership' },
      { target: 'intl-contact', label: 'Contact' },
    ],
  };
  let sectionDotsCleanup = null;

  function setupSectionDots(route) {
    if (sectionDotsCleanup) {
      sectionDotsCleanup();
      sectionDotsCleanup = null;
    }

    const items = route ? SECTION_DOTS[route] : null;
    if (!items || !items.length) return;

    const targets = items
      .map(item => ({ item, el: document.getElementById(item.target) }))
      .filter(entry => entry.el);
    if (!targets.length) return;

    const rail = document.createElement('nav');
    rail.className = 'section-dots';
    rail.setAttribute('aria-label', route === 'about' ? 'About page sections' : 'International business page sections');
    rail.innerHTML = targets.map(({ item }) => `
      <button type="button" class="section-dots__dot" data-section-target="${item.target}" aria-label="Scroll to ${escapeHtml(item.label)}">
        <span class="section-dots__mark" aria-hidden="true"></span>
        <span class="section-dots__label" aria-hidden="true">${escapeHtml(item.label)}</span>
      </button>
    `).join('');
    document.body.appendChild(rail);

    const buttons = [...rail.querySelectorAll('.section-dots__dot')];
    const prefersReduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const onClick = (event) => {
      const button = event.currentTarget;
      const target = document.getElementById(button.dataset.sectionTarget);
      if (!target) return;
      target.scrollIntoView({ behavior: prefersReduced() ? 'instant' : 'smooth', block: 'start' });
    };
    buttons.forEach(button => button.addEventListener('click', onClick));

    let frame = 0;
    let activeIndex = -2;
    const updateActive = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let index = -1;
      targets.forEach((entry, i) => {
        if (entry.el.getBoundingClientRect().top <= line) index = i;
      });
      if (atBottom) index = targets.length - 1;
      if (index === activeIndex) return;
      activeIndex = index;
      buttons.forEach((button, i) => {
        const active = i === index;
        button.classList.toggle('is-active', active);
        if (active) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
    };
    const queueUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateActive);
    };

    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', queueUpdate);
    updateActive();

    sectionDotsCleanup = () => {
      window.removeEventListener('scroll', queueUpdate);
      window.removeEventListener('resize', queueUpdate);
      if (frame) window.cancelAnimationFrame(frame);
      buttons.forEach(button => button.removeEventListener('click', onClick));
      rail.remove();
    };
  }

  let homeParallaxCleanup = null;

  function setupHomeParallax() {
    if (homeParallaxCleanup) {
      homeParallaxCleanup();
      homeParallaxCleanup = null;
    }

    const targets = [...appContainer.querySelectorAll('[data-parallax]')];
    if (!targets.length) return;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      targets.forEach(el => el.style.setProperty('--parallax-y', '0px'));
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const vh = window.innerHeight || 900;
      const mobileFactor = window.innerWidth < 768 ? 0.45 : 1;

      targets.forEach(el => {
        const speed = parseFloat(el.dataset.parallax || '0') * mobileFactor;
        const mode = el.dataset.parallaxMode || 'center';
        const anchor = el.closest('section') || el.parentElement || el;
        const rect = anchor.getBoundingClientRect();

        if (rect.bottom < -160 || rect.top > vh + 160) return;

        let offset = 0;
        if (mode === 'hero') {
          offset = Math.max(0, -rect.top) * speed;
        } else {
          const sectionCenter = rect.top + rect.height / 2;
          offset = (vh / 2 - sectionCenter) * speed;
        }

        const maxShift = parseFloat(el.dataset.parallaxMax || '120');
        const clamped = Math.max(-maxShift, Math.min(maxShift, offset));
        el.style.setProperty('--parallax-y', `${clamped.toFixed(2)}px`);
      });
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    homeParallaxCleanup = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }

  // Contact Info
  const CONTACT = {
    brand: "Chroma-Ator",
    legalName: "Chroma Power Systems India Private Limited",
    tagline: "Powering a Cleaner, More Efficient Future",
    corporateAddress: "G-85, Preet Vihar, New Delhi - 110092, India",
    corporateMapQuery: "Chroma Power Systems India Private Limited, G-85, Preet Vihar, New Delhi 110092",
    manufacturingAddress: "F-377, RIICO Industrial Growth Centre Extension, Dholpur, Rajasthan, India",
    international: {
      company: "Chroma-Ator International FZ LLC",
      office: "Compass Building - Al Hulaila, Al Hulaila Industrial Zone-FZ, Ras Al Khaimah, United Arab Emirates",
      phones: [
        { label: "UAE", display: "+971 585996045", tel: "+971585996045" },
        { label: "India", display: "+91 9811404342", tel: "+919811404342" }
      ],
      email: "parushi@chroma-ator.com"
    },
    sales: {
      phones: ["+91 9811194542"],
      emails: ["sales@chroma-ator.com"]
    },
    service: {
      phones: ["+91 9350679446"],
      email: "services@chroma-ator.com"
    },
    emails: ["sales@chroma-ator.com", "parushi@chroma-ator.com"],
    phones: ["+91 9811194542", "+91 9350679446", "+971 585996045", "+91 9811404342"],
    linkedin: "https://www.linkedin.com/company/chroma-ator/",
    instagram: "https://www.instagram.com/chromaator"
  };

  const ICON_LINKEDIN = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>`;
  const ICON_INSTAGRAM = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`;

  const contactPhone = phone => `<a href="tel:${String(phone).replace(/[^\d+]/g, '')}">${phone}</a>`;
  const contactEmail = email => `<a href="mailto:${email}">${email}</a>`;

  let PROJECT_CASES = [];
  let INDUSTRY_SECTORS = [];

  const INTERNATIONAL_NODES = [
    { name: 'Dholpur, India  ·  Manufacturing', shortName: 'India', type: 'office', lat: 26.7025, lon: 77.8930 },
    { name: 'Ras Al Khaimah, UAE  ·  International Office', shortName: 'UAE office', type: 'office', lat: 25.7895, lon: 55.9432 },
    { name: 'Toronto, Canada  ·  Customer', shortName: 'Canada', country: 'Canada', type: 'customer', lat: 43.6532, lon: -79.3832 },
    { name: 'Monrovia, Liberia  ·  Customer', shortName: 'Liberia', country: 'Liberia', type: 'customer', lat: 6.3156, lon: -10.8074 },
    { name: 'Brazzaville, Republic of the Congo  ·  Customer', shortName: 'Republic of Congo', country: 'Republic of the Congo', type: 'customer', lat: -4.2634, lon: 15.2429 },
    { name: 'Johannesburg, South Africa  ·  Customer', shortName: 'South Africa', country: 'South Africa', type: 'customer', lat: -26.2041, lon: 28.0473 },
    { name: 'Kampala, Uganda  ·  Customer', shortName: 'Uganda', country: 'Uganda', type: 'customer', lat: 0.3476, lon: 32.5825 },
    { name: 'Dhaka, Bangladesh  ·  Customer', shortName: 'Bangladesh', country: 'Bangladesh', type: 'customer', lat: 23.8103, lon: 90.4125 },
    { name: 'Dubai, UAE  ·  Customer', shortName: 'Dubai customer', country: 'UAE', type: 'customer', lat: 25.2048, lon: 55.2708, screenOffsetX: 7 },
    { name: 'Manila, Philippines  ·  Customer', shortName: 'Philippines', country: 'Philippines', type: 'customer', lat: 14.5995, lon: 120.9842 },
    { name: 'Dar es Salaam, Tanzania  ·  Customer', shortName: 'Tanzania', country: 'Tanzania', type: 'customer', lat: -6.7924, lon: 39.2083 },
    { name: 'Lagos, Nigeria  ·  Customer', shortName: 'Nigeria', country: 'Nigeria', type: 'customer', lat: 6.5244, lon: 3.3792 },
    { name: 'Addis Ababa, Ethiopia  ·  Customer', shortName: 'Ethiopia', country: 'Ethiopia', type: 'customer', lat: 8.9806, lon: 38.7578 },
    { name: 'Tegucigalpa, Honduras  ·  Customer', shortName: 'Honduras', country: 'Honduras', type: 'customer', lat: 14.0723, lon: -87.1921 }
  ];

  const CUSTOMER_COUNTRIES = Array.from(new Set(
    INTERNATIONAL_NODES
      .filter(node => node.type === 'customer')
      .map(node => node.country)
  )).sort((a, b) => a.localeCompare(b));

  // Initialization
  async function init() {
    setupNavEvents();
    setupDropdownEvents();
    setupScrollProgress();
    window.addEventListener('hashchange', handleRouting);

    // Product, industry, and project content is served from MongoDB. Wait for
    // the first fetch so the initial render is complete instead of flashing
    // empty sections.
    await fetchContent();
    handleRouting();
  }

  async function fetchContent() {
    await Promise.allSettled([fetchProducts(), fetchIndustries(), fetchProjects()]);
  }

  async function fetchJson(url, timeoutMs = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  // Fetch product catalog from backend API
  async function fetchProducts() {
    try {
      const data = await fetchJson('/api/products');
      if (data.success && Array.isArray(data.data)) {
        STATE.products = withLocalProductPhotos(data.data);
      }
    } catch (e) {
      console.warn('Product fetch failed:', e);
    }
  }

  async function fetchIndustries() {
    try {
      const data = await fetchJson('/api/industries');
      if (data.success && Array.isArray(data.data)) {
        INDUSTRY_SECTORS = data.data;
      }
    } catch (e) {
      console.warn('Industry fetch failed:', e);
    }
  }

  async function fetchProjects() {
    try {
      const data = await fetchJson('/api/projects');
      if (data.success && Array.isArray(data.data)) {
        PROJECT_CASES = data.data;
      }
    } catch (e) {
      console.warn('Project fetch failed:', e);
    }
  }

  // Setup Navbar & Drawer listeners
  function setupNavEvents() {
    const mobileBtn = document.getElementById('nav-hamburger') || document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('nav-drawer') || document.getElementById('mobile-menu');
    if (mobileBtn && mobileMenu) {
      mobileBtn.onclick = () => {
        mobileMenu.classList.toggle('open');
        mobileMenu.classList.toggle('hidden');
      };
    }

    // Header scroll background effect
    const nav = document.getElementById('site-nav') || document.getElementById('site-header');
    window.addEventListener('scroll', () => {
      if (window.scrollY > 40) {
        if (nav) nav.classList.add('scrolled', 'bg-obsidian/90', 'backdrop-blur-md', 'border-b', 'border-white/10');
      } else {
        if (nav) nav.classList.remove('scrolled', 'bg-obsidian/90', 'backdrop-blur-md', 'border-b', 'border-white/10');
      }
    });
  }

  // Header enquiry dropdown + mobile drawer submenu
  function closeNavDropdowns() {
    const dropdown = document.getElementById('nav-enquiry-dropdown');
    const toggle = document.getElementById('nav-enquiry-toggle');
    if (dropdown) dropdown.classList.remove('is-open');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');

    const drawerGroup = document.getElementById('drawer-enquiry-group');
    const drawerToggle = document.getElementById('drawer-enquiry-toggle');
    if (drawerGroup) drawerGroup.classList.remove('is-open');
    if (drawerToggle) drawerToggle.setAttribute('aria-expanded', 'false');
  }

  function setupDropdownEvents() {
    const dropdown = document.getElementById('nav-enquiry-dropdown');
    const toggle = document.getElementById('nav-enquiry-toggle');

    if (dropdown && toggle) {
      toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(isOpen));
      });

      document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target)) closeNavDropdowns();
      });
    }

    const drawerGroup = document.getElementById('drawer-enquiry-group');
    const drawerToggle = document.getElementById('drawer-enquiry-toggle');
    if (drawerGroup && drawerToggle) {
      drawerToggle.addEventListener('click', () => {
        const isOpen = drawerGroup.classList.toggle('is-open');
        drawerToggle.setAttribute('aria-expanded', String(isOpen));
      });
    }

    const catalogModal = document.getElementById('catalog-modal');
    if (catalogModal) {
      catalogModal.addEventListener('click', (e) => {
        if (e.target === catalogModal) closeCatalog();
      });
    }

    const jobDetailModal = document.getElementById('job-detail-modal');
    if (jobDetailModal) {
      jobDetailModal.addEventListener('click', (e) => {
        if (e.target === jobDetailModal && window.ChromaApp) window.ChromaApp.closeJobDetail();
      });
    }

    const jobModal = document.getElementById('job-modal');
    if (jobModal) {
      jobModal.addEventListener('click', (e) => {
        if (e.target === jobModal && window.ChromaApp) window.ChromaApp.closeJobModal();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeNavDropdowns();
        if (STATE.catalogOpen) closeCatalog();
        const drawer = document.getElementById('nav-drawer');
        if (drawer) drawer.classList.remove('open');
        if (window.ChromaApp && jobDetailModal && jobDetailModal.classList.contains('open')) window.ChromaApp.closeJobDetail();
        if (window.ChromaApp && jobModal && jobModal.classList.contains('open')) window.ChromaApp.closeJobModal();
      }

      if (!STATE.catalogOpen) return;

      if ((e.ctrlKey || e.metaKey) && ['s', 'p', 'u'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
      // Block DevTools shortcuts while catalog is open
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c', 'k'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
      if (e.key === 'F12') { e.preventDefault(); }
      // Block PrintScreen — hide catalog immediately so OS capture gets a blank
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        const viewer = document.getElementById('catalog-viewer');
        const dialog = document.querySelector('.catalog-dialog');
        const target = dialog || viewer;
        if (target) {
          target.style.visibility = 'hidden';
          target.style.opacity = '0';
          requestAnimationFrame(() => requestAnimationFrame(() => {
            setTimeout(() => {
              target.style.visibility = '';
              target.style.opacity = '';
            }, 100);
          }));
        }
      }
    });
  }

  // Router handler
  function handleRouting() {
    const hash = window.location.hash.replace('#', '') || 'home';
    const [route, param] = hash.split('/');

    STATE.route = route;
    if (route !== 'industries') {
      // Jump to the top instantly so the new view fades in from its own start.
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }

    // Close mobile drawer on route change
    const mobileMenu = document.getElementById('nav-drawer') || document.getElementById('mobile-menu');
    if (mobileMenu) {
      mobileMenu.classList.remove('open');
      mobileMenu.classList.add('hidden');
    }

    closeNavDropdowns();

    // Update active nav links
    const activeRoute = route === 'industries' ? 'home' : route;
    document.querySelectorAll('.nav__links a, .nav-link').forEach(link => {
      const target = link.getAttribute('href')?.replace('#', '');
      if (target === activeRoute) {
        link.classList.add('active', 'text-neon-emerald', 'font-semibold');
      } else {
        link.classList.remove('active', 'text-neon-emerald', 'font-semibold');
      }
    });

    renderCurrentView(route, param);
  }

  // Render view router
  function renderCurrentView(route, param) {
    if (!appContainer) return;

    switch (route) {
      case 'home':
        renderHomeView();
        break;
      case 'products':
        renderProductsView();
        break;
      case 'product':
        renderProductsView();
        setupScrollReveals();
    setupHomeParallax();
        if (window.lucide) window.lucide.createIcons();
        setTimeout(() => openCatalog(param), 50);
        break;
      case 'catalogs':
        renderCatalogsView();
        break;
      case 'about':
        renderAboutView();
        setupFounderTyping();
        break;
      case 'international':
        renderInternationalView();
        break;
      case 'industries':
        // Legacy route: Industries now lives on the home page.
        renderHomeView();
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, '', '#home');
        }
        setTimeout(() => {
          document.getElementById('industries')?.scrollIntoView({ behavior: 'instant', block: 'start' });
        }, 150);
        break;
      case 'projects':
        renderProjectsView();
        break;
      case 'careers':
        renderCareersView();
        break;
      case 'support':
        renderSupportView();
        break;
      case 'contact':
        renderContactView();
        break;
      case 'legal':
        renderLegalView();
        break;
      default:
        renderHomeView();
    }

    setupScrollReveals();

    // Refresh Lucide Icons
    if (window.lucide) {
      window.lucide.createIcons();
    }

    playRouteTransition();
    setupStatCounters();
    setupSectionDots(route === 'about' || route === 'international' ? route : null);
    queueScrollProgress();
  }

  // ================= VIEW TEMPLATES =================

  // 1. HOME VIEW
  function renderHomeView() {
    appContainer.innerHTML = `
      <!-- Hero Section -->
      <section class="home-hero relative min-h-[92vh] flex items-center justify-center overflow-hidden pt-24 pb-16 bg-obsidian">
         <!-- Light industrial backdrop with a soft readability wash -->
        <div class="home-hero__bg absolute inset-0 z-0 opacity-25 bg-cover bg-center mix-blend-luminosity"
             data-parallax="0.32" data-parallax-mode="hero" data-parallax-max="180"
             style="background-image: url('/images/home-hero-banner.jpg')"></div>
        <div class="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/75 to-transparent z-0"></div>

         <div class="hero-content container mx-auto px-6 relative z-10 text-left" data-parallax="-0.1" data-parallax-mode="hero" data-parallax-max="70">
          <!-- Status Pill -->
        <div class="home-hero-status inline-flex items-center gap-2.5 px-4 py-1.5 border border-white/10 backdrop-blur-md mb-8">
            <span class="w-2.5 h-2.5 rounded-full bg-neon-emerald shadow-[0_0_10px_#00e676]"></span>
            <span class="text-xs font-mono tracking-wider text-pearl uppercase">Since 1995 • 30+ Years of Engineering</span>
          </div>

          <!-- Main Heading -->
          <h1 class="text-[2.125rem] sm:text-[3rem] md:text-[3.5rem] lg:text-[4.25rem] font-extrabold tracking-tight text-pearl leading-[1.08] mb-6 max-w-5xl">
            Powering a Cleaner.<br />
            <span class="home-hero-highlight">
              More Efficient Future.
            </span>
          </h1>

          <p class="text-lg sm:text-xl text-muted max-w-3xl mb-10 font-normal leading-relaxed">
            Chroma-Ator provides power generation equipment, industrial energy solutions and project-related services for diverse industrial applications. Our business encompasses gas engines and generators, Dual Fuel Systems, Mobile Refuelling Units and other specialised industrial equipment. Through our manufacturing and project capabilities, we work with customers to identify suitable solutions for their operational requirements.
          </p>

          <!-- Action Buttons -->
          <div class="flex flex-wrap items-center justify-start gap-4">
            <a href="#products" class="btn-luxury">
              <i data-lucide="box" class="w-5 h-5"></i>
              <span>Explore Our Products</span>
            </a>
            <a href="#contact" class="btn-luxury-outline text-gold border-gold/40 hover:border-gold hover:text-gold">
              <i data-lucide="mail" class="w-5 h-5"></i>
              <span>Contact Us</span>
            </a>
          </div>
        </div>
      </section>

      <section class="certifications-band py-10">
        <div class="container mx-auto px-6">
          <p class="text-[0.8rem] font-mono uppercase tracking-widest text-muted text-center mb-7">
            Approvals, patents &amp; experience
          </p>
          <div class="flex flex-wrap items-center justify-center gap-x-10 gap-y-5">
            <span class="certification-mark">CPCB Approved Engines</span>
            <span class="certification-mark">PESO Approved CNG Equipment</span>
            <span class="certification-mark">Patented CDU</span>
            <span class="certification-mark">Patent Applied  ·  Dual Fuel &amp; MRU</span>
            <span class="certification-mark">Since 1995</span>
            <span class="certification-mark">~5,000 Generators / Year</span>
          </div>
        </div>
      </section>

      <!-- Marquee Ticker -->
      <div class="border-y border-white/10 bg-forest/40 py-3.5 overflow-hidden">
        <div class="marquee-track">
          <div class="marquee-content font-mono text-xs text-muted uppercase tracking-widest">
            <span class="flex items-center gap-2"><span class="text-neon-emerald">●</span> Gas Generators 5 kVA – 20 MW</span>
            <span class="flex items-center gap-2"><span class="text-gold">●</span> Gas Engines  ·  CPCB Approved</span>
            <span class="flex items-center gap-2"><span class="text-neon-emerald">●</span> Dual Fuel  ·  Up to 70% Diesel Saving</span>
            <span class="flex items-center gap-2"><span class="text-pearl">●</span> World's First Composite Dispensing Unit</span>
            <span class="flex items-center gap-2"><span class="text-neon-emerald">●</span> PESO Approved MRU &amp; CDU</span>
            <span class="flex items-center gap-2"><span class="text-gold">●</span> Exports to Middle East, Southeast Asia, Africa &amp; Europe</span>
          </div>
          <div class="marquee-content font-mono text-xs text-muted uppercase tracking-widest" aria-hidden="true">
            <span class="flex items-center gap-2"><span class="text-neon-emerald">●</span> Gas Generators 5 kVA – 20 MW</span>
            <span class="flex items-center gap-2"><span class="text-gold">●</span> Gas Engines  ·  CPCB Approved</span>
            <span class="flex items-center gap-2"><span class="text-neon-emerald">●</span> Dual Fuel  ·  Up to 70% Diesel Saving</span>
            <span class="flex items-center gap-2"><span class="text-pearl">●</span> World's First Composite Dispensing Unit</span>
            <span class="flex items-center gap-2"><span class="text-neon-emerald">●</span> PESO Approved MRU &amp; CDU</span>
            <span class="flex items-center gap-2"><span class="text-gold">●</span> Exports to Middle East, Southeast Asia, Africa &amp; Europe</span>
          </div>
        </div>
      </div>

      <!-- Featured Products Grid -->
      <section class="home-products-section py-20 bg-obsidian">
        <div class="container mx-auto px-6">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <span class="badge-gold mb-3">Product Range</span>
            <h2 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight">
              Key Capabilities
            </h2>
            <p class="text-muted mt-3 text-base">
              Gas generators, gas engines, dual-fuel systems and CNG refuelling equipment — designed, manufactured and supported by Chroma-Ator.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            ${(STATE.products.slice(0, 6)).map(p => `
              <div class="glass-panel overflow-hidden flex flex-col group">
                <div class="relative h-56 overflow-hidden">
                  <img src="${p.homeImage || p.image}" alt="${p.name}" class="w-full h-full object-contain p-3" loading="lazy" decoding="async" />
                  <span class="absolute top-4 left-4 badge-emerald">${p.group}</span>
                </div>
                <div class="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 class="text-xl font-bold text-pearl group-hover:text-neon-emerald transition-colors">${p.name}</h3>
                    <p class="text-xs font-mono text-gold mt-1">${p.tagline || ''}</p>
                    <p class="text-sm text-muted mt-3 line-clamp-3 leading-relaxed">${p.description}</p>
                  </div>
                  <div class="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
                    <a href="#product/${p.slug}" onclick="event.preventDefault();window.ChromaApp.openCatalog('${p.slug}')" class="product-spec-link text-sm font-semibold text-neon-emerald hover:underline flex items-center gap-1.5">
                      <span>View Specifications</span>
                      <i data-lucide="arrow-right" class="w-4 h-4"></i>
                    </a>
                    <button onclick="window.ChromaApp.openQuoteModal('${p.name}')" class="product-quote-btn text-xs font-mono text-muted hover:text-pearl px-2.5 py-1 rounded bg-white/5 border border-white/10 hover:border-neon-emerald">
                      Quote
                    </button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="text-center mt-12">
            <a href="#products" class="btn-luxury-outline">
              <span>View All Products &amp; Technical Sheets</span>
              <i data-lucide="layers" class="w-4 h-4"></i>
            </a>
          </div>
        </div>
      </section>

      <!-- About Chroma-Ator -->
      <section class="home-about-section relative overflow-hidden py-24">
        <div class="home-about__bg" data-parallax="0.10" data-parallax-max="36" aria-hidden="true"></div>
        <div class="home-about__wash" aria-hidden="true"></div>
        <div class="container mx-auto px-6 relative z-10">
          <div class="max-w-3xl">
            <span class="badge-emerald mb-3">Since 1995</span>
            <h2 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight">
              About Chroma-Ator
            </h2>
            <p class="text-muted mt-6 leading-relaxed">
              With a legacy spanning over three decades, Chroma-Ator has developed its business across power generation, industrial equipment and energy-related applications.
            </p>
            <p class="text-muted mt-4 leading-relaxed">
              Our experience combines product sourcing, manufacturing activities and project-related capabilities, supported by a focus on engineering, quality and long-term customer relationships.
            </p>
            <p class="home-about__lead">
              Discover our journey, capabilities and the people behind Chroma-Ator
            </p>
            <a href="#about" class="btn-luxury mt-8">
              <span>Know More About Us</span>
              <i data-lucide="arrow-right" class="w-4 h-4"></i>
            </a>
          </div>
        </div>
      </section>

      <!-- Why Chroma-Ator -->
      <section class="home-why-section py-20">
        <div class="container mx-auto px-6">
          <div class="max-w-3xl mb-12">
            <span class="about-kicker">Our strengths</span>
            <h2 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight mt-4">Why Chroma-Ator?</h2>
          </div>
          <div class="home-why-grid">
            <article class="home-why-card motion-card" style="--motion-delay:0ms">
              <span>Experience</span>
              <h3>Industry Experience</h3>
              <p>More than three decades of business experience, with our journey beginning in 1995.</p>
            </article>
            <article class="home-why-card motion-card" style="--motion-delay:60ms">
              <span>Portfolio</span>
              <h3>Product &amp; Equipment Expertise</h3>
              <p>A portfolio spanning power generation and industrial equipment.</p>
            </article>
            <article class="home-why-card motion-card" style="--motion-delay:120ms">
              <span>Projects</span>
              <h3>Project Capabilities</h3>
              <p>Experience across relevant supply and project activities.</p>
            </article>
            <article class="home-why-card motion-card" style="--motion-delay:180ms">
              <span>Relationships</span>
              <h3>Customer Relationships</h3>
              <p>A focus on understanding customer requirements and developing long-term business relationships.</p>
            </article>
          </div>
        </div>
      </section>

      ${renderIndustriesSection()}

      ${renderFeaturedProjects()}

      <!-- Global Customer Presence 3D Globe Section -->
      <section class="globe-home-section py-20 bg-obsidian">
        <div class="container mx-auto px-6">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div class="lg:col-span-6">
              <span class="badge-emerald mb-3">Global Customer Network</span>
              <h2 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight mb-4">
                Trusted by Customers Worldwide
              </h2>
              <p class="text-muted leading-relaxed mb-6">
                Our company has customers in the following countries, delivering gas power and energy solutions across international markets. Chroma-Ator International FZ LLC in Dubai supports these relationships and new overseas opportunities.
              </p>
              <ul class="global-customer-pills" aria-label="Countries with Chroma-Ator customers">
                ${CUSTOMER_COUNTRIES.map(country => `<li class="global-customer-pill">${escapeHtml(country)}</li>`).join('')}
              </ul>
              <a href="#international" class="btn-luxury">
                <span>Explore International Business</span>
                <i data-lucide="arrow-right" class="w-4 h-4"></i>
              </a>
            </div>

            <!-- Canvas Globe Display -->
            <div class="lg:col-span-6 flex flex-col items-center justify-center">
              <div class="globe-stage relative w-full max-w-[480px] aspect-square" data-parallax="-0.06" data-parallax-max="36">
                <canvas id="globe-canvas" class="w-full h-full cursor-grab active:cursor-grabbing"></canvas>
                <div class="absolute bottom-2 text-center w-full text-xs font-mono text-muted/70">
                  Interactive 3D Globe • Drag to spin
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      ${renderClientsMarquee()}

      <!-- Request a Quote CTA -->
      <section class="home-cta-section py-20">
        <div class="container mx-auto px-6">
          <div class="text-center max-w-3xl mx-auto">
            <h2 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight">
              Have a Project or Product Requirement?
            </h2>
            <p class="text-muted mt-5 text-base leading-relaxed">
              Share your requirements with our team to discuss suitable products, equipment and potential project solutions.
            </p>
            <button onclick="window.ChromaApp.openQuoteModal()" class="btn-luxury mt-8">
              <span>Request A Quote</span>
              <i data-lucide="arrow-right" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
      </section>
    `;

    // Initialize the globe after its canvas is attached.
    setTimeout(() => {
      if (window.ChromaGlobe) {
        window.ChromaGlobe.init('globe-canvas', {
          nodes: INTERNATIONAL_NODES,
          mode: 'international',
          showLabels: false
        });
      }
    }, 150);
  }

  // 3D product photo studio embedded in the product catalog.
  const STUDIO_360_FACTS = {
    generator: [
      ['Range', '5 kVA – 20 MW'],
      ['Fuels', 'CNG / PNG / Bio-Gas'],
      ['Engine', 'Chroma-Ator / MAN'],
      ['Alternator', 'Stamford / Leroy Somer']
    ],
    engine: [
      ['Approval', 'CPCB Approved'],
      ['Fuels', 'CNG / PNG / Bio-Gas'],
      ['Applications', 'Generators & compressors']
    ],
    dfs: [
      ['Diesel Saving', 'Up to 70%'],
      ['Engine Mods', 'None required'],
      ['Control', 'ECU-based'],
      ['Safety', 'Automatic switching']
    ],
    cdu: [
      ['Models', 'CDU 50-3 / 200-45 / 200-30'],
      ['Compression Ratio', '40:1'],
      ['Input Pressure', '4–250 bar'],
      ['Approval', 'PESO approved']
    ],
    mru: [
      ['Configurations', 'Station / cabinet / cascade truck'],
      ['Payload', 'Around 2,000 kg'],
      ['External Power', 'Not required'],
      ['Approval', 'PESO approved; patented']
    ]
  };

  function render360Facts(unitKey) {
    return (STUDIO_360_FACTS[unitKey] || []).map(([label, value]) => `
      <div class="p-3 bg-white/5 rounded-lg border border-white/5">
        <div class="text-xs font-mono text-muted">${label}</div>
        <div class="text-sm font-mono font-bold text-pearl mt-1">${value}</div>
      </div>
    `).join('');
  }

  function renderRelatedSection() {
    return `
      <section class="about-related py-20">
        <div class="container mx-auto px-6">
          <div class="max-w-3xl mb-12">
            <span class="about-kicker">Relevant products</span>
            <h2 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight mt-4">Related Products &amp; Equipment</h2>
            <p class="text-lg text-muted mt-4 leading-relaxed">Explore our additional range of gas-energy equipment and associated solutions.</p>
          </div>
          <div class="related-grid">
            <article class="related-card motion-card" style="--motion-delay:0ms"><div class="related-card__bg" style="background-image:url('/images/related/related-gas-engines.jpg?v=2')" aria-hidden="true"></div><h3>Gas Engines</h3><p>Engine solutions for gas-powered applications.</p></article>
            <article class="related-card motion-card" style="--motion-delay:60ms"><div class="related-card__bg" style="background-image:url('/images/related/related-compressors.jpg?v=2')" aria-hidden="true"></div><h3>Compressors</h3><p>Motor-driven and engine-driven options.</p></article>
            <article class="related-card motion-card" style="--motion-delay:120ms"><div class="related-card__bg" style="background-image:url('/images/related/related-dispensers.jpg?v=2')" aria-hidden="true"></div><h3>Dispensers</h3><p>Dispensing solutions designed for efficient, reliable and accurate vehicle refuelling at gas stations.</p></article>
            <article class="related-card motion-card" style="--motion-delay:180ms"><div class="related-card__bg" style="background-image:url('/images/related/related-cascades.jpg?v=2')" aria-hidden="true"></div><h3>Cascades</h3><p>High-pressure gas storage solutions.</p></article>
            <article class="related-card motion-card" style="--motion-delay:240ms"><div class="related-card__bg" style="background-image:url('/images/related/related-dcu.jpg?v=2')" aria-hidden="true"></div><h3>DCU – Decompression Unit</h3><p>Gas decompression and pressure reduction equipment.</p></article>
            <article class="related-card motion-card" style="--motion-delay:300ms"><div class="related-card__bg" style="background-image:url('/images/related/related-chromatograph.jpg?v=1')" aria-hidden="true"></div><h3>Gas Chromatograph</h3><p>Online gas composition and quality analysis for accurate, reliable monitoring.</p></article>
            <article class="related-card motion-card" style="--motion-delay:360ms"><div class="related-card__bg" style="background-image:url('/images/related/related-odorizer.jpg?v=1')" aria-hidden="true"></div><h3>Odorizer</h3><p>Automated odorant injection for safe, standards-compliant gas distribution.</p></article>
          </div>
        </div>
      </section>
    `;
  }

  function render360StudioMarkup() {
    const unitKeys = Object.keys(STUDIO_360_UNITS);
    const activeKey = STUDIO_360_UNITS[STUDIO_360_STATE.unit] ? STUDIO_360_STATE.unit : unitKeys[0];
    const active = STUDIO_360_UNITS[activeKey];

    return `
      <section class="products-studio-section py-16" id="product-studio">
        <div class="container mx-auto px-6">
          <div class="flex flex-col md:flex-row items-start md:items-center justify-between mb-8">
            <div>
              <span class="badge-emerald mb-2">3D Product Studio</span>
              <h2 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight">See Every Product in 3D</h2>
              <p class="text-muted mt-2 max-w-2xl text-sm">
                Every unit is a real-time 3D model built from Chroma-Ator equipment geometry — not a photograph. Drag to orbit, tilt with a mouse, or let the unit rotate on its own.
              </p>
            </div>
            <div class="mt-4 md:mt-0 flex flex-wrap gap-3">
              <button type="button" onclick="window.ChromaApp.toggle360Spin()" id="studio-360-toggle" class="btn-luxury-outline">
                <i data-lucide="pause" class="w-4 h-4" id="studio-360-toggle-pause"></i>
                <i data-lucide="play" class="w-4 h-4 hidden" id="studio-360-toggle-play"></i>
                <span id="studio-360-toggle-label">Pause Rotation</span>
              </button>
              <button onclick="window.ChromaApp.openQuoteModal()" class="btn-luxury">
                <i data-lucide="file-text" class="w-4 h-4"></i>
                <span>Quote This Unit</span>
              </button>
            </div>
          </div>

          <div class="glass-panel p-6 studio-360-panel">
            <div class="studio-360-toolbar">
              <div class="studio-360-tabs" role="tablist" aria-label="Select product">
                ${unitKeys.map(key => `
                  <button type="button" role="tab" aria-selected="${key === activeKey}" data-studio-unit="${key}" onclick="window.ChromaApp.switch360Unit('${key}')" class="unit-mode-btn ${key === activeKey ? 'is-active' : ''}">
                    ${STUDIO_360_UNITS[key].label}
                  </button>
                `).join('')}
              </div>
              <div class="studio-360-controls">
                <button type="button" onclick="window.ChromaApp.rotate360(-30)" class="studio-360-arrow" title="Rotate left" aria-label="Rotate left">
                  <i data-lucide="rotate-ccw" class="w-4 h-4"></i>
                </button>
                <button type="button" onclick="window.ChromaApp.rotate360(30)" class="studio-360-arrow" title="Rotate right" aria-label="Rotate right">
                  <i data-lucide="rotate-cw" class="w-4 h-4"></i>
                </button>
              </div>
            </div>

            <div class="product-3d-stage" id="product-3d-stage" role="img" aria-label="${active.name} shown as an interactive 3D model">
              <canvas id="product-3d-canvas" class="product-3d-canvas" data-unit="${activeKey}" data-fallback="${active.image}" data-alt="${active.alt}" data-spin="${STUDIO_360_STATE.spinning}" aria-label="${active.name} interactive 3D model"></canvas>
              <div class="product-3d-load" id="product-3d-loading" aria-hidden="true">
                <span class="product-3d-spinner"></span>
                <span>Building 3D model</span>
              </div>
              <img class="product-3d-fallback" id="product-3d-fallback" src="${active.image}" alt="${active.alt}" loading="lazy" decoding="async" />
              <span class="product-3d-hint">Drag to orbit  ·  double-click to reset</span>
              <span class="product-3d-live"><span class="product-3d-live-dot"></span> Real-time 3D</span>
              <div class="product-3d-caption">
                <div class="text-sm font-mono text-neon-emerald font-bold" id="studio-360-name">${active.name}</div>
                <div class="text-[11px] text-muted font-mono mt-0.5" id="studio-360-spec">${active.spec}</div>
                <div class="product-3d-caption__meta">Interactive geometry  ·  drag to orbit</div>
              </div>
            </div>

            <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10" id="studio-360-facts">
              ${render360Facts(activeKey)}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // Mounts the real-time Three.js model studio. The viewer module may still be
  // loading when the product view renders, so retry briefly until it is ready.
  function start360Studio() {
    const canvas = document.getElementById('product-3d-canvas');
    if (!canvas) return;
    let attempts = 0;

    const boot = () => {
      const node = document.getElementById('product-3d-canvas');
      if (!node) return;
      if (!window.ChromaProduct3D) {
        if (attempts < 50) {
          attempts += 1;
          setTimeout(boot, 100);
        }
        return;
      }
      // Let the stage and its loading state paint before the (one-off) shader
      // compilation pass, so the page never stalls on a blank studio.
      if (attempts === 0) {
        attempts = 1;
        setTimeout(boot, 90);
        return;
      }
      window.ChromaProduct3D.mount({
        canvasId: 'product-3d-canvas',
        unit: STUDIO_360_STATE.unit,
        spin: STUDIO_360_STATE.spinning
      });
    };

    boot();
  }

  function stop360Studio() {
    if (window.ChromaProduct3D) window.ChromaProduct3D.dispose();
  }

  function update360UnitUI(unitKey) {
    const unit = STUDIO_360_UNITS[unitKey];
    if (!unit) return;

    STUDIO_360_STATE.unit = unitKey;

    const canvas = document.getElementById('product-3d-canvas');
    if (canvas) {
      canvas.dataset.unit = unitKey;
      canvas.dataset.fallback = unit.image;
      canvas.dataset.alt = unit.alt;
      canvas.dataset.spin = String(STUDIO_360_STATE.spinning);
      canvas.setAttribute('aria-label', `${unit.name} interactive 3D model`);
    }

    const fallback = document.getElementById('product-3d-fallback');
    if (fallback) {
      fallback.src = unit.image;
      fallback.alt = unit.alt;
    }

    if (window.ChromaProduct3D) {
      window.ChromaProduct3D.mount({
        canvasId: 'product-3d-canvas',
        unit: unitKey,
        spin: STUDIO_360_STATE.spinning
      });
    }

    const stage = document.getElementById('product-3d-stage');
    if (stage) stage.setAttribute('aria-label', `${unit.name} shown as an interactive 3D model`);

    const name = document.getElementById('studio-360-name');
    if (name) name.textContent = unit.name;

    const spec = document.getElementById('studio-360-spec');
    if (spec) spec.textContent = unit.spec;

    const facts = document.getElementById('studio-360-facts');
    if (facts) facts.innerHTML = render360Facts(unitKey);

    document.querySelectorAll('[data-studio-unit]').forEach(btn => {
      const active = btn.dataset.studioUnit === unitKey;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  function update360SpinUI() {
    const toggle = document.getElementById('studio-360-toggle');
    const label = document.getElementById('studio-360-toggle-label');
    const pauseIcon = document.getElementById('studio-360-toggle-pause');
    const playIcon = document.getElementById('studio-360-toggle-play');
    if (label) label.textContent = STUDIO_360_STATE.spinning ? 'Pause Rotation' : 'Play Rotation';
    if (toggle) toggle.setAttribute('aria-pressed', String(!STUDIO_360_STATE.spinning));
    if (pauseIcon) pauseIcon.classList.toggle('hidden', !STUDIO_360_STATE.spinning);
    if (playIcon) playIcon.classList.toggle('hidden', STUDIO_360_STATE.spinning);
  }


  // PRODUCTS CATALOG VIEW
  function renderProductsView() {
    const filtered = STATE.products;

    appContainer.innerHTML = `
      <section class="min-h-screen pt-28 pb-16 bg-obsidian">
        <div class="container mx-auto px-6">
          <div class="text-center max-w-3xl mx-auto mb-12">
            <span class="badge-emerald mb-2">Technical Portfolio</span>
            <h1 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight">
              Products &amp; Solutions
            </h1>
            <p class="text-muted mt-3 text-base">
              Explore Chroma-Ator's range of power generation equipment, industrial systems and specialised solutions.
            </p>
            <p class="text-muted mt-3 text-base">
              Our portfolio includes gas engines and generators, Dual-Fuel Systems, Mobile Refuelling Units and additional industrial equipment. We work with customers to understand their technical and commercial requirements and coordinate suitable project solutions.
            </p>
            <p class="text-muted mt-3 text-base">
              Contact our team to discuss product specifications, availability and application requirements.
            </p>
          </div>

          <!-- Products Grid -->
          ${filtered.length ? '' : '<p class="text-center text-muted py-12">Product catalog is temporarily unavailable. Please try again shortly or contact our team.</p>'}
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            ${filtered.map(p => `
              <div class="glass-panel overflow-hidden flex flex-col group">
                <div class="relative h-60 overflow-hidden">
                  <img src="${p.image}" alt="${p.name}" class="w-full h-full object-contain p-3" loading="lazy" decoding="async" />
                  <span class="absolute top-4 left-4 badge-emerald">${p.group}</span>
                </div>
                <div class="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 class="text-xl font-bold text-pearl group-hover:text-neon-emerald transition-colors">${p.name}</h3>
                    <p class="text-xs font-mono text-gold mt-1">${p.tagline || ''}</p>
                    <p class="text-sm text-muted mt-3 line-clamp-3 leading-relaxed">${p.description}</p>

                    <!-- Fuel Tags -->
                    <div class="flex flex-wrap gap-1.5 mt-4">
                      ${(p.fuels || []).map(f => `<span class="px-2 py-0.5 rounded text-[10px] font-mono bg-white/5 text-muted border border-white/5">${f}</span>`).join('')}
                    </div>
                  </div>
                  <div class="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
                    <a href="#product/${p.slug}" onclick="event.preventDefault();window.ChromaApp.openCatalog('${p.slug}')" class="text-sm font-semibold text-neon-emerald hover:underline flex items-center gap-1.5">
                      <span>Full Technical Sheet</span>
                      <i data-lucide="arrow-right" class="w-4 h-4"></i>
                    </a>
                    <button onclick="window.ChromaApp.openQuoteModal('${p.name}')" class="btn-luxury-outline !px-4 !py-1.5 text-xs">
                      Quote
                    </button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        ${renderRelatedSection()}
      </section>
    `;
  }

  // ================= VIEW-ONLY PRODUCT CATALOG LIBRARY =================

  function catalogRef(product) {
    return String(product.slug || 'catalog').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^CNG-/, '');
  }

  function buildCatalogPages(product) {
    const ref = catalogRef(product);
    const fuels = (product.fuels || []).map(f => `<span class="catalog-chip">${f}</span>`).join('');
    const applications = (product.applications || []).map(a => `<li>${a}</li>`).join('');
    const features = (product.features || []).map(f => `<li>${f}</li>`).join('');

    // Every Chroma-Ator product line is PESO approved. Only the engines also
    // carry CPCB approval, which is called out in the catalog copy.
    const approvalText = product.cpcbApproved ? 'PESO and CPCB Approved' : 'PESO Approved';
    const catalogSpecs = (product.specs || []).map(s => ({ ...s }));
    const approvalPattern = /^(approvals?|certification|emissions approval)$/i;
    const approvalIndex = catalogSpecs.findIndex(s => approvalPattern.test(String(s.label || '').trim()));
    if (approvalIndex >= 0) {
      const originalValue = String(catalogSpecs[approvalIndex].value || '');
      catalogSpecs[approvalIndex] = {
        ...catalogSpecs[approvalIndex],
        label: 'Approval',
        value: approvalText + (/patent/i.test(originalValue) ? '; Patented' : '')
      };
    } else {
      catalogSpecs.push({ label: 'Approval', value: approvalText });
    }

    const specs = catalogSpecs.map(s => `
      <div class="catalog-spec-row">
        <span>${s.label}</span>
        <strong>${s.value}</strong>
      </div>
    `).join('');

    const models = (product.models && product.models.length) ? `
      <section class="catalog-models">
        <h4>Model range</h4>
        <div class="catalog-table-wrap">
          <table class="catalog-table">
            <thead>
              <tr><th>Model</th><th>kVA</th><th>kW</th><th>Cylinders</th><th>Fuel consumption</th></tr>
            </thead>
            <tbody>
              ${product.models.map(m => `
                <tr>
                  <td>${m.code}</td>
                  <td>${m.kva ?? '—'}</td>
                  <td>${m.kw ?? '—'}</td>
                  <td>${m.cylinders ?? '—'}</td>
                  <td>${m.fuelCons || '—'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    ` : '';

    const pageFoot = (pageNumber) => `
      <footer class="catalog-page__foot">
        <span>Chroma Power Systems India Private Limited  ·  ${CONTACT.sales.emails[0]}  ·  ${CONTACT.sales.phones[1] || CONTACT.sales.phones[0]}</span>
        <span>${ref}  ·  Edition 2026</span>
      </footer>
    `;

    const certBadges = `
      <div class="catalog-cert-badges">
        <img src="/images/peso-approved.png" alt="PESO Approved" class="catalog-cert-badge" loading="lazy" decoding="async" draggable="false" />
      </div>`;

    return [
      // 1. Cover
      `
        <div class="catalog-page catalog-page--cover">
          <div class="catalog-cover__brand">
            <span class="catalog-brand">CHROMA<span> · </span>ATOR</span>
          </div>
          ${certBadges}
          <div class="catalog-cover__body">
            <span class="catalog-eyebrow">Product Catalog  ·  ${product.group}</span>
            <h2>${product.name}</h2>
            <p class="catalog-cover__tagline">${product.tagline || ''}</p>
            <span class="catalog-approval">${approvalText}</span>
            <div class="catalog-cover__image">
              <img src="${product.image}" alt="${product.name}" loading="lazy" decoding="async" draggable="false" />
            </div>
            <div class="catalog-cover__meta">
              <span>Catalog Ref: ${ref}</span>
              <span>Edition 2026</span>
            </div>
          </div>
          ${pageFoot(1)}
        </div>
      `,
      // 2. Overview
      `
        <div class="catalog-page">
          ${certBadges}
          <header class="catalog-page__head">
            <span class="catalog-eyebrow">${product.group}</span>
            <h3>Overview &amp; Applications</h3>
          </header>
          <p class="catalog-lead">${product.description || ''}</p>
          <div class="catalog-two-col">
            <section>
              <h4>Supported fuels</h4>
              <div class="catalog-chips">${fuels || '<span class="catalog-chip">Configurable on request</span>'}</div>
            </section>
            <section>
              <h4>Typical applications</h4>
              <ul class="catalog-list">${applications || '<li>Industrial applications on request</li>'}</ul>
            </section>
          </div>
          <div class="catalog-note">Every unit is engineered to order. Contact our application engineering team for site-specific sizing, fuel quality review and compliance guidance.</div>
          ${pageFoot(2)}
        </div>
      `,
      // 3. Specifications
      product.slug === 'composite-dispensing-units' ? `
        <div class="catalog-page">
          ${certBadges}
          <header class="catalog-page__head">
            <span class="catalog-eyebrow">Technical data</span>
            <h3>Engineering Specifications</h3>
          </header>
          <div class="catalog-cdu-models">
            <div class="catalog-cdu-model-col">
              <h4 class="catalog-cdu-model-title">CDU 50-3</h4>
              <p class="catalog-cdu-model-sub">1 × 1 m Footprint</p>
              <div class="catalog-table-wrap">
                <table class="catalog-table">
                  <thead><tr><th>Parameter</th><th>Value</th></tr></thead>
                  <tbody>
                    <tr><td>Medium</td><td>CNG / Natural Gas / Industrial Gases</td></tr>
                    <tr><td>Footprint</td><td>1 × 1 m</td></tr>
                    <tr><td>Compression Ratio</td><td>40:1</td></tr>
                    <tr><td>Drive Air Pressure</td><td>5–8 bar</td></tr>
                    <tr><td>Input Pressure Range</td><td>4–250 bar</td></tr>
                    <tr><td>External Electricity</td><td>Not required</td></tr>
                    <tr><td>Installation</td><td>Plug &amp; Play</td></tr>
                    <tr><td>Ideal For</td><td>Compact installations</td></tr>
                    <tr><td>Approval</td><td>PESO Approved</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div class="catalog-cdu-model-col">
              <h4 class="catalog-cdu-model-title">CDU 200-45</h4>
              <p class="catalog-cdu-model-sub">3 × 1 m Footprint</p>
              <div class="catalog-table-wrap">
                <table class="catalog-table">
                  <thead><tr><th>Parameter</th><th>Value</th></tr></thead>
                  <tbody>
                    <tr><td>Medium</td><td>CNG / Natural Gas / Industrial Gases</td></tr>
                    <tr><td>Footprint</td><td>3 × 1 m</td></tr>
                    <tr><td>Storage Capacity</td><td>Higher — integrated storage</td></tr>
                    <tr><td>Compression Ratio</td><td>40:1</td></tr>
                    <tr><td>Drive Air Pressure</td><td>5–8 bar</td></tr>
                    <tr><td>Input Pressure Range</td><td>4–250 bar</td></tr>
                    <tr><td>Installation</td><td>Easy installation</td></tr>
                    <tr><td>Ideal For</td><td>Commercial fuel stations</td></tr>
                    <tr><td>Approval</td><td>PESO Approved</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          ${pageFoot(3)}
        </div>
      ` : `
        <div class="catalog-page">
          ${certBadges}
          <header class="catalog-page__head">
            <span class="catalog-eyebrow">Technical data</span>
            <h3>Engineering Specifications</h3>
          </header>
          <div class="catalog-specs">${specs || '<p>Detailed specifications are available on request.</p>'}</div>
          ${models}
          ${pageFoot(3)}
        </div>
      `,
      // 4. Features
      `
        <div class="catalog-page">
          ${certBadges}
          <header class="catalog-page__head">
            <span class="catalog-eyebrow">Engineering</span>
            <h3>Key Features</h3>
          </header>
          <ul class="catalog-list catalog-list--two">${features || '<li>Feature list available on request.</li>'}</ul>
          <div class="catalog-note">Catalog content is provided for reference only. Specifications are subject to continuous improvement without notice.</div>
          ${pageFoot(4)}
        </div>
      `,
      // 5. Extra images (optional)
      ...(product.extraImages && product.extraImages.length ? [`
        <div class="catalog-page">
          ${certBadges}
          <header class="catalog-page__head">
            <span class="catalog-eyebrow">Components</span>
            <h3>Product Components</h3>
          </header>
          <div class="catalog-extra-images">
            ${product.extraImages.map(img => `
              <figure class="catalog-extra-img">
                <img src="${img.src}" alt="${img.caption}" loading="lazy" decoding="async" draggable="false" />
                ${img.caption ? `<figcaption>${img.caption}</figcaption>` : ''}
              </figure>
            `).join('')}
          </div>
          ${pageFoot(5)}
        </div>
      `] : [])
    ];
  }

  function renderCatalogsView() {
    appContainer.innerHTML = `
      <section class="min-h-screen pt-28 pb-16 bg-obsidian">
        <div class="container mx-auto px-6">
          <div class="text-center max-w-3xl mx-auto mb-10">
            <span class="badge-emerald mb-2">Catalog Library</span>
            <h1 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight">
              Product Catalogs
            </h1>
            <p class="text-muted mt-3 text-base">
              Browse the technical catalog for every Chroma-Ator product line. Catalogs open in an on-screen viewer and are available for viewing only.
            </p>
          </div>

          <div class="catalog-viewonly-banner">
            <i data-lucide="eye"></i>
            <div>
              <strong>View only.</strong> These catalogs are provided for on-screen reference. Downloading, printing and copying are disabled. Need a copy for a tender? Contact <a href="mailto:sales@chroma-ator.com">sales@chroma-ator.com</a>.
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${STATE.products.map((p, index) => `
              <article class="glass-panel motion-card overflow-hidden flex flex-col group" style="--motion-delay:${index * 50}ms">
                <div class="relative h-48 overflow-hidden">
                  <img src="${p.image}" alt="${p.name}" class="w-full h-full object-contain p-3" loading="lazy" decoding="async" draggable="false" />
                  <span class="absolute top-4 left-4 badge-emerald">${p.group}</span>
                  <span class="absolute top-4 right-4 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-white/80 text-gold border border-gold/40">VIEW ONLY</span>
                </div>
                <div class="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p class="text-[10px] font-mono text-gold uppercase tracking-widest">Catalog ${catalogRef(p)}</p>
                    <h3 class="text-lg font-bold text-pearl mt-1">${p.name}</h3>
                    <p class="text-xs text-muted mt-2 line-clamp-2">${p.short || p.tagline || ''}</p>
                  </div>
                  <div class="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
                    <button type="button" onclick="window.ChromaApp.openCatalog('${p.slug}')" class="text-sm font-semibold text-neon-emerald hover:underline flex items-center gap-1.5">
                      <i data-lucide="book-open" class="w-4 h-4"></i>
                      <span>View Catalog</span>
                    </button>
                    <span class="text-[10px] font-mono text-muted uppercase">No download</span>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function openCatalog(slug) {
    const product = STATE.products.find(p => p.slug === slug);
    if (!product) return;

    STATE.catalogProduct = product;
    STATE.catalogPage = 0;
    STATE.catalogOpen = true;

    const modal = document.getElementById('catalog-modal');
    if (!modal) return;

    modal.classList.add('open', 'active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('catalog-open');

    const title = document.getElementById('catalog-title');
    if (title) title.textContent = product.name;

    const viewer = document.getElementById('catalog-viewer');
    if (viewer) {
      viewer.oncontextmenu = (e) => { e.preventDefault(); return false; };
    }

    // Watermark: timestamp + session marker, unique per open
    const wmText = `CONFIDENTIAL  ·  VIEW ONLY  ·  ${new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}  ·  chroma-ator.com`;
    const wmStyle = document.getElementById('catalog-wm-style') || document.createElement('style');
    wmStyle.id = 'catalog-wm-style';
    wmStyle.textContent = `.catalog-page::after { content: "${wmText.replace(/"/g, "'")}"; }`;
    if (!document.getElementById('catalog-wm-style')) document.head.appendChild(wmStyle);

    renderCatalogPage();
  }

  function closeCatalog() {
    STATE.catalogOpen = false;
    const modal = document.getElementById('catalog-modal');
    if (modal) {
      modal.classList.remove('open', 'active');
      modal.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('catalog-open');
  }

  function renderCatalogPage() {
    const product = STATE.catalogProduct;
    const viewer = document.getElementById('catalog-viewer');
    if (!product || !viewer) return;

    const pages = buildCatalogPages(product);
    viewer.innerHTML = `<div class="catalog-document">${pages.join('')}</div>`;
    viewer.scrollTop = 0;
  }

  // Simple full-screen viewer used when a project has a single photo.
  let lastProjectTrigger = null;
  function openProjectLightbox(src, alt, trigger) {
    lastProjectTrigger = trigger || null;
    let box = document.getElementById('project-lightbox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'project-lightbox';
      box.className = 'photo-lightbox';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', 'Project photo');
      box.innerHTML = `
        <button type="button" class="photo-lightbox__close" aria-label="Close photo" onclick="window.ChromaApp.closeProjectLightbox()">&times;</button>
        <img alt="" />
      `;
      document.body.appendChild(box);
      box.addEventListener('click', (event) => {
        if (event.target === box) closeProjectLightbox();
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeProjectLightbox();
      });
    }
    const image = box.querySelector('img');
    image.src = src;
    image.alt = alt;
    box.classList.add('open');
    document.body.classList.add('photo-lightbox-open');
    const close = box.querySelector('.photo-lightbox__close');
    if (close) close.focus();
  }

  function closeProjectLightbox() {
    const box = document.getElementById('project-lightbox');
    if (!box) return;
    box.classList.remove('open');
    document.body.classList.remove('photo-lightbox-open');
    if (lastProjectTrigger && document.contains(lastProjectTrigger)) {
      lastProjectTrigger.focus({ preventScroll: true });
    }
    lastProjectTrigger = null;
  }

  function renderAboutView() {
    appContainer.innerHTML = `
      <section class="about-company py-20 pt-32" id="about-company">
        <div class="container mx-auto px-6">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div class="lg:col-span-6">
              <span class="eyebrow">About Chroma-Ator</span>
              <h1 class="wix-bold-text text-[2.125rem] sm:text-[3.5rem] font-black tracking-tight leading-tight">
                Three Decades of Innovation. A Legacy of Engineering.
              </h1>
              <p class="text-lg text-muted mt-6 leading-relaxed">
                Chroma-Ator is an engineering and industrial solutions company with a history spanning over three decades. Our business has evolved across power generation, gas engines, industrial equipment and energy-related applications.
              </p>
              <p class="text-lg text-muted mt-4 leading-relaxed">
                We specialise in the design, development and manufacturing of Gas gensets, Dual-fuel systems, Mobile Refuelling Units &amp; Composite Dispensing Units alongside a wider portfolio of industrial equipment and energy related solutions.
              </p>
              <p class="text-lg text-muted mt-4 leading-relaxed">
                Driven by engineering expertise, continuous innovation and commitment to quality, we continue to develop solutions for diverse industrial applications across domestic and international markets.
              </p>
              <div class="flex flex-wrap gap-8 mt-8">
                <div><strong class="about-stat" data-count-to="1995" data-count-duration="1500">1995</strong><span class="about-stat-label">operations began</span></div>
                <div><strong class="about-stat" data-count-to="5000" data-count-group="true" data-count-prefix="~" data-count-duration="1600">~5,000</strong><span class="about-stat-label">generators annual capacity</span></div>
                <div><strong class="about-stat" data-count-to="170" data-count-suffix="+" data-count-duration="1400">170+</strong><span class="about-stat-label">service dealers</span></div>
                <div><strong class="about-stat" data-count-to="200" data-count-prefix="₹" data-count-suffix=" Mn" data-count-duration="1500">₹200 Mn</strong><span class="about-stat-label">turnover</span></div>
              </div>
            </div>
            <div class="lg:col-span-6">
              <figure class="about-company-figure">
                <img class="about-company-image" src="/images/about-oil-gas.jpg" alt="Oil refinery distillation towers and flare stacks at dusk" loading="lazy" decoding="async" />
              </figure>
            </div>
          </div>
        </div>
      </section>

      <section class="about-founder py-20" id="about-founder">
        <div class="container mx-auto px-6">
          <div class="founder-message">
            <figure class="founder-portrait founder-portrait--photo motion-card" style="--motion-delay:80ms">
              <div class="founder-photo-frame">
                <img src="/images/founder-pankaj-saini.jpg" alt="Pankaj Saini, Founder and Managing Director of Chroma-Ator" loading="lazy" decoding="async" />
              </div>
              <figcaption>
                <strong>Mr. Pankaj Saini</strong>
                <span>Founder &amp; Managing Director</span>
              </figcaption>
            </figure>

            <div class="founder-letter motion-card" style="--motion-delay:0ms">
              <span class="about-kicker">A message from our founder</span>
              <h2 data-founder-typing="A Message from Our Founder &amp; Managing Director">A Message from Our Founder &amp; Managing Director</h2>
              <p class="founder-letter__lead">Every successful venture begins with a belief – a belief in possibilities, perseverance and the determination to build something meaningful.</p>
              <p>My professional journey began at the age of 16. Starting early taught me lessons that no classroom alone could offer: the value of hard work, responsibility, discipline and continuous learning. As a first-generation entrepreneur, I have always believed in building through experience, taking challenges as opportunities and moving forward with purpose.</p>
              <p>The vision behind Chroma-Ator was to create an organisation that contributes meaningfully to the power generation and energy sector through engineering, innovation and dependable technology.</p>
              <p>Over the years, our focus has remained on understanding the evolving needs of industries and developing solutions that deliver reliability, efficiency and long-term value. From gas-based power generation and Dual Fuel Systems to mobile refuelling and gas dispensing technologies, we continue to strengthen our capabilities and explore new possibilities.</p>
              <p>I believe that progress comes from constantly challenging ourselves, embracing innovation and building relationships founded on trust and integrity.</p>
              <p>As we move forward, our ambition is to take Chroma-Ator beyond boundaries, expand our international presence and establish ourselves as a trusted name in power generation and gas-energy solutions.</p>
              <p>For us, this is more than a business. It is a commitment to engineering progress and powering possibilities.</p>
              <p class="founder-letter__signoff"><strong>Pankaj Saini</strong><span>Founder &amp; Managing Director, Chroma-Ator</span></p>
            </div>
          </div>
        </div>
      </section>

      <section class="about-journey py-20" id="about-journey">
        <div class="container mx-auto px-6">
          <div class="max-w-3xl mb-12">
            <span class="eyebrow">Our journey</span>
            <h2 class="wix-bold-text text-[1.75rem] sm:text-[2.75rem] font-black tracking-tight mt-3">Three Decades of Innovation. A Legacy of Engineering.</h2>
            <p class="text-lg text-muted mt-4 leading-relaxed">From generator rentals to pioneering indigenous power generation and gas-energy technologies.</p>
          </div>
          <ol class="journey-list">
            <li class="motion-card" style="--motion-delay:0ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>1995  ·  The Beginning</h3><p>Started as a generator rental company, laying the foundation for our journey in power generation.</p></div></li>
            <li class="motion-card" style="--motion-delay:50ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>1995–2008  ·  Diesel Power Generation</h3><p>Expanded our operations in diesel gensets, building industry experience and a strong understanding of power requirements.</p></div></li>
            <li class="motion-card" style="--motion-delay:100ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>2008–2009  ·  India's First Gas Genset</h3><p>Introduced India's first gas genset in collaboration with the CK Birla Group, marking our entry into gas-based power generation.</p></div></li>
            <li class="motion-card" style="--motion-delay:150ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>2011  ·  Gas Engine Manufacturing</h3><p>Expanded into gas engine manufacturing, developing capabilities across different applications and power capacities.</p></div></li>
            <li class="motion-card" style="--motion-delay:200ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>2016  ·  Injector-Based Dual Fuel Technology</h3><p>Introduced India's first injector-based Dual Fuel System, developed through extensive in-house research and engineering.</p></div></li>
            <li class="motion-card" style="--motion-delay:250ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>2018  ·  German Technology Collaboration</h3><p>Established a technology collaboration with Germany for gas engines, strengthening our engineering capabilities.</p></div></li>
            <li class="motion-card" style="--motion-delay:300ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>2019  ·  International Collaboration</h3><p>Entered into a collaboration with Siemens, Spain, for gas engine technology.</p></div></li>
            <li class="motion-card" style="--motion-delay:350ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>2020  ·  India's First 1 MW HCNG Genset</h3><p>Introduced India's first 1 MW Hydrogen-enriched Compressed Natural Gas (HCNG) genset, advancing our work in alternative-fuel power generation.</p></div></li>
            <li class="motion-card" style="--motion-delay:400ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>2021  ·  Independent Module Innovation</h3><p>Introduced an innovative independent module, representing another milestone in our product engineering and technology development.</p></div></li>
            <li class="motion-card" style="--motion-delay:450ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>2022–2023  ·  Indigenous Dispenser Manufacturing</h3><p>Became the first Indian company to manufacture dispensers, according to the company's historical milestone.</p></div></li>
            <li class="motion-card" style="--motion-delay:500ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>2023  ·  Floating Composite Dispensing Unit</h3><p>Developed and introduced an innovative floating Composite Dispensing Unit in Varanasi, demonstrating our ability to engineer solutions for specialised applications.</p></div></li>
            <li class="motion-card" style="--motion-delay:550ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>2023  ·  Recognition for R&amp;D Excellence</h3><p>Received a special award from DRDO for research and development activities.</p></div></li>
            <li class="motion-card" style="--motion-delay:600ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>2024  ·  Compact CNG Technology</h3><p>Advanced compact CNG solutions with an exceptionally small equipment footprint.</p></div></li>
            <li class="motion-card" style="--motion-delay:650ms"><span class="journey-list__marker" aria-hidden="true"></span><div><h3>2025–Present  ·  The Journey Continues</h3><p>Continuing to innovate, strengthen our manufacturing capabilities and expand our presence in the evolving global energy market.</p></div></li>
          </ol>
          <p class="journey-closing">Engineering Tomorrow, Today.</p>
        </div>
      </section>

      <section class="about-factory py-20" id="factory">
        <div class="container mx-auto px-6">
          <div class="max-w-3xl mb-12">
            <span class="about-kicker">Inside our facility</span>
            <h2 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight mt-4">Where Engineering Takes Shape.</h2>
            <p class="text-lg text-muted mt-4 leading-relaxed">Gas gensets, engines and gas-energy equipment are assembled, integrated and prepared for dispatch at our manufacturing facility in India.</p>
          </div>
          <div class="factory-gallery">
            <figure class="factory-shot factory-shot--feature motion-card" style="--motion-delay:0ms">
              <img src="/images/about-factory-exterior.jpg" alt="Chroma-Ator manufacturing facility exterior with company signage" loading="lazy" decoding="async" />
            </figure>
            <figure class="factory-shot factory-shot--feature factory-shot--tall motion-card" style="--motion-delay:80ms">
              <img src="/images/about-factory-interior.jpg" alt="Gas genset assembly floor inside the Chroma-Ator manufacturing facility" loading="lazy" decoding="async" />
            </figure>
          </div>
          <p class="factory-gallery__note">Gas genset assembly and testing bays at our manufacturing facility in India.</p>
          <div class="factory-location">
            <div class="factory-address">
              <span class="about-kicker">Manufacturing unit</span>
              <p class="factory-address__line">${CONTACT.manufacturingAddress}</p>
              <a class="factory-address__link" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(CONTACT.manufacturingAddress)}" target="_blank" rel="noopener noreferrer">
                <i data-lucide="map-pin" class="w-4 h-4"></i>
                <span>Get directions</span>
                <i data-lucide="arrow-up-right" class="w-4 h-4"></i>
              </a>
            </div>
            <figure class="factory-map">
              <iframe
                class="factory-map__frame"
                title="Map showing the Chroma-Ator manufacturing unit in Dholpur, Rajasthan"
                src="https://maps.google.com/maps?q=${encodeURIComponent(CONTACT.manufacturingAddress)}&amp;z=13&amp;output=embed"
                loading="lazy"
                referrerpolicy="no-referrer-when-downgrade"
                allowfullscreen>
              </iframe>
              <figcaption class="factory-map__caption">Dholpur, Rajasthan  ·  India</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <!-- Why section photos: Pexels (free licence) — IDs 12270481, 29224559, 11157440, 16544054,
           3862129, 8961073, 5693845, 8961025 -->
      <section class="about-why py-20" id="about-why">
        <div class="container mx-auto px-6">
          <div class="max-w-3xl mb-12">
            <span class="about-kicker">Why Chroma-Ator?</span>
            <h2 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight mt-4">Experience That Powers Innovation. Engineering That Builds Trust.</h2>
            <p class="text-lg text-muted mt-5 leading-relaxed">With a journey spanning three decades, Chroma-Ator combines engineering experience, indigenous product development and in-house manufacturing to deliver specialised power generation and gas-energy solutions.</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <article class="purpose-item motion-card" style="--motion-delay:0ms"><div class="purpose-item__bg" style="background-image:url('/images/why/why-experience.jpg')" aria-hidden="true"></div><span>Since 1995</span><h3>Three Decades of Industry Experience</h3><p>Established in 1995, our journey spans generator rentals, diesel gensets and advanced gas-energy technologies.</p></article>
            <article class="purpose-item motion-card" style="--motion-delay:60ms"><div class="purpose-item__bg" style="background-image:url('/images/why/why-manufacturing.jpg')" aria-hidden="true"></div><span>Manufacturing</span><h3>In-House Manufacturing</h3><p>Our products are manufactured in-house, allowing us to maintain greater control over production, engineering and quality.</p></article>
            <article class="purpose-item motion-card" style="--motion-delay:120ms"><div class="purpose-item__bg" style="background-image:url('/images/why/why-rnd.jpg')" aria-hidden="true"></div><span>R&amp;D</span><h3>Research &amp; Development</h3><p>We invest in product research, engineering trials and continuous development to create solutions for evolving industry requirements.</p></article>
            <article class="purpose-item motion-card" style="--motion-delay:180ms"><div class="purpose-item__bg" style="background-image:url('/images/why/why-innovation.jpg')" aria-hidden="true"></div><span>Innovation</span><h3>Indigenous Product Innovation</h3><p>From injector-based Dual Fuel Systems to specialised gas dispensing technologies, we focus on developing our own products and engineering capabilities.</p></article>
            <article class="purpose-item motion-card" style="--motion-delay:0ms"><div class="purpose-item__bg" style="background-image:url('/images/why/why-collaboration.jpg')" aria-hidden="true"></div><span>Collaboration</span><h3>Global Technology Collaborations</h3><p>Our technology collaborations with international organisations have helped strengthen our knowledge and capabilities in gas engine technology.</p></article>
            <article class="purpose-item motion-card" style="--motion-delay:60ms"><div class="purpose-item__bg" style="background-image:url('/images/why/why-approvals.jpg')" aria-hidden="true"></div><span>Approvals</span><h3>Regulatory Approvals</h3><p>Our applicable products have received PESO approvals, demonstrating our focus on meeting relevant regulatory and safety requirements.</p></article>
            <article class="purpose-item motion-card" style="--motion-delay:120ms"><div class="purpose-item__bg" style="background-image:url('/images/why/why-portfolio.jpg')" aria-hidden="true"></div><span>Portfolio</span><h3>Diverse Product Portfolio</h3><p>Our capabilities extend across Gas Gensets, DFS, MRU, CDU, Gas Engines, Compressors, Dispensers, Cascades and DCUs.</p></article>
            <article class="purpose-item motion-card" style="--motion-delay:180ms"><div class="purpose-item__bg" style="background-image:url('/images/why/why-projects.jpg')" aria-hidden="true"></div><span>Projects</span><h3>Project-Based Engineering Experience</h3><p>Our experience in tender-based projects and specialised installations reflects our ability to work with diverse technical and project requirements.</p></article>
          </div>
          <aside class="why-closing motion-card">
            <h3>More Than Manufacturing. We Engineer Possibilities.</h3>
            <p>At Chroma-Ator, we believe in developing solutions through experience, engineering knowledge and continuous innovation. Every product represents our commitment to creating technology that serves real-world industrial needs.</p>
          </aside>
        </div>
      </section>

      <section class="about-purpose py-20" id="about-purpose">
        <div class="container mx-auto px-6">
          <div class="max-w-3xl mb-12">
            <span class="about-kicker">What guides us</span>
            <h2 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight mt-4">Engineering for the long run.</h2>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
            <article class="purpose-item motion-card" style="--motion-delay:0ms"><div class="purpose-item__bg" style="background-image:url('/images/vision-sustainable-energy.jpg')" aria-hidden="true"></div><span>Vision</span><h3>Our Vision</h3><p>To develop as a trusted industrial solutions partner across power generation and energy-related sectors.</p></article>
            <article class="purpose-item motion-card" style="--motion-delay:80ms"><div class="purpose-item__bg" style="background-image:url('/images/mission-green-manufacturing.jpg')" aria-hidden="true"></div><span>Mission</span><h3>Our Mission</h3><p>To understand customer requirements and deliver appropriate equipment and project solutions through engineering knowledge, responsible sourcing and business partnerships.</p></article>
            <article class="purpose-item motion-card" style="--motion-delay:160ms"><div class="purpose-item__bg" style="background-image:url('/images/approach-client-partnership.jpg')" aria-hidden="true"></div><span>Values</span><h3>Our Values</h3><p>Integrity, customer commitment, continuous improvement and responsible business practices.</p></article>
          </div>
        </div>
      </section>
    `;
  }

  function renderInternationalView() {
    appContainer.innerHTML = `
      <div class="intl-page">
        <section class="intl-hero" style="background-image:url('/images/intl-partners.jpg')">
          <div class="intl-hero__overlay"></div>
          <div class="container intl-hero__inner">
            <span class="intl-eyebrow">${CONTACT.international.company}</span>
            <h1>Indian Engineering.<br />Global Opportunities.</h1>
            <p class="intl-hero__lead">Taking power generation and gas-energy solutions to international markets.</p>
            <p>Chroma-Ator International FZ LLC is the international business arm of the Chroma-Ator group, with a focus on developing relationships with overseas customers and business partners.</p>
            <p>Building on Chroma-Ator's experience in power generation and industrial equipment, we aim to connect international requirements with suitable products, and project-related opportunities.</p>
            <p>We welcome enquiries from international buyers, importers, EPC contractors, distributors and organisations seeking long-term business collaborations.</p>
            <div class="intl-actions">
              <button type="button" onclick="document.getElementById('intl-products')?.scrollIntoView({ behavior: 'smooth', block: 'start' })" class="btn-luxury">Explore Our Products</button>
              <button type="button" onclick="document.getElementById('intl-partners')?.scrollIntoView({ behavior: 'smooth', block: 'start' })" class="btn-luxury-outline">Become Our Partner</button>
            </div>
          </div>
        </section>

        <section class="intl-about" id="intl-about">
          <div class="intl-about__bg" data-parallax="0.08" data-parallax-max="30" aria-hidden="true"></div>
          <div class="intl-about__wash" aria-hidden="true"></div>
          <div class="container">
            <div class="intl-about__inner">
              <span class="intl-kicker">About our international business</span>
              <h2>Connecting Engineering Capabilities with Global Markets</h2>
              <p>We aim to build connections between industrial requirements and suitable equipment supply opportunities across international markets.</p>
              <p>Through our manufacturing activities and project experiences, we work to understand customer requirements and coordinate suitable solutions across our areas of business.</p>
              <p>From individual equipment enquiries to project-specific requirements and potential distribution partnerships, we are interested in developing mutually beneficial business relationships.</p>
            </div>
          </div>
        </section>

        <section class="intl-who-section" id="intl-who">
          <div class="container">
            <div class="intl-section-head">
              <span class="intl-kicker">Our international network</span>
              <h2>Who We Work With</h2>
            </div>
            <div class="intl-who-grid">
              <article class="intl-who-card">
                <span class="intl-who-icon"><i data-lucide="globe" class="w-5 h-5"></i></span>
                <h3>International Buyers &amp; Importers</h3>
                <p>For organisations looking to source industrial equipment.</p>
              </article>
              <article class="intl-who-card">
                <span class="intl-who-icon"><i data-lucide="hard-hat" class="w-5 h-5"></i></span>
                <h3>EPC Contractors &amp; Project Developers</h3>
                <p>For project-related equipment supply and collaborations.</p>
              </article>
              <article class="intl-who-card">
                <span class="intl-who-icon"><i data-lucide="store" class="w-5 h-5"></i></span>
                <h3>Distributors &amp; Dealers</h3>
                <p>For potential product distribution relationships.</p>
              </article>
              <article class="intl-who-card">
                <span class="intl-who-icon"><i data-lucide="handshake" class="w-5 h-5"></i></span>
                <h3>Industrial Partners</h3>
                <p>For sourcing, supplier and strategic collaborations.</p>
              </article>
            </div>
          </div>
        </section>

        <section class="intl-products" id="intl-products">
          <div class="container">
            <div class="intl-section-head">
              <span class="intl-kicker">Products available for international markets</span>
              <h2>Our Product Portfolio</h2>
              <p>We offer a range of products for international customers, distributors and project requirements.</p>
            </div>
            <h3 class="intl-subhead">Main Products</h3>
            <div class="intl-product-grid">
              <article class="intl-product-card">
                <div class="intl-media intl-media--product"><img src="/images/intl-gas-genset.jpg" alt="Chroma-Ator gas genset" loading="lazy" decoding="async" /></div>
                <div class="intl-product-card__body">
                  <h4>Gas Gensets</h4>
                  <p>Gas-powered generator solutions for industrial, commercial and infrastructure power requirements.</p>
                </div>
              </article>
              <article class="intl-product-card">
                <div class="intl-media intl-media--product"><img src="/images/intl-dfs.jpg" alt="Chroma-Ator dual fuel system" loading="lazy" decoding="async" /></div>
                <div class="intl-product-card__body">
                  <h4>Dual Fuel Systems (DFS)</h4>
                  <p>Systems designed to operate compatible diesel engines using diesel and gaseous fuel simultaneously.</p>
                </div>
              </article>
              <article class="intl-product-card">
                <div class="intl-media intl-media--product"><img src="/images/intl-mru.jpg" alt="Chroma-Ator mobile refuelling unit truck" loading="lazy" decoding="async" /></div>
                <div class="intl-product-card__body">
                  <h4>Mobile Refuelling Units (MRU)</h4>
                  <p>Mobile gas refuelling solutions available in motor-driven and engine-driven configurations.</p>
                </div>
              </article>
              <article class="intl-product-card">
                <div class="intl-media intl-media--product"><img src="/images/cdu-unit.jpg" alt="Chroma-Ator composite dispensing unit" loading="lazy" decoding="async" /></div>
                <div class="intl-product-card__body">
                  <h4>Composite Dispensing Units (CDU)</h4>
                  <p>Composite-based gas dispensing solutions for fixed and specialised applications.</p>
                </div>
              </article>
            </div>
            <div class="intl-additional">
              <h3 class="intl-subhead">Additional Products &amp; Equipment</h3>
              <ul class="intl-tags">
                <li>Gas Engines</li>
                <li>Gas Compressors</li>
                <li>Dispensers</li>
                <li>Dispenser Cascades</li>
                <li>Decompression Units (DCU)</li>
                <li>Gas Chromatograph</li>
                <li>Odorizer</li>
              </ul>
              <p>Contact our team for product specifications, technical documentation, drawings and commercial enquiries.</p>
              <button onclick="window.ChromaApp.openQuoteModal('International Product Enquiry', 'I would like product specifications, technical documentation, drawings or a commercial quotation.', 'international')" class="btn-luxury">Enquire About Products</button>
            </div>
          </div>
        </section>

        <section class="intl-presence" id="intl-presence">
          <div class="container">
            <div class="intl-section-head">
              <span class="intl-kicker">Our international presence</span>
              <h2>A Connected Business Presence in India and Dubai</h2>
            </div>
            <div class="intl-presence-grid">
              <article class="intl-presence-card">
                <div class="intl-media intl-media--presence"><img src="/images/intl-uae.jpg?v=3" alt="Chroma-Ator UAE and Middle East International Business Hub - Dubai Marina skyline" loading="lazy" decoding="async" /></div>
                <div class="intl-presence-card__body">
                  <span>UAE</span>
                  <h3>International Business Office</h3>
                  <p>Chroma-Ator International FZ LLC provides a base for developing international business relationships.</p>
                </div>
              </article>
              <article class="intl-presence-card">
                <div class="intl-media intl-media--presence"><img src="/images/intl-india.jpg?v=3" alt="Chroma-Ator India Manufacturing &amp; Engineering Foundation - India Gate, New Delhi" loading="lazy" decoding="async" /></div>
                <div class="intl-presence-card__body">
                  <span>India</span>
                  <h3>Manufacturing &amp; Engineering</h3>
                  <p>Our Indian business operations support our product, manufacturing and project-related activities.</p>
                </div>
              </article>
            </div>
            <p class="intl-presence__closing">Connecting Indian Manufacturing with International Opportunities.</p>
          </div>
        </section>

        <section class="intl-globe" id="intl-globe">
          <div class="container intl-globe__grid">
            <div class="intl-globe__copy">
              <span class="intl-kicker intl-kicker--light">Global footprint</span>
              <h2>Exploring Opportunities Across Global Markets</h2>
              <p>We are interested in exploring business opportunities across the Middle East, Africa, Asia Pacific and other international markets.</p>
              <p>Our approach is to evaluate each opportunity based on customer requirements, product sustainability, regulatory considerations, logistics and commercial feasibility.</p>
              <ul class="intl-tags intl-tags--dark">
                <li>Middle East</li>
                <li>Africa</li>
                <li>Asia-Pacific</li>
                <li>Other Global Markets</li>
              </ul>
            </div>
            <div class="intl-globe__stage">
              <div class="globe-stage">
                <canvas id="intl-globe-canvas" class="w-full h-full cursor-grab active:cursor-grabbing"></canvas>
                <div class="intl-globe__hint">Interactive 3D Globe • Drag to spin</div>
              </div>
            </div>
          </div>
        </section>

        <section class="intl-markets" id="intl-markets">
          <div class="container">
            <div class="intl-section-head">
              <span class="intl-kicker">Markets &amp; industries</span>
              <h2>Industries We Serve</h2>
            </div>
            <div class="intl-industries">
              <div class="intl-industry-grid">
                <div class="intl-industry-card">
                  <div class="intl-industry-card__bg" style="background-image: url('/images/intl-ind-oil-gas.jpg');" aria-hidden="true"></div>
                  <div class="intl-industry-card__overlay"></div>
                  <div class="intl-industry-card__content">
                    <span class="intl-industry-card__dot"></span>
                    <span class="intl-industry-card__title">Oil &amp; Gas</span>
                  </div>
                </div>
                <div class="intl-industry-card">
                  <div class="intl-industry-card__bg" style="background-image: url('/images/intl-ind-city-gas.jpg');" aria-hidden="true"></div>
                  <div class="intl-industry-card__overlay"></div>
                  <div class="intl-industry-card__content">
                    <span class="intl-industry-card__dot"></span>
                    <span class="intl-industry-card__title">City Gas Distribution</span>
                  </div>
                </div>
                <div class="intl-industry-card">
                  <div class="intl-industry-card__bg" style="background-image: url('/images/intl-ind-power-gen.jpg');" aria-hidden="true"></div>
                  <div class="intl-industry-card__overlay"></div>
                  <div class="intl-industry-card__content">
                    <span class="intl-industry-card__dot"></span>
                    <span class="intl-industry-card__title">Power Generation</span>
                  </div>
                </div>
                <div class="intl-industry-card">
                  <div class="intl-industry-card__bg" style="background-image: url('/images/intl-ind-cng-infra.jpg');" aria-hidden="true"></div>
                  <div class="intl-industry-card__overlay"></div>
                  <div class="intl-industry-card__content">
                    <span class="intl-industry-card__dot"></span>
                    <span class="intl-industry-card__title">CNG Infrastructure</span>
                  </div>
                </div>
                <div class="intl-industry-card">
                  <div class="intl-industry-card__bg" style="background-image: url('/images/intl-ind-manufacturing.jpg');" aria-hidden="true"></div>
                  <div class="intl-industry-card__overlay"></div>
                  <div class="intl-industry-card__content">
                    <span class="intl-industry-card__dot"></span>
                    <span class="intl-industry-card__title">Manufacturing</span>
                  </div>
                </div>
                <div class="intl-industry-card">
                  <div class="intl-industry-card__bg" style="background-image: url('/images/intl-ind-data-centres.jpg');" aria-hidden="true"></div>
                  <div class="intl-industry-card__overlay"></div>
                  <div class="intl-industry-card__content">
                    <span class="intl-industry-card__dot"></span>
                    <span class="intl-industry-card__title">Data Centres</span>
                  </div>
                </div>
                <div class="intl-industry-card">
                  <div class="intl-industry-card__bg" style="background-image: url('/images/intl-ind-transportation.jpg');" aria-hidden="true"></div>
                  <div class="intl-industry-card__overlay"></div>
                  <div class="intl-industry-card__content">
                    <span class="intl-industry-card__dot"></span>
                    <span class="intl-industry-card__title">Transportation</span>
                  </div>
                </div>
                <div class="intl-industry-card">
                  <div class="intl-industry-card__bg" style="background-image: url('/images/intl-ind-infrastructure.jpg');" aria-hidden="true"></div>
                  <div class="intl-industry-card__overlay"></div>
                  <div class="intl-industry-card__content">
                    <span class="intl-industry-card__dot"></span>
                    <span class="intl-industry-card__title">Infrastructure Development</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="intl-partners" id="intl-partners" style="background-image:url('/images/international-hero.jpg')">
          <div class="intl-partners__overlay"></div>
          <div class="container intl-partners__inner">
            <div class="intl-section-head">
              <span class="intl-kicker intl-kicker--light">Become our international partner</span>
              <h2>Let's Build Business Opportunities Together</h2>
              <p>Are you looking for industrial equipment, exploring opportunities or interested in developing a business partnership?</p>
            </div>
            <h3 class="intl-subhead intl-subhead--light">We welcome enquiries from:</h3>
            <div class="intl-partner-grid">
              <div class="intl-partner-card">Distributors &amp; Dealers</div>
              <div class="intl-partner-card">EPC Contractors &amp; Project Developers</div>
              <div class="intl-partner-card">Oil &amp; Gas and Energy Companies</div>
              <div class="intl-partner-card">City Gas Distribution Companies</div>
              <div class="intl-partner-card">Industrial Equipment Suppliers</div>
              <div class="intl-partner-card">Strategic Business &amp; Technology Partners</div>
            </div>
            <p class="intl-partners__note">Connect with Chroma-Ator International FZ LLC to discuss your requirements and explore potential opportunities.</p>
            <div class="intl-actions">
              <button onclick="window.ChromaApp.openQuoteModal('International Partnership', 'I am interested in representing, distributing or sourcing Chroma-Ator products in an international market.', 'international')" class="btn-luxury">Become a Partner</button>
              <button onclick="window.ChromaApp.openQuoteModal('International Business Enquiry', 'I would like to submit an international business enquiry.', 'international')" class="btn-luxury-outline">Submit an International Enquiry</button>
            </div>
          </div>
        </section>

        <section class="intl-contact" id="intl-contact">
          <div class="container intl-contact__grid">
            <div class="intl-contact__copy">
              <span class="intl-kicker intl-kicker--light">Let's connect</span>
              <h2>Have a Product Requirement or a Business Opportunity?</h2>
              <p>Whether you are looking to purchase our products, request a quotation, discuss a project or explore a distribution opportunity, connect with ${CONTACT.international.company}.</p>
              <div class="intl-contact__details">
                <strong>${CONTACT.international.company}</strong>
                <p>International Business Office: ${CONTACT.international.office}</p>
                <p>Manufacturing Unit: ${CONTACT.manufacturingAddress}</p>
                <p class="intl-contact__group-title">Contact our international team</p>
                <p>Mob: ${CONTACT.international.phones.map(p => `${contactPhone(p.display)} (${p.label})`).join('  ·  ')}</p>
                <p>Email: ${contactEmail(CONTACT.international.email)}</p>
              </div>
            </div>
            <form class="intl-form" onsubmit="window.ChromaApp.submitContactForm(event)">
              <input type="hidden" name="type" value="international" />
              <div class="intl-form__row">
                <label>Name *<input type="text" name="name" required /></label>
                <label>Company<input type="text" name="company" /></label>
              </div>
              <div class="intl-form__row">
                <label>Email *<input type="email" name="email" required /></label>
                <label>Phone *<input type="tel" name="phone" required /></label>
              </div>
              <div class="intl-form__row">
                <label>Country / Region<input type="text" name="city" /></label>
                <label>Product Interest
                  <select name="product">
                    <option>Gas Gensets</option>
                    <option>Dual Fuel Systems (DFS)</option>
                    <option>Mobile Refuelling Units (MRU)</option>
                    <option>Composite Dispensing Units (CDU)</option>
                    <option>Gas Engines</option>
                    <option>Gas Compressors</option>
                    <option>Dispensers</option>
                    <option>Dispenser Cascades</option>
                    <option>Decompression Units (DCU)</option>
                    <option>Partnership / Distribution</option>
                    <option>Other</option>
                  </select>
                </label>
              </div>
              <label>Message<textarea name="message" rows="4"></textarea></label>
              <button type="submit" class="btn-luxury">Send Enquiry</button>
            </form>
          </div>
        </section>
      </div>
    `;

    // Initialize the international globe after its canvas is attached.
    setTimeout(() => {
      if (window.ChromaGlobe) {
        window.ChromaGlobe.init('intl-globe-canvas', {
          nodes: INTERNATIONAL_NODES,
          mode: 'international',
          showLabels: false
        });
      }
    }, 150);
  }

  // 4. PRODUCT DETAIL VIEW
  function renderProductDetailView(slug) {
    const product = STATE.products.find(p => p.slug === slug);
    if (!product) {
      appContainer.innerHTML = `
        <div class="min-h-screen pt-32 text-center text-pearl">
          <h2 class="text-2xl font-bold">Product Not Found</h2>
          <p class="text-muted mt-2">The requested product could not be located.</p>
          <a href="#products" class="btn-luxury mt-6">Return to Products</a>
        </div>
      `;
      return;
    }

    appContainer.innerHTML = `
      <section class="min-h-screen pt-28 pb-16 bg-obsidian">
        <div class="container mx-auto px-6 max-w-6xl">
          <!-- Back Link -->
          <a href="#products" class="inline-flex items-center gap-2 text-xs font-mono text-muted hover:text-neon-emerald mb-6">
            <i data-lucide="arrow-left" class="w-4 h-4"></i>
            <span>Back to All Products</span>
          </a>

          <!-- Product Hero Banner -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-12">
            <div class="lg:col-span-7">
              <span class="badge-emerald mb-3">${product.group}</span>
              <h1 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight mb-3">
                ${product.name}
              </h1>
              <p class="text-sm font-mono text-gold mb-6">${product.tagline || ''}</p>
              <p class="text-muted leading-relaxed text-base mb-6">${product.description}</p>

              <!-- Fuel compatibility badges -->
              <div class="mb-8">
                <span class="text-xs font-mono uppercase text-muted block mb-2">Fuel / Configuration:</span>
                <div class="flex flex-wrap gap-2">
                  ${(product.fuels || []).map(f => `
                    <span class="px-3 py-1 rounded-md text-xs font-mono bg-white/5 border border-white/10 text-pearl flex items-center gap-1.5">
                      <i data-lucide="flame" class="w-3.5 h-3.5 text-neon-emerald"></i>
                      <span>${f}</span>
                    </span>
                  `).join('')}
                </div>
              </div>

              <!-- Action CTAs -->
              <div class="flex flex-wrap gap-4">
                <button onclick="window.ChromaApp.openQuoteModal('${product.name}')" class="btn-luxury">
                  <i data-lucide="file-text" class="w-4 h-4"></i>
                  <span>Request Engineering Quote</span>
                </button>
              </div>
            </div>

            <!-- Image Card -->
            <div class="lg:col-span-5">
              <div class="glass-panel overflow-hidden p-2">
                <img src="${product.image}" alt="${product.name}" class="w-full h-80 object-contain rounded-xl bg-[#F7F8F6] p-3" loading="lazy" decoding="async" />
              </div>
            </div>
          </div>

          <!-- Technical Specifications Table -->
          <div class="glass-panel p-6 sm:p-8 mb-12">
            <h3 class="text-xl font-bold text-pearl mb-6 flex items-center gap-2">
              <i data-lucide="sliders" class="w-5 h-5 text-neon-emerald"></i>
              <span>Engineering Specifications</span>
            </h3>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${(product.specs || []).map(s => `
                <div class="flex items-center justify-between p-3.5 rounded-lg bg-white/5 border border-white/5">
                  <span class="text-xs font-mono text-muted">${s.label}</span>
                  <span class="text-xs font-mono font-bold text-pearl text-right">${s.value}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Key Features & Applications -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            <div class="glass-panel p-6">
              <h3 class="text-lg font-bold text-pearl mb-4 flex items-center gap-2">
                <i data-lucide="check-circle" class="w-5 h-5 text-neon-emerald"></i>
                <span>Key Engineering Features</span>
              </h3>
              <ul class="space-y-3 text-sm text-muted">
                ${(product.features || []).map(f => `
                  <li class="flex items-start gap-2.5">
                    <span class="text-neon-emerald mt-1 font-bold">›</span>
                    <span>${f}</span>
                  </li>
                `).join('')}
              </ul>
            </div>

            <div class="glass-panel p-6">
              <h3 class="text-lg font-bold text-pearl mb-4 flex items-center gap-2">
                <i data-lucide="building" class="w-5 h-5 text-gold"></i>
                <span>Typical Industrial Applications</span>
              </h3>
              <ul class="space-y-3 text-sm text-muted">
                ${(product.applications || []).map(a => `
                  <li class="flex items-start gap-2.5">
                    <span class="text-gold mt-1 font-bold">›</span>
                    <span>${a}</span>
                  </li>
                `).join('')}
              </ul>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // INDUSTRIES SECTION (rendered within the About page)
  function renderIndustriesSection() {
    if (!INDUSTRY_SECTORS.length) return '';
    return `
      <section class="about-industries py-20" id="industries">
        <div class="container mx-auto px-6">
          <div class="max-w-3xl mb-12">
            <span class="about-kicker">Industries &amp; relevant products</span>
            <h2 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight mt-4">Industries We Serve</h2>
            <p class="text-muted mt-4 text-base">
              Power generation, gas handling and refuelling solutions engineered for the operational challenges of each industry.
            </p>
          </div>

          <div class="industry-grid">
            ${INDUSTRY_SECTORS.map((item, index) => `
              <article class="industry-card motion-card" style="--motion-delay:${index * 60}ms">
                <div class="industry-card__bg" data-parallax="0.08" data-parallax-max="28" style="background-image:url('${item.image || ''}')" aria-hidden="true"></div>
                <div class="industry-card__top">
                  <h3>${item.title}</h3>
                </div>
                <p class="industry-card__desc">${item.desc}</p>
                <div class="industry-card__products">
                  <span class="industry-card__label">Relevant products</span>
                  <ul>${(item.products || []).map(product => `<li>${product}</li>`).join('')}</ul>
                </div>
                <button onclick="window.ChromaApp.openQuoteModal('${item.title}')" class="industry-card__cta">
                  <span>Enquire for this sector</span>
                  <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
                </button>
              </article>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  // FEATURED PROJECTS (rendered within the home page)
  function renderFeaturedProjects() {
    const featured = PROJECT_CASES.slice(0, 4);
    if (!featured.length) return '';

    return `
      <section class="home-featured-projects py-20" id="featured-projects">
        <div class="container mx-auto px-6">
          <div class="home-projects-head">
            <div class="max-w-2xl">
              <span class="about-kicker">Project experience</span>
              <h2 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight mt-4">Featured Projects</h2>
              <p class="text-muted mt-4 text-base">
                A selection of equipment supply, installation and commissioning projects delivered for customers across India.
              </p>
            </div>
            <a href="#projects" class="btn-luxury home-projects-cta">
              <span>View All Projects</span>
              <i data-lucide="arrow-right" class="w-4 h-4"></i>
            </a>
          </div>
          <div class="home-projects-grid">
            ${featured.map((project, index) => {
              const photo = (project.images && project.images.length) ? project.images[0] : project.image;
              return `
                <a href="#projects" class="home-project-card motion-card" style="--motion-delay:${index * 70}ms" aria-label="View ${project.title} on the projects page">
                  <div class="home-project-card__media">
                    ${photo
                      ? `<img src="${photo}" alt="${project.title}" loading="lazy" decoding="async" />`
                      : `<div class="home-project-card__placeholder"><i data-lucide="${project.icon || 'droplets'}" class="w-10 h-10"></i></div>`}
                  </div>
                  <div class="home-project-card__body">
                    <span class="home-project-card__category">${project.category}</span>
                    <h3>${project.title}</h3>
                    <p>${project.client}</p>
                  </div>
                </a>
              `;
            }).join('')}
          </div>
        </div>
      </section>
    `;
  }

  // CLIENTS MARQUEE (rendered within the home page)
  function renderClientsMarquee() {
    const clients = [
      ['coca-cola.webp', 'Coca-Cola'],
      ['gail.webp', 'GAIL (India) Limited'],
      ['indian-oil.webp', 'Indian Oil Corporation'],
      ['bharat-petroleum.webp', 'Bharat Petroleum'],
      ['hero-motocorp.svg', 'Hero MotoCorp'],
      ['tata-power.png', 'Tata Power'],
      ['titan-company.webp', 'Titan Company'],
      ['torrent-gas.jpg', 'Torrent Gas'],
      ['ambuja-cement.jpg', 'Ambuja Cement'],
      ['bharat-steel.jpg', 'Bharat Steel'],
      ['bhutani.jpg', 'Bhutani Infra'],
      ['gasonet.jpg', 'Gasonet'],
      ['m2k.jpg', 'M2K Group'],
      ['iem.jpg', 'IEM'],
      ['pcj.jpg', 'PCJ'],
      ['tough-security.jpg', 'Tough Security Services']
    ];
    const logos = clients
      .map(([file, alt]) => `<img src="/images/clients/${file}" alt="${alt}" loading="lazy" decoding="async" />`)
      .join('');

    return `
      <section class="home-clients-section" aria-label="Our clients">
        <div class="container mx-auto px-6">
          <div class="intl-clients">
            <p class="intl-clients__label">Our Clients</p>
            <div class="intl-clients__grid">${logos}${logos}</div>
          </div>
        </div>
      </section>
    `;
  }

  // 8. PROJECTS VIEW
  function renderProjectsView() {
    appContainer.innerHTML = `
      <section class="min-h-screen pt-28 pb-16 bg-obsidian">
        <div class="container mx-auto px-6 max-w-5xl">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <span class="badge-emerald mb-2">Track Record</span>
            <h1 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight">
              Our Achievements
            </h1>
            <p class="text-muted mt-3 text-base">
              Gas generators, dual-fuel systems and water metering projects delivered for city gas distribution, public infrastructure, telecom and municipal utilities.
            </p>
          </div>

          ${PROJECT_CASES.length ? '' : '<p class="text-center text-muted py-12">Project information is temporarily unavailable. Please try again shortly.</p>'}
          <div class="space-y-8">
            ${[...PROJECT_CASES].sort((a, b) => (b.year || 0) - (a.year || 0)).map((project, index) => {
              const photos = (project.images && project.images.length)
                ? project.images
                : (project.image ? [project.image] : []);
              return `
              <div class="glass-panel motion-card overflow-hidden grid grid-cols-1 md:grid-cols-12" style="--motion-delay:${index * 70}ms">
                <div class="md:col-span-5 project-gallery">
                  ${photos.length
                    ? `<div class="project-gallery__stage" data-photos='${JSON.stringify(photos)}' data-index="0" data-title="${project.title}">
                         <img class="project-gallery__img--front" src="${photos[0]}" alt="${project.title} — photo 1" loading="lazy" decoding="async" />
                         ${photos.length > 1
                           ? `<button type="button"
                                class="project-gallery__arrow project-gallery__arrow--prev"
                                onclick="window.ChromaApp.stepProjectPhoto(this, -1)"
                                aria-label="Previous photo of ${project.title}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 5 8 12 15 19" /></svg>
                              </button>
                              <button type="button"
                                class="project-gallery__arrow project-gallery__arrow--next"
                                onclick="window.ChromaApp.stepProjectPhoto(this, 1)"
                                aria-label="Next photo of ${project.title}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 5 16 12 9 19" /></svg>
                              </button>
                              <span class="project-gallery__count" aria-live="polite">1 / ${photos.length}</span>`
                           : `<button type="button"
                                class="project-gallery__zoom"
                                onclick="window.ChromaApp.openProjectPhoto(this)"
                                aria-label="View ${project.title} photo full screen"></button>`}
                       </div>`
                    : `<div class="w-full h-full min-h-[16rem] flex items-center justify-center bg-white/5"><i data-lucide="${project.icon || 'droplets'}" class="w-16 h-16 text-neon-emerald/60"></i></div>`}
                </div>
                <div class="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <span class="badge-emerald mb-2">${project.category}</span>
                    <h3 class="text-2xl font-bold text-pearl">${project.title}</h3>
                    <p class="text-xs font-mono text-gold mt-1">${project.client}${project.ongoing ? '' : (project.year ? ' · ' + project.year : '')}</p>
                    ${project.ongoing ? '<span class="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-neon-emerald/20 text-neon-emerald border border-neon-emerald/40 uppercase tracking-widest">Ongoing</span>' : ''}
                    <p class="text-sm text-muted mt-3 leading-relaxed">${project.summary}</p>
                    ${(project.highlights && project.highlights.length) ? `
                    <ul class="mt-4 space-y-1.5">
                      ${project.highlights.map(h => `<li class="text-xs text-muted flex gap-2"><span class="text-neon-emerald mt-0.5">✦</span><span>${h}</span></li>`).join('')}
                    </ul>` : ''}
                  </div>
                  <div class="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2">
                    ${(project.tags || []).map(tag => `<span class="px-2.5 py-1 rounded-full text-[10px] font-mono bg-white/5 text-muted border border-white/10">${tag}</span>`).join('')}
                  </div>
                </div>
              </div>
            `;
            }).join('')}
          </div>
        </div>
      </section>
    `;

    if (window.lucide) window.lucide.createIcons();
    setupScrollReveals();
  }

  // 9. CAREERS VIEW
  const APPLIED_JOBS_KEY = 'chroma_applied_jobs';
  const careersJobsCache = new Map();
  let currentJobDetail = null;
  let jobStatusTimer = null;
  let jobStatusRequestId = 0;

  function readAppliedJobs() {
    try {
      const raw = localStorage.getItem(APPLIED_JOBS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function setJobButtonApplied(jobId) {
    document.querySelectorAll('.job-apply').forEach(btn => {
      if (btn.dataset.jobId !== String(jobId)) return;
      btn.disabled = true;
      btn.setAttribute('aria-disabled', 'true');
      btn.dataset.jobApplied = '1';
      btn.textContent = 'You have already applied';
    });
  }

  function markJobApplied(jobId, email) {
    if (!jobId) return;
    try {
      const map = readAppliedJobs();
      map[String(jobId)] = String(email || '').trim().toLowerCase() || 'applied';
      localStorage.setItem(APPLIED_JOBS_KEY, JSON.stringify(map));
    } catch (_) { }
    setJobButtonApplied(jobId);
    syncJobDetailApplyState();
  }

  function syncJobDetailApplyState() {
    const btn = document.getElementById('job-detail-apply-btn');
    if (!btn || !currentJobDetail) return;
    const applied = Boolean(readAppliedJobs()[currentJobDetail.jobId]);
    btn.disabled = applied;
    btn.setAttribute('aria-disabled', applied ? 'true' : 'false');
    btn.textContent = applied ? 'You have already applied' : 'Apply Now';
  }

  function renderJobDetailSections(job) {
    const description = String(job.description || '').trim();
    const responsibilities = (Array.isArray(job.responsibilities) ? job.responsibilities : [])
      .map(item => String(item || '').trim())
      .filter(Boolean);
    const requirements = String(job.requirements || '').trim();
    const sections = [];

    if (description) {
      sections.push(`
        <div class="job-detail__section">
          <div class="job-detail__label text-neon-emerald">Job Description</div>
          <p class="job-detail__text text-muted whitespace-pre-line">${escapeHtml(description)}</p>
        </div>`);
    }
    if (responsibilities.length) {
      sections.push(`
        <div class="job-detail__section">
          <div class="job-detail__label text-neon-emerald">Key Responsibilities</div>
          <ul class="job-detail__list text-muted">
            ${responsibilities.map(item => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
        </div>`);
    }
    if (requirements) {
      sections.push(`
        <div class="job-detail__section">
          <div class="job-detail__label text-gold">Requirements / Qualifications</div>
          <div class="job-detail__requirements text-muted">${formatJobRequirements(requirements)}</div>
        </div>`);
    }
    if (!sections.length) {
      sections.push(`
        <div class="job-detail__section">
          <p class="job-detail__text text-muted">Full role details will be shared by our HR team during the hiring process. You can still submit your application below.</p>
        </div>`);
    }
    return sections.join('');
  }

  function setJobApplyStatus(message) {
    const el = document.getElementById('job-apply-status');
    if (!el) return;
    if (!message) {
      el.textContent = '';
      el.style.display = 'none';
      el.className = 'job-apply-status job-apply-status--warn';
      return;
    }
    el.textContent = message;
    el.style.display = 'block';
    el.className = 'job-apply-status job-apply-status--warn';
  }

  function setJobSubmitDisabled(disabled) {
    const btn = document.getElementById('job-submit-btn');
    if (btn) btn.disabled = Boolean(disabled);
  }

  async function checkJobApplicationStatus() {
    const idElem = document.getElementById('modal-job-id');
    const emailElem = document.querySelector('#form-job input[name="email"]');
    if (!idElem || !emailElem) return;

    const jobId = idElem.value || 'general';
    const email = emailElem.value.trim().toLowerCase();
    const requestId = ++jobStatusRequestId;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setJobApplyStatus('');
      setJobSubmitDisabled(false);
      return;
    }

    try {
      const res = await fetch('/api/applications/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, email })
      });
      const data = await res.json();
      if (requestId !== jobStatusRequestId) return;
      if (data.success && data.applied) {
        setJobApplyStatus('You have already applied for this job with this email address.');
        setJobSubmitDisabled(true);
        markJobApplied(jobId, email);
      } else {
        setJobApplyStatus('');
        setJobSubmitDisabled(false);
      }
    } catch (_) {
      // Non-blocking: the server still rejects duplicate applications on submit.
    }
  }

  function formatJobRequirements(raw) {
    const lines = String(raw || '').replace(/\r\n?/g, '\n').split('\n').map(line => line.trim());
    const parts = [];
    let bullets = [];

    const flushBullets = () => {
      if (!bullets.length) return;
      parts.push(`<ul class="list-disc pl-5 space-y-1 text-sm text-muted leading-relaxed">
        ${bullets.map(item => `<li>${escapeHtml(item)}</li>`).join('')}
      </ul>`);
      bullets = [];
    };

    for (const line of lines) {
      if (!line) {
        flushBullets();
        continue;
      }
      const bullet = line.match(/^[-*•–—]\s+(.*)$/);
      if (bullet) {
        if (bullet[1].trim()) bullets.push(bullet[1].trim());
        continue;
      }
      flushBullets();
      const isHeading = /^[A-Za-z][A-Za-z &/()'\-]{2,60}:?$/.test(line);
      if (isHeading) {
        parts.push(`<div class="text-xs font-mono uppercase tracking-wider text-muted mt-2 mb-1">${escapeHtml(line.replace(/:$/, ''))}</div>`);
      } else {
        parts.push(`<p class="text-sm text-muted leading-relaxed">${escapeHtml(line)}</p>`);
      }
    }
    flushBullets();
    return parts.join('');
  }

  function renderCareersView() {
    appContainer.innerHTML = `
      <section class="min-h-screen pt-28 pb-16 bg-obsidian">
        <div class="container mx-auto px-6 max-w-5xl">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <span class="badge-emerald mb-2">Join Our Mission</span>
            <h1 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight">
              Build Your Career with Chroma-Ator
            </h1>
            <p class="text-muted mt-3 text-base">
              Chroma-Ator has manufactured gas engines, generators and refuelling equipment in India since 1995. Join a team working across gas power generation, clean fuels and municipal water metering.
            </p>
          </div>

          <!-- Open Roles List -->
          <div class="glass-panel motion-card p-6 sm:p-8 mb-12" style="--motion-delay:0ms">
            <h3 class="text-xl font-bold text-pearl mb-6 flex items-center gap-2">
              <i data-lucide="briefcase" class="w-5 h-5 text-neon-emerald"></i>
              <span>Current Open Positions</span>
            </h3>

            <div class="space-y-4" id="careers-jobs-list">
              <div class="text-center py-8 text-muted font-mono text-xs">Loading open opportunities...</div>
            </div>
          </div>

          <!-- Future Opportunities -->
          <div class="glass-panel motion-card p-6 sm:p-8" style="--motion-delay:70ms">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
              <div>
                <h3 class="text-xl font-bold text-pearl flex items-center gap-2">
                  <i data-lucide="file-up" class="w-5 h-5 text-neon-emerald"></i>
                  <span>Future Opportunities</span>
                </h3>
                <p class="text-sm text-muted mt-2 max-w-2xl leading-relaxed">
                  Don't see a suitable role right now? Submit your CV and we will keep it on file for future opportunities at Chroma-Ator.
                </p>
              </div>
              <button onclick="window.ChromaApp.openJobModal('general', 'Future Opportunities')" class="btn-luxury shrink-0">
                <i data-lucide="upload" class="w-4 h-4"></i>
                Submit Your CV
              </button>
            </div>
          </div>
        </div>
      </section>
    `;

    // Fetch and display active jobs
    fetch('/api/jobs')
      .then(r => r.json())
      .then(res => {
        const jobsList = document.getElementById('careers-jobs-list');
        if (!jobsList) return;

        careersJobsCache.clear();
        if (!res.data || res.data.length === 0) {
          jobsList.innerHTML = `<div class="text-center py-6 text-muted text-sm">No vacancies are currently open. You can still submit your CV for future opportunities below.</div>`;
          return;
        }

        const appliedJobs = readAppliedJobs();
        jobsList.innerHTML = res.data.map((job, index) => {
          const jobId = String(job._id || job.id || '');
          if (jobId) careersJobsCache.set(jobId, job);
          const jobTitle = String(job.title || 'Open Position');
          const department = String(job.department || '').trim();
          const salary = String(job.salary || '').trim();
          const statusRaw = String(job.status || 'open').trim();
          const statusLabel = statusRaw ? statusRaw.charAt(0).toUpperCase() + statusRaw.slice(1) : 'Open';
          const alreadyApplied = Boolean(appliedJobs[jobId]);
          return `
          <div class="motion-card job-card p-5 rounded-xl bg-white/5 border border-white/5 flex flex-col md:flex-row items-start md:items-start justify-between gap-5" data-job-card="${escapeHtml(jobId)}" style="--motion-delay:${index * 70}ms">
            <div class="flex-1 min-w-0">
              <span class="text-xs font-mono text-neon-emerald uppercase tracking-wider">${escapeHtml(department || 'Department not specified')}</span>
              <h4 class="text-lg font-bold text-pearl mt-1">
                <button type="button" class="job-title-link" data-job-id="${escapeHtml(jobId)}">${escapeHtml(jobTitle)}</button>
              </h4>
              <div class="job-card__meta mt-2">
                <span class="job-card__salary text-xs font-mono text-gold">Salary: ${salary ? `&#8377; ${escapeHtml(salary)}` : 'Not specified'}</span>
                <span class="job-status-badge">Status: ${escapeHtml(statusLabel)}</span>
              </div>
            </div>
            <div class="job-card__actions">
              <button type="button" class="job-view-details" data-job-id="${escapeHtml(jobId)}">
                View Details
              </button>
              <button type="button" class="btn-luxury !px-4 !py-2 text-xs job-apply"
                data-job-id="${escapeHtml(jobId)}" data-job-title="${escapeHtml(jobTitle)}"
                data-job-applied="${alreadyApplied ? '1' : '0'}"
                ${alreadyApplied ? 'disabled aria-disabled="true"' : ''}>
                ${alreadyApplied ? 'You have already applied' : 'Apply Now'}
              </button>
            </div>
          </div>
        `;
        }).join('');

        jobsList.querySelectorAll('.job-title-link, .job-view-details').forEach(button => {
          button.addEventListener('click', (e) => {
            e.stopPropagation();
            window.ChromaApp.openJobDetail(button.dataset.jobId);
          });
        });

        jobsList.querySelectorAll('.job-card').forEach(card => {
          card.addEventListener('click', (e) => {
            if (e.target.closest('button, a')) return;
            window.ChromaApp.openJobDetail(card.dataset.jobCard);
          });
        });

        jobsList.querySelectorAll('.job-apply').forEach(button => {
          button.addEventListener('click', () => {
            if (button.disabled) return;
            window.ChromaApp.openJobModal(button.dataset.jobId, button.dataset.jobTitle);
          });
        });

        setupScrollReveals();
        if (window.lucide) window.lucide.createIcons();
      })
      .catch(() => {
        const jobsList = document.getElementById('careers-jobs-list');
        if (jobsList) jobsList.innerHTML = `<div class="text-center py-4 text-muted text-xs">Failed to load vacancies.</div>`;
      });
  }

  // 10. SERVICE & SUPPORT VIEW
  function renderSupportView() {
    appContainer.innerHTML = `
      <section class="min-h-screen pt-28 pb-16 bg-obsidian">
        <div class="container mx-auto px-6 max-w-4xl">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <span class="badge-emerald mb-2">Customer Assurance</span>
            <h1 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight">
              Service &amp; Technical Support
            </h1>
            <p class="text-muted mt-3 text-base">
              Chroma-Ator products are backed by more than 170 service dealers spanning the country, along with an after-sales support system for installations and service quality.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            <div class="glass-panel p-6">
              <h3 class="text-lg font-bold text-pearl mb-3">Service Dealer Network</h3>
              <p class="text-xs text-muted mb-4">More than 170 service dealers across India support Chroma-Ator products in the field.</p>
              <p class="text-lg font-mono font-bold text-neon-emerald">${CONTACT.service.phones.map(contactPhone).join('  ·  ')}</p>
              <p class="text-xs font-mono text-muted mt-1">${contactEmail(CONTACT.service.email)}</p>
            </div>

            <div class="glass-panel p-6">
              <h3 class="text-lg font-bold text-pearl mb-3">Water Meter O&amp;M</h3>
              <p class="text-xs text-muted mb-4">Seven-year O&amp;M from the date of installation for both AMR and non-AMR meters in Delhi, including testing of new meters, handheld readings and data for bill generation.</p>
              <button onclick="window.ChromaApp.openQuoteModal('Water Meter O&M', '', 'service')" class="btn-luxury-outline text-xs">
                Inquire About Water Meter O&amp;M
              </button>
            </div>

            <div class="glass-panel p-6">
              <h3 class="text-lg font-bold text-pearl mb-3">Annual Maintenance Contracts</h3>
              <p class="text-xs text-muted mb-4">Comprehensive and non-comprehensive AMC agreements for generator sets and gas equipment.</p>
              <button onclick="window.ChromaApp.openQuoteModal('Annual Maintenance Contract (AMC)', '', 'service')" class="btn-luxury-outline text-xs">
                Inquire About AMC Plans
              </button>
            </div>

            <div class="glass-panel p-6">
              <h3 class="text-lg font-bold text-pearl mb-3">Installation &amp; Commissioning</h3>
              <p class="text-xs text-muted mb-4">Design, manufacturing, installation, commissioning, synchronization systems, control panels and acoustic enclosures are delivered as part of Chroma-Ator's turnkey scope.</p>
              <button onclick="window.ChromaApp.openQuoteModal('Installation & Commissioning', '', 'service')" class="btn-luxury-outline text-xs">
                Discuss a Project
              </button>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // 11. CONTACT & RFQ VIEW
  function renderContactView() {
    appContainer.innerHTML = `
      <section class="min-h-screen pt-28 pb-16 bg-obsidian">
        <div class="container mx-auto px-6 max-w-5xl">
          <div class="text-center max-w-3xl mx-auto mb-16">
            <span class="badge-emerald mb-2">Direct Channel</span>
            <h1 class="text-[1.75rem] sm:text-[2.75rem] font-extrabold text-pearl tracking-tight">
              Contact Chroma-Ator
            </h1>
            <p class="text-muted mt-3 text-base">
              Speak with our sales team regarding commercial quotes, power requirements, or dealership partnerships.
            </p>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <!-- Left Info -->
            <div class="lg:col-span-5 glass-panel motion-card p-6 sm:p-8" style="--motion-delay:0ms">
              <h3 class="text-xl font-bold text-pearl mb-4">Contact Details</h3>

              <div class="space-y-6">
                <div>
                  <div class="text-[11px] font-mono text-neon-emerald uppercase tracking-wider">India Office</div>
                  <p class="text-sm font-semibold text-pearl mt-2">${CONTACT.legalName}</p>
                  <p class="text-xs text-muted mt-1 leading-relaxed">${CONTACT.corporateAddress}</p>
                  <p class="text-xs font-mono text-pearl mt-2">
                    <a href="tel:${CONTACT.sales.phones[0].replace(/\s+/g, '')}" class="hover:text-neon-emerald transition-colors">${CONTACT.sales.phones[0]}</a>
                  </p>
                  <p class="text-xs font-mono mt-1">
                    <a href="mailto:${CONTACT.sales.emails[0]}" class="text-pearl hover:text-neon-emerald transition-colors">${CONTACT.sales.emails[0]}</a>
                  </p>
                  <div class="contact-map-wrap">
                    <iframe
                      class="contact-map"
                      title="Map to the Chroma-Ator India office in Preet Vihar, New Delhi"
                      src="https://maps.google.com/maps?q=${encodeURIComponent(CONTACT.corporateMapQuery)}&amp;output=embed"
                      loading="lazy"
                      referrerpolicy="no-referrer-when-downgrade"
                      allowfullscreen>
                    </iframe>
                  </div>
                  <a class="contact-map-link" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(CONTACT.corporateMapQuery)}" target="_blank" rel="noopener noreferrer">
                    <i data-lucide="map-pin" class="w-4 h-4"></i>
                    <span>View on map</span>
                    <i data-lucide="arrow-up-right" class="w-4 h-4"></i>
                  </a>
                </div>

                <div class="pt-6 border-t border-white/10">
                  <div class="text-[11px] font-mono text-neon-emerald uppercase tracking-wider">Dubai Office</div>
                  <p class="text-sm font-semibold text-pearl mt-2">${CONTACT.international.company}</p>
                  <p class="text-xs font-mono text-pearl mt-2">
                    <a href="tel:${CONTACT.international.phones[0].tel}" class="hover:text-neon-emerald transition-colors">${CONTACT.international.phones[0].display}</a>
                  </p>
                  <p class="text-xs font-mono mt-1">
                    <a href="mailto:${CONTACT.international.email}" class="text-pearl hover:text-neon-emerald transition-colors">${CONTACT.international.email}</a>
                  </p>
                </div>

                <div class="pt-6 border-t border-white/10">
                  <div class="text-[11px] font-mono text-neon-emerald uppercase tracking-wider">Connect</div>
                  <p class="text-xs font-mono mt-2">
                    <a href="${CONTACT.linkedin}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 text-pearl hover:text-neon-emerald transition-colors">
                      ${ICON_LINKEDIN}
                      <span>LinkedIn  ·  Chroma-Ator</span>
                      <i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i>
                    </a>
                  </p>
                  <p class="text-xs font-mono mt-2">
                    <a href="${CONTACT.instagram}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 text-pearl hover:text-neon-emerald transition-colors">
                      ${ICON_INSTAGRAM}
                      <span>Instagram  ·  @chromaator</span>
                      <i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i>
                    </a>
                  </p>
                </div>
              </div>
            </div>

            <!-- Right Contact Form -->
            <div class="lg:col-span-7 glass-panel motion-card p-6 sm:p-8" style="--motion-delay:100ms">
              <h3 class="text-xl font-bold text-pearl mb-6">Send an Inquiry</h3>
              <form id="contact-page-form" onsubmit="window.ChromaApp.submitContactForm(event)" class="space-y-4">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label class="block text-xs font-mono text-muted uppercase mb-1">Your Name *</label>
                    <input type="text" name="name" required class="w-full bg-obsidian border border-white/15 rounded-lg px-3 py-2 text-xs text-pearl focus:border-neon-emerald focus:outline-none" />
                  </div>
                  <div>
                    <label class="block text-xs font-mono text-muted uppercase mb-1">Company Name</label>
                    <input type="text" name="company" class="w-full bg-obsidian border border-white/15 rounded-lg px-3 py-2 text-xs text-pearl focus:border-neon-emerald focus:outline-none" />
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label class="block text-xs font-mono text-muted uppercase mb-1">Business Email *</label>
                    <input type="email" name="email" required class="w-full bg-obsidian border border-white/15 rounded-lg px-3 py-2 text-xs text-pearl focus:border-neon-emerald focus:outline-none" />
                  </div>
                  <div>
                    <label class="block text-xs font-mono text-muted uppercase mb-1">Phone Number (with Code) *</label>
                    <input type="tel" name="phone" required placeholder="+91 ..." class="w-full bg-obsidian border border-white/15 rounded-lg px-3 py-2 text-xs text-pearl focus:border-neon-emerald focus:outline-none" />
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-mono text-muted uppercase mb-1">Enquiry Type</label>
                  <select name="type" class="w-full bg-obsidian border border-white/15 rounded-lg px-3 py-2 text-xs text-pearl focus:border-neon-emerald focus:outline-none">
                    <option value="contact">General / Sales Enquiry</option>
                    <option value="service">Service &amp; Technical Support</option>
                    <option value="international">International Business</option>
                    <option value="distributor">Distributorship / Dealership</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-mono text-muted uppercase mb-1">Product or Solution of Interest</label>
                  <select name="product" class="w-full bg-obsidian border border-white/15 rounded-lg px-3 py-2 text-xs text-pearl focus:border-neon-emerald focus:outline-none">
                    <option value="General Inquiry">General Technical Inquiry</option>
                    ${STATE.products.map(p => `<option value="${p.name}">${p.name}</option>`).join('')}
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-mono text-muted uppercase mb-1">Message / Requirements</label>
                  <textarea name="message" rows="4" placeholder="Detail your power capacity, fuel supply, site location..." class="w-full bg-obsidian border border-white/15 rounded-lg px-3 py-2 text-xs text-pearl focus:border-neon-emerald focus:outline-none"></textarea>
                </div>

                <button type="submit" class="w-full btn-luxury">
                  <i data-lucide="send" class="w-4 h-4"></i>
                  <span>Submit Inquiry to Engineering Team</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // 13. LEGAL POLICIES VIEW
  function renderLegalView() {
    appContainer.innerHTML = `
      <section class="min-h-screen pt-28 pb-16 bg-obsidian">
        <div class="container mx-auto px-6 max-w-4xl">
          <div class="glass-panel p-8">
            <h1 class="text-2xl font-bold text-pearl mb-4">Privacy Policy & Commercial Terms</h1>
            <p class="text-xs font-mono text-gold mb-6">Chroma Power Systems India Private Limited • Effective 2026</p>
            <div class="space-y-4 text-sm text-muted leading-relaxed">
              <p>Chroma-Ator and Chroma Power Systems India Private Limited respect customer and candidate data privacy. Technical inquiries and commercial proposals are held in confidence.</p>
              <h3 class="text-base font-bold text-pearl pt-4">Product Documentation</h3>
              <p>Technical specifications, models and approvals vary by product. The applicable product data sheet, quotation and contract define the scope and configuration supplied for each order.</p>
              <h3 class="text-base font-bold text-pearl pt-4">Approvals</h3>
              <p>Chroma-Ator gas engines are CPCB approved. Dispensers, composite dispensing units and mobile refuelling units are stated as PESO approved in Chroma-Ator product literature. Customers should confirm the approvals applicable to their specific model and site.</p>
              <h3 class="text-base font-bold text-pearl pt-4">Warranty &amp; Service</h3>
              <p>Warranty, maintenance and service terms are set out in the applicable quotation, purchase order and contract.</p>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // ================= 3D STUDIO UI HELPERS =================

  // ================= GLOBAL APP CONTROLLER =================

  window.ChromaApp = {
    // Real-time 3D studio helpers
    switch360Unit: function (unitKey) {
      if (!STUDIO_360_UNITS[unitKey]) return;
      update360UnitUI(unitKey);
    },
    toggle360Spin: function () {
      STUDIO_360_STATE.spinning = !STUDIO_360_STATE.spinning;
      if (window.ChromaProduct3D) window.ChromaProduct3D.setSpin(STUDIO_360_STATE.spinning);
      update360SpinUI();
    },
    rotate360: function (delta) {
      STUDIO_360_STATE.spinning = false;
      if (window.ChromaProduct3D) window.ChromaProduct3D.rotateBy(delta);
      update360SpinUI();
    },
    // Category Filter
    setProductCategory: function (cat) {
      STATE.productCategory = cat;
      renderProductsView();
      setupScrollReveals();
      if (window.lucide) window.lucide.createIcons();
    },

    // Projects gallery — stepper arrows keep the photo frame a constant size.
    stepProjectPhoto: function (button, direction) {
      const stage = button.closest('.project-gallery__stage');
      if (!stage) return;

      let photos = [];
      try { photos = JSON.parse(stage.dataset.photos || '[]'); } catch (e) { photos = []; }
      if (photos.length < 2) return;

      const front = stage.querySelector('.project-gallery__img--front');
      if (!front) return;

      const title = stage.dataset.title || 'Project';
      const current = parseInt(stage.dataset.index || '0', 10) || 0;
      const next = (current + (direction < 0 ? -1 : 1) + photos.length) % photos.length;

      // Advance the index immediately so rapid clicks never land on the same
      // photo; the token stops an out-of-date fade from overwriting the newest.
      stage.dataset.index = String(next);
      const token = String(Date.now()) + Math.random().toFixed(4);
      stage.dataset.swapToken = token;

      const count = stage.querySelector('.project-gallery__count');
      if (count) count.textContent = `${next + 1} / ${photos.length}`;

      const swap = () => {
        if (stage.dataset.swapToken !== token) return;
        front.src = photos[next];
        front.alt = `${title} — photo ${next + 1}`;
        window.requestAnimationFrame(() => front.classList.remove('is-fading'));
      };

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        swap();
        return;
      }

      front.classList.add('is-fading');
      const preload = new Image();
      preload.src = photos[next];
      if (preload.decode) {
        preload.decode().then(swap).catch(swap);
      } else {
        preload.onload = swap;
        preload.onerror = swap;
      }
    },

    openProjectPhoto: function (button) {
      const stage = button.closest('.project-gallery__stage');
      const img = stage ? stage.querySelector('.project-gallery__img--front') : null;
      if (!img) return;
      openProjectLightbox(img.src, img.alt, button);
    },

    // View-only catalog viewer
    openCatalog: function (slug) {
      openCatalog(slug);
    },
    closeCatalog: function () {
      closeCatalog();
    },
    openProjectLightbox: function (src, alt) {
      openProjectLightbox(src, alt);
    },
    closeProjectLightbox: function () {
      closeProjectLightbox();
    },

    // RFQ / Quote Modal (also used for distributor and international enquiries)
    openEnquiryModal: function (kind = 'quote') {
      const presets = {
        quote: {
          product: '',
          message: '',
          type: 'quote'
        },
        distributor: {
          product: 'Distributorship / Dealership',
          message: 'I would like to explore becoming a Chroma-Ator distributor / dealer.\n\nTerritory / region: \nCurrent business: \nYears in the gas or power industry: ',
          type: 'distributor'
        },
        international: {
          product: 'International Enquiry',
          message: 'I have an international business enquiry.\n\nCountry / region: \nApplication: \nRequired capacity: ',
          type: 'international'
        },
        service: {
          product: 'Service & Support',
          message: 'I need service or technical support.\n\nEquipment / model: \nSite location: \nIssue or requirement: ',
          type: 'service'
        }
      };
      const preset = presets[kind] || presets.quote;
      this.openQuoteModal(preset.product, preset.message, preset.type);
    },

    openQuoteModal: function (productName = '', customMessage = '', enquiryType = 'quote') {
      const modal = document.getElementById('quote-modal') || document.getElementById('modal-quote');
      if (!modal) return;
      modal.classList.add('open');
      modal.classList.add('active');

      const copyByType = {
        quote: {
          badge: 'Request Proposal',
          heading: 'Request a Commercial & Technical Quote',
          subtitle: 'Our application engineering team will provide a detailed techno-commercial quotation.'
        },
        distributor: {
          badge: 'Channel Partners',
          heading: 'Become a Chroma-Ator Distributor',
          subtitle: 'Tell us about your territory and business. Our channel team will follow up with partnership terms.'
        },
        international: {
          badge: 'Global Business',
          heading: 'International Business Enquiry',
          subtitle: 'Share your country, application and capacity requirements. Our export team will respond.'
        },
        service: {
          badge: 'Service & Support',
          heading: 'Request Service or Technical Support',
          subtitle: 'Tell us about your equipment, site and service requirement. Our service team will respond.'
        }
      };
      const copy = copyByType[enquiryType] || copyByType.quote;

      const badgeElem = document.getElementById('modal-quote-badge');
      if (badgeElem) badgeElem.textContent = copy.badge;
      const headingElem = document.getElementById('modal-quote-heading');
      if (headingElem) headingElem.textContent = copy.heading;
      const subtitleElem = document.getElementById('modal-quote-subtitle');
      if (subtitleElem) subtitleElem.textContent = copy.subtitle;

      const typeInput = document.getElementById('modal-quote-type');
      if (typeInput) typeInput.value = enquiryType;

      const prodSelect = document.getElementById('modal-quote-product');
      if (prodSelect) {
        if (productName) {
          const hasOption = Array.from(prodSelect.options).some(option => option.value === productName);
          if (!hasOption) {
            const option = document.createElement('option');
            option.value = productName;
            option.textContent = productName;
            prodSelect.appendChild(option);
          }
          prodSelect.value = productName;
        } else if (prodSelect.options.length) {
          prodSelect.selectedIndex = 0;
        }
      }
      const msgInput = document.getElementById('modal-quote-message');
      if (msgInput) msgInput.value = customMessage || '';
    },

    closeQuoteModal: function () {
      const modal = document.getElementById('quote-modal') || document.getElementById('modal-quote');
      if (modal) {
        modal.classList.remove('open');
        modal.classList.remove('active');
      }
    },

    openModal: function (type, extra1, extra2) {
      if (type === 'quote') this.openQuoteModal(extra1, extra2);
      else if (type === 'job') this.openJobModal(extra1, extra2);
    },

    closeModal: function (type) {
      if (type === 'quote') this.closeQuoteModal();
      else if (type === 'job') this.closeJobModal();
      else if (type === 'job-detail') this.closeJobDetail();
    },

    submitQuote: function (e) {
      return this.submitQuoteModal(e);
    },

    submitQuoteModal: async function (e) {
      e.preventDefault();
      const form = e.target;
      const field = (name) => {
        const element = form.elements[name];
        return element && typeof element.value === 'string' ? element.value : '';
      };
      const body = {
        name: field('name'),
        company: field('company'),
        email: field('email'),
        phone: field('phone'),
        city: field('city'),
        product: field('product'),
        capacity: field('capacity'),
        fuel: field('fuel'),
        message: field('message'),
        type: field('type') || 'quote'
      };

      try {
        const res = await fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        const data = await res.json();
        if (data.success) {
          const notificationMessage = data.notificationSent
            ? 'A notification was emailed to our team.'
            : `Your request is saved in the admin portal, but its email notification could not be sent. Please contact ${data.contactEmail || 'our team'}.`;
          alert('Thank you! Your quote request has been received. Reference ID: ' + data.enquiryId + '\n' + notificationMessage);
          this.closeQuoteModal();
          form.reset();
        } else {
          alert('Submission error: ' + data.message);
        }
      } catch (err) {
        alert('Network error. Please call +91 9811194542.');
      }
    },

    submitContactForm: async function (e) {
      e.preventDefault();
      const form = e.target;
      const field = (name) => {
        const element = form.elements[name];
        return element && typeof element.value === 'string' ? element.value : '';
      };
      const body = {
        name: field('name'),
        company: field('company'),
        email: field('email'),
        phone: field('phone'),
        city: field('city'),
        product: field('product'),
        message: field('message'),
        type: field('type') || 'contact'
      };

      try {
        const res = await fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        const data = await res.json();
        if (data.success) {
          alert(data.notificationSent
            ? 'Your inquiry has been received and emailed to our team.'
            : `Your inquiry is saved in the admin portal, but its email notification could not be sent. Please contact ${data.contactEmail || 'our team'}.`);
          form.reset();
        } else {
          alert('Submission error: ' + data.message);
        }
      } catch (err) {
        alert('Submission failed.');
      }
    },

    // Job Detail Modal
    openJobDetail: function (jobId) {
      const job = careersJobsCache.get(String(jobId || ''));
      const modal = document.getElementById('job-detail-modal');
      if (!job || !modal) return;

      const title = String(job.title || 'Open Position');
      const meta = document.getElementById('job-detail-meta');
      if (meta) meta.textContent = job.department || 'Open Position';
      const titleEl = document.getElementById('job-detail-title');
      if (titleEl) titleEl.textContent = title;
      const submeta = document.getElementById('job-detail-submeta');
      if (submeta) {
        const bits = [];
        if (job.location) bits.push(String(job.location));
        if (job.salary) bits.push('\u20B9 ' + String(job.salary));
        else bits.push('Salary: Not specified');
        const statusRaw = String(job.status || 'open').trim();
        if (statusRaw) bits.push('Status: ' + statusRaw.charAt(0).toUpperCase() + statusRaw.slice(1));
        submeta.textContent = bits.join(' \u00B7 ');
        submeta.style.display = bits.length ? '' : 'none';
      }
      const content = document.getElementById('job-detail-content');
      if (content) content.innerHTML = renderJobDetailSections(job);

      currentJobDetail = { jobId: String(job._id || job.id || jobId), jobTitle: title };
      const applyBtn = document.getElementById('job-detail-apply-btn');
      if (applyBtn) {
        applyBtn.onclick = () => {
          if (applyBtn.disabled || !currentJobDetail) return;
          const target = { ...currentJobDetail };
          window.ChromaApp.closeJobDetail();
          window.ChromaApp.openJobModal(target.jobId, target.jobTitle);
        };
      }
      syncJobDetailApplyState();
      modal.classList.add('open');
      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');
    },

    closeJobDetail: function () {
      const modal = document.getElementById('job-detail-modal');
      if (modal) {
        modal.classList.remove('open');
        modal.classList.remove('active');
        modal.setAttribute('aria-hidden', 'true');
      }
      currentJobDetail = null;
    },

    // Job Application Modal
    openJobModal: function (jobId, jobTitle) {
      const modal = document.getElementById('job-modal') || document.getElementById('modal-job');
      if (!modal) return;
      modal.classList.add('open');
      modal.classList.add('active');
      const idElem = document.getElementById('modal-job-id');
      if (idElem) idElem.value = jobId || '';
      const titleElem = document.getElementById('modal-job-title');
      if (titleElem) titleElem.value = jobTitle || '';
      const headElem = document.getElementById('modal-job-heading');
      if (headElem) {
        headElem.innerText = (jobId === 'general')
          ? 'Submit Your CV for Future Opportunities'
          : `Apply for: ${jobTitle || 'Position'}`;
      }

      jobStatusRequestId++;
      setJobApplyStatus('');
      setJobSubmitDisabled(false);

      const emailInput = document.querySelector('#form-job input[name="email"]');
      if (emailInput && !emailInput.dataset.statusBound) {
        emailInput.dataset.statusBound = '1';
        emailInput.addEventListener('input', () => {
          clearTimeout(jobStatusTimer);
          jobStatusTimer = setTimeout(checkJobApplicationStatus, 450);
        });
        emailInput.addEventListener('blur', () => {
          clearTimeout(jobStatusTimer);
          checkJobApplicationStatus();
        });
      }
      if (emailInput && emailInput.value.trim()) checkJobApplicationStatus();
    },

    closeJobModal: function () {
      const modal = document.getElementById('job-modal') || document.getElementById('modal-job');
      if (modal) {
        modal.classList.remove('open');
        modal.classList.remove('active');
      }
    },

    submitJobApplication: async function (e) {
      e.preventDefault();
      const form = e.target;
      const formData = new FormData(form);

      try {
        const res = await fetch('/api/applications', {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        const appliedJobId = String(formData.get('jobId') || 'general');
        const appliedEmail = String(formData.get('email') || '').trim().toLowerCase();
        if (data.success) {
          markJobApplied(appliedJobId, appliedEmail);
          alert(data.notificationSent
            ? 'Your application has been received and emailed to our team. Thank you!'
            : `Your application is saved in the admin portal, but its email notification could not be sent. Please contact ${data.contactEmail || 'our team'}.`);
          setJobApplyStatus('');
          setJobSubmitDisabled(false);
          this.closeJobModal();
          form.reset();
        } else {
          if (res.status === 409 || data.code === 'ALREADY_APPLIED') {
            markJobApplied(appliedJobId, appliedEmail);
            setJobApplyStatus('You have already applied for this job with this email address.');
            setJobSubmitDisabled(true);
          }
          alert('Error: ' + data.message);
        }
      } catch (err) {
        alert('Application submission error.');
      }
    }
  };


  // Run on load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
