(() => {
  'use strict';

  const STORAGE_KEY = 'bvcits_christmas_invite_cfg_v2';

  const DEFAULT_CONFIG = {
    date: '2026-12-22',
    time: '14:00',
    venue: 'BVCITS Auditorium, Batlapalem',
    organizer: 'Students & Organizing Committee',
    department: 'BVCITS Campus Family',
    contact: '+91 XXXXX XXXXX',
    title: 'Christmas Celebrations 2026',
    chairmanName: '',
    principalName: '',
    aoName: '',
  };

  let config = loadConfig();
  let currentGuest = 'chairman';
  let snowEnabled = true;
  let audioCtx = null;
  let chimeTimer = null;
  let chimePlaying = false;

  // Elements
  const roleScreen = document.getElementById('role-screen');
  const envelopeScreen = document.getElementById('envelope-screen');
  const envelope = document.getElementById('envelope');
  const openSeal = document.getElementById('open-seal');
  const invitationContent = document.getElementById('invitation-content');
  const toastEl = document.getElementById('toast');

  const musicToggle = document.getElementById('music-toggle');
  const musicIcon = document.getElementById('music-icon');
  const snowToggle = document.getElementById('snow-toggle');
  const customizeToggle = document.getElementById('customize-toggle');

  const rsvpModal = document.getElementById('rsvp-modal');
  const rsvpForm = document.getElementById('rsvp-form');
  const rsvpSuccess = document.getElementById('rsvp-success');
  const rsvpSummary = document.getElementById('rsvp-summary');
  const rsvpRole = document.getElementById('rsvp-role');
  const rsvpMessage = document.getElementById('rsvp-message');
  const copyRsvpBtn = document.getElementById('copy-rsvp-btn');

  const customizeModal = document.getElementById('customize-modal');
  const customizeForm = document.getElementById('customize-form');
  const resetCfgBtn = document.getElementById('reset-cfg-btn');

  /* ===================================================
     CONFIG LOADING & URL SYNC
  =================================================== */
  function loadConfig() {
    let saved = {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch {
      saved = {};
    }

    const params = new URLSearchParams(window.location.search);
    const merged = { ...DEFAULT_CONFIG, ...saved };

    const paramMap = {
      d: 'date',
      t: 'time',
      v: 'venue',
      o: 'organizer',
      dept: 'department',
      c: 'contact',
      title: 'title',
      ch: 'chairmanName',
      pr: 'principalName',
      ao: 'aoName',
    };

    for (const [q, key] of Object.entries(paramMap)) {
      if (params.has(q)) merged[key] = params.get(q);
    }

    return merged;
  }

  function saveConfig(next) {
    config = { ...DEFAULT_CONFIG, ...next };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage errors (private mode, etc.)
    }
  }

  function buildShareUrl(guest = currentGuest) {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('guest', guest);
    if (config.date !== DEFAULT_CONFIG.date) url.searchParams.set('d', config.date);
    if (config.time !== DEFAULT_CONFIG.time) url.searchParams.set('t', config.time);
    if (config.venue !== DEFAULT_CONFIG.venue) url.searchParams.set('v', config.venue);
    if (config.organizer !== DEFAULT_CONFIG.organizer) url.searchParams.set('o', config.organizer);
    if (config.department !== DEFAULT_CONFIG.department) url.searchParams.set('dept', config.department);
    if (config.contact !== DEFAULT_CONFIG.contact) url.searchParams.set('c', config.contact);
    if (config.title !== DEFAULT_CONFIG.title) url.searchParams.set('title', config.title);
    if (config.chairmanName) url.searchParams.set('ch', config.chairmanName);
    if (config.principalName) url.searchParams.set('pr', config.principalName);
    if (config.aoName) url.searchParams.set('ao', config.aoName);
    return url.toString();
  }

  function formatDateDisplay(dateStr) {
    if (!dateStr) return 'Tuesday, 22 December 2026';
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return dateStr;
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  function formatTimeDisplay(timeStr) {
    if (!timeStr) return '2:00 PM Onwards';
    const [hh, mm] = timeStr.split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return timeStr;
    const dt = new Date(2026, 11, 22, hh, mm);
    return (
      dt.toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).toUpperCase() + ' Onwards'
    );
  }

  function getEventYear() {
    const match = (config.title || '').match(/\b(20\d{2})\b/);
    if (match) return match[1];
    return (config.date || '2026').slice(0, 4);
  }

  /* ===================================================
     PERSONALIZATION ENGINE (SEPARATE INVITATIONS ONLY)
  =================================================== */
  const VALID_GUESTS = ['chairman', 'principal', 'ao'];

  function getGuestDetails(key) {
    switch (key) {
      case 'principal':
        return {
          envelopeTo: 'Respected Principal Sir',
          ribbon: 'Respected Principal Sir',
          salutation: 'Respected Principal Sir,',
          roleOption: 'Respected Principal Sir',
          spotlightRole: 'Respected Principal Sir',
          spotlightName: config.principalName || 'Principal, BVCITS',
          spotlightNote:
            'For your steadfast mentorship, academic excellence, and warm encouragement.',
          timelineWelcome: 'Opening prayer and warm welcome to our Respected Principal Sir.',
          timelineAddress:
            'Inspiring Christmas message and blessings from our Respected Principal Sir.',
          lines: [
            {
              title: 'The Respected Principal Sir',
              sub: config.principalName || '',
            },
          ],
          personalNote:
            'Christmas is a celebration of peace, gratitude, kindness, and togetherness. Your dedicated mentorship, academic guidance, and constant encouragement inspire us every day to strive higher. Having you grace this occasion with your warm presence and blessings will bring immense joy to our entire campus.',
        };
      case 'ao':
        return {
          envelopeTo: 'Respected AO Sir',
          ribbon: 'Respected Administrative Officer (AO) Sir',
          salutation: 'Respected AO Sir,',
          roleOption: 'Respected AO Sir',
          spotlightRole: 'Respected AO Sir',
          spotlightName: config.aoName || 'Administrative Officer, BVCITS',
          spotlightNote:
            'For your continuous support, dedication, and gracious coordination.',
          timelineWelcome: 'Opening prayer and warm welcome to our Respected AO Sir.',
          timelineAddress:
            'Inspiring Christmas message and blessings from our Respected AO Sir.',
          lines: [
            {
              title: 'The Respected Administrative Officer (AO) Sir',
              sub: config.aoName || '',
            },
          ],
          personalNote:
            'Christmas is a celebration of peace, gratitude, kindness, and togetherness. Your continuous support, calm leadership, and tireless coordination keep every campus initiative running smoothly. It would be our great honour to welcome you and share the warmth and joy of the season together.',
        };
      case 'chairman':
      default:
        return {
          envelopeTo: "Hon'ble Chairman Sir",
          ribbon: "Hon'ble Chairman Sir",
          salutation: 'Respected Chairman Sir,',
          roleOption: "Hon'ble Chairman Sir",
          spotlightRole: "Hon'ble Chairman Sir",
          spotlightName: config.chairmanName || 'Chairman, BVCITS',
          spotlightNote:
            'For your visionary leadership, generosity, and enduring inspiration.',
          timelineWelcome: "Opening prayer and warm welcome to our Hon'ble Chairman Sir.",
          timelineAddress:
            "Inspiring Christmas message and blessings from our Hon'ble Chairman Sir.",
          lines: [
            {
              title: "The Hon'ble Chairman Sir",
              sub: config.chairmanName || '',
            },
          ],
          personalNote:
            'Christmas is a celebration of peace, gratitude, kindness, and togetherness. Your visionary leadership, generosity, and steadfast commitment to excellence continue to uplift every student and faculty member of BVCITS. Your gracious presence and blessings will make this festive occasion truly special for all of us.',
        };
    }
  }

  function applyConfigToDOM() {
    const bindings = {
      year: getEventYear(),
      organizer: config.organizer,
      department: config.department,
      contact: config.contact,
      eventTitle: config.title,
      dateDisplay: formatDateDisplay(config.date),
      timeDisplay: formatTimeDisplay(config.time),
      venue: config.venue,
      chairmanName: config.chairmanName || 'Chairman, BVCITS',
      principalName: config.principalName || 'Principal, BVCITS',
      aoName: config.aoName || 'Administrative Officer, BVCITS',
    };

    document.querySelectorAll('[data-bind]').forEach((el) => {
      const key = el.getAttribute('data-bind');
      if (key in bindings) el.textContent = bindings[key];
    });

    const contactLine = document.getElementById('contact-line');
    if (contactLine) {
      contactLine.hidden = !config.contact.trim();
    }

    const heroTitle = document.querySelector('.hero-title');
    if (heroTitle) {
      const cleanTitle = config.title.replace(/\s*\b20\d{2}\b\s*$/, '').trim() || 'Christmas Celebrations';
      heroTitle.textContent = cleanTitle;
    }

    applyGuest(currentGuest);
    updateCountdown();
  }

  function applyGuest(key) {
    currentGuest = VALID_GUESTS.includes(key) ? key : 'chairman';
    const info = getGuestDetails(currentGuest);

    const envRecipient = document.getElementById('envelope-recipient');
    const ribbonRecipient = document.getElementById('ribbon-recipient');
    const addressedNames = document.getElementById('addressed-names');
    const salutation = document.getElementById('card-salutation');
    const personalBody = document.getElementById('card-body-personal');
    const spotlightRole = document.getElementById('spotlight-role');
    const spotlightName = document.getElementById('spotlight-name');
    const spotlightNote = document.getElementById('spotlight-note');
    const timelineWelcome = document.getElementById('timeline-welcome');
    const timelineAddress = document.getElementById('timeline-address');

    if (envRecipient) envRecipient.textContent = info.envelopeTo;
    if (ribbonRecipient) ribbonRecipient.textContent = info.ribbon;
    if (salutation) salutation.textContent = info.salutation;
    if (personalBody) personalBody.textContent = info.personalNote;
    if (spotlightRole) spotlightRole.textContent = info.spotlightRole;
    if (spotlightName) spotlightName.textContent = info.spotlightName;
    if (spotlightNote) spotlightNote.textContent = info.spotlightNote;
    if (timelineWelcome) timelineWelcome.textContent = info.timelineWelcome;
    if (timelineAddress) timelineAddress.textContent = info.timelineAddress;
    if (rsvpRole) rsvpRole.value = info.roleOption;

    document.querySelectorAll('[data-icon-for]').forEach((el) => {
      el.hidden = el.getAttribute('data-icon-for') !== currentGuest;
    });

    const spotlightIcon = document.getElementById('spotlight-icon');
    if (spotlightIcon) {
      const hasImg = Boolean(spotlightIcon.querySelector('img:not([hidden])'));
      spotlightIcon.classList.toggle('has-photo', hasImg);
    }

    const heroPortraitWrap = document.getElementById('hero-portrait-wrap');
    if (heroPortraitWrap) {
      heroPortraitWrap.hidden = !heroPortraitWrap.querySelector('img:not([hidden])');
    }

    if (addressedNames) {
      addressedNames.replaceChildren();
      info.lines.forEach((item) => {
        const span = document.createElement('span');
        span.textContent = item.title;
        if (item.sub) {
          const sub = document.createElement('small');
          sub.className = 'sub-name';
          sub.textContent = item.sub;
          span.appendChild(sub);
        }
        addressedNames.appendChild(span);
      });
    }

    document.querySelectorAll('[data-guest-btn]').forEach((btn) => {
      const target = btn.getAttribute('data-guest-btn');
      const isChip = btn.classList.contains('guest-chip') || btn.classList.contains('mini-chip');
      if (isChip) {
        btn.classList.toggle('active', target === currentGuest);
      }
    });
  }

  document.querySelectorAll('[data-guest-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-guest-btn');
      applyGuest(target);
      if (btn.classList.contains('dignitary-card')) {
        document.querySelector('.card-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        showToast(`Personalized for ${getGuestDetails(target).envelopeTo}`);
      }
    });
  });

  /* ===================================================
     STEP FLOW: ROLE -> ENVELOPE -> INVITATION
  =================================================== */
  let isOpening = false;

  function showRoleScreen() {
    isOpening = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
    envelope.classList.remove('opening');
    invitationContent.classList.remove('visible');
    invitationContent.setAttribute('aria-hidden', 'true');
    envelopeScreen.classList.add('hidden');
    envelopeScreen.setAttribute('aria-hidden', 'true');
    roleScreen.classList.remove('hidden');
    roleScreen.setAttribute('aria-hidden', 'false');
    document.body.classList.add('locked');
    document.body.style.overflow = 'hidden';
  }

  function showEnvelopeScreen() {
    isOpening = false;
    envelope.classList.remove('opening');
    invitationContent.classList.remove('visible');
    invitationContent.setAttribute('aria-hidden', 'true');
    roleScreen.classList.add('hidden');
    roleScreen.setAttribute('aria-hidden', 'true');
    envelopeScreen.classList.remove('hidden');
    envelopeScreen.setAttribute('aria-hidden', 'false');
    document.body.classList.add('locked');
    document.body.style.overflow = 'hidden';
  }

  document.querySelectorAll('[data-select-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const role = btn.getAttribute('data-select-role');
      applyGuest(role);
      showEnvelopeScreen();
    });
  });

  document.getElementById('back-to-role-btn')?.addEventListener('click', showRoleScreen);
  document.getElementById('change-role-footer-btn')?.addEventListener('click', showRoleScreen);

  function openInvitation() {
    if (isOpening) return;
    isOpening = true;
    envelope.classList.add('opening');
    launchGoldConfetti();

    setTimeout(() => {
      envelopeScreen.classList.add('hidden');
      envelopeScreen.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('locked');
      document.body.style.overflow = '';
      invitationContent.setAttribute('aria-hidden', 'false');
      invitationContent.classList.add('visible');
      revealVisibleSections();
    }, 1050);
  }

  function replayEnvelope() {
    window.scrollTo({ top: 0, behavior: 'instant' });
    showEnvelopeScreen();
  }

  openSeal.addEventListener('click', (e) => {
    e.stopPropagation();
    openInvitation();
  });
  envelope.addEventListener('click', openInvitation);
  envelope.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openInvitation();
    }
  });
  document.getElementById('replay-envelope-btn')?.addEventListener('click', replayEnvelope);

  /* ===================================================
     COUNTDOWN TIMER
  =================================================== */
  function getEventDateTime() {
    const [y, m, d] = (config.date || '2026-12-22').split('-').map(Number);
    const [hh, mm] = (config.time || '14:00').split(':').map(Number);
    return new Date(y, (m || 12) - 1, d || 22, Number.isNaN(hh) ? 14 : hh, Number.isNaN(mm) ? 0 : mm, 0);
  }

  function pad(n) {
    return String(Math.max(0, n)).padStart(2, '0');
  }

  function updateCountdown() {
    const target = getEventDateTime().getTime();
    const now = Date.now();
    const diff = target - now;

    const heading = document.getElementById('countdown-heading');
    const daysEl = document.getElementById('cd-days');
    const hoursEl = document.getElementById('cd-hours');
    const minsEl = document.getElementById('cd-mins');
    const secsEl = document.getElementById('cd-secs');

    if (!daysEl) return;

    if (diff <= 0) {
      if (heading) {
        heading.textContent =
          Math.abs(diff) < 1000 * 60 * 60 * 12
            ? 'The Celebration Is Happening Today!'
            : 'Thank You for Celebrating With Us!';
      }
      daysEl.textContent = '00';
      hoursEl.textContent = '00';
      minsEl.textContent = '00';
      secsEl.textContent = '00';
      return;
    }

    if (heading) heading.textContent = 'Countdown to the Celebration';

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    daysEl.textContent = pad(days);
    hoursEl.textContent = pad(hours);
    minsEl.textContent = pad(mins);
    secsEl.textContent = pad(secs);
  }

  setInterval(updateCountdown, 1000);

  /* ===================================================
     ADD TO CALENDAR (.ics)
  =================================================== */
  function toICSDate(dt) {
    return (
      dt.getFullYear().toString() +
      pad(dt.getMonth() + 1) +
      pad(dt.getDate()) +
      'T' +
      pad(dt.getHours()) +
      pad(dt.getMinutes()) +
      '00'
    );
  }

  function escapeICS(str) {
    return String(str || '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');
  }

  document.getElementById('add-calendar-btn')?.addEventListener('click', () => {
    const start = getEventDateTime();
    const end = new Date(start.getTime() + 2.5 * 60 * 60 * 1000);
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//BVCITS//Christmas Invitation//EN',
      'BEGIN:VEVENT',
      `UID:bvcits-christmas-${Date.now()}@bvcits`,
      `DTSTAMP:${toICSDate(new Date())}`,
      `DTSTART:${toICSDate(start)}`,
      `DTEND:${toICSDate(end)}`,
      `SUMMARY:${escapeICS('BVCITS ' + config.title)}`,
      `LOCATION:${escapeICS(config.venue)}`,
      `DESCRIPTION:${escapeICS(`Cordial invitation to ${config.title} at BVCITS, organized by ${config.organizer}. Contact: ${config.contact}`)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'BVCITS-Christmas-Celebrations-2026.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
    showToast('Calendar invite downloaded');
  });

  /* ===================================================
     PRINT & SHARE
  =================================================== */
  document.getElementById('print-btn')?.addEventListener('click', () => {
    window.print();
  });

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
        showToast(successMsg);
      } catch {
        showToast('Please copy the URL from the address bar');
      }
      area.remove();
    }
  }

  document.getElementById('footer-share-btn')?.addEventListener('click', () => {
    copyText(buildShareUrl(currentGuest), 'Invitation link copied to clipboard');
  });

  document.querySelectorAll('[data-copy-guest]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const guest = btn.getAttribute('data-copy-guest');
      const label = getGuestDetails(guest).envelopeTo;
      copyText(buildShareUrl(guest), `Link copied for ${label}`);
    });
  });

  /* ===================================================
     MODALS (RSVP & CUSTOMIZE)
  =================================================== */
  function openModal(modal) {
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    modal.hidden = true;
    const overlayActive =
      !roleScreen.classList.contains('hidden') || !envelopeScreen.classList.contains('hidden');
    document.body.style.overflow = overlayActive ? 'hidden' : '';
  }

  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', () => {
      const modal = el.closest('.modal');
      if (modal) closeModal(modal);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!rsvpModal.hidden) closeModal(rsvpModal);
      if (!customizeModal.hidden) closeModal(customizeModal);
    }
  });

  // RSVP Modal
  document.getElementById('rsvp-open-btn')?.addEventListener('click', () => {
    rsvpForm.hidden = false;
    rsvpSuccess.hidden = true;
    openModal(rsvpModal);
  });

  rsvpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const role = rsvpRole.value;
    const attendance =
      rsvpForm.querySelector('input[name="attendance"]:checked')?.value || 'Gladly Attending';
    const note = rsvpMessage.value.trim();

    rsvpSummary.textContent = note
      ? `${role} — ${attendance}: “${note}”`
      : `${role} — ${attendance}.`;

    rsvpForm.hidden = true;
    rsvpSuccess.hidden = false;
    launchGoldConfetti();
  });

  copyRsvpBtn.addEventListener('click', () => {
    const role = rsvpRole.value;
    const attendance =
      rsvpForm.querySelector('input[name="attendance"]:checked')?.value || 'Gladly Attending';
    const note = rsvpMessage.value.trim();
    const lines = [
      `BVCITS ${config.title} — RSVP`,
      `From: ${role}`,
      `Status: ${attendance}`,
    ];
    if (note) lines.push(`Message: ${note}`);
    copyText(lines.join('\n'), 'Response copied for WhatsApp');
  });

  // Customize Modal
  function populateCustomizeForm() {
    document.getElementById('cfg-date').value = config.date;
    document.getElementById('cfg-time').value = config.time;
    document.getElementById('cfg-venue').value = config.venue;
    document.getElementById('cfg-organizer').value = config.organizer;
    document.getElementById('cfg-department').value = config.department;
    document.getElementById('cfg-contact').value = config.contact;
    document.getElementById('cfg-title').value = config.title;
    document.getElementById('cfg-chairman').value = config.chairmanName;
    document.getElementById('cfg-principal').value = config.principalName;
    document.getElementById('cfg-ao').value = config.aoName;
  }

  customizeToggle.addEventListener('click', () => {
    populateCustomizeForm();
    openModal(customizeModal);
  });

  customizeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveConfig({
      date: document.getElementById('cfg-date').value,
      time: document.getElementById('cfg-time').value,
      venue: document.getElementById('cfg-venue').value.trim() || DEFAULT_CONFIG.venue,
      organizer: document.getElementById('cfg-organizer').value.trim() || DEFAULT_CONFIG.organizer,
      department: document.getElementById('cfg-department').value.trim(),
      contact: document.getElementById('cfg-contact').value.trim(),
      title: document.getElementById('cfg-title').value.trim() || DEFAULT_CONFIG.title,
      chairmanName: document.getElementById('cfg-chairman').value.trim(),
      principalName: document.getElementById('cfg-principal').value.trim(),
      aoName: document.getElementById('cfg-ao').value.trim(),
    });
    applyConfigToDOM();
    closeModal(customizeModal);
    showToast('Invitation updated');
  });

  resetCfgBtn.addEventListener('click', () => {
    saveConfig(DEFAULT_CONFIG);
    populateCustomizeForm();
    applyConfigToDOM();
    showToast('Defaults restored');
  });

  /* ===================================================
     TOAST
  =================================================== */
  let toastTimeout = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2600);
  }

  /* ===================================================
     SCROLL REVEALS
  =================================================== */
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  function revealVisibleSections() {
    document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));
  }

  /* ===================================================
     AMBIENT SNOWFALL CANVAS
  =================================================== */
  const snowCanvas = document.getElementById('snow-canvas');
  const snowCtx = snowCanvas.getContext('2d');
  let snowflakes = [];

  function resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    snowCanvas.width = window.innerWidth * dpr;
    snowCanvas.height = window.innerHeight * dpr;
    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    confettiCanvas.width = window.innerWidth * dpr;
    confettiCanvas.height = window.innerHeight * dpr;
    confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createSnowflakes() {
    const count = Math.min(72, Math.floor(window.innerWidth / 18));
    snowflakes = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 2.4 + 0.8,
      speedY: Math.random() * 0.65 + 0.28,
      drift: Math.random() * 0.5 - 0.25,
      phase: Math.random() * Math.PI * 2,
      alpha: Math.random() * 0.45 + 0.22,
      gold: Math.random() < 0.22,
    }));
  }

  function drawSnow() {
    snowCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (snowEnabled) {
      for (const f of snowflakes) {
        f.y += f.speedY;
        f.phase += 0.01;
        f.x += f.drift + Math.sin(f.phase) * 0.25;

        if (f.y > window.innerHeight + 8) {
          f.y = -8;
          f.x = Math.random() * window.innerWidth;
        }
        if (f.x > window.innerWidth + 8) f.x = -8;
        if (f.x < -8) f.x = window.innerWidth + 8;

        snowCtx.beginPath();
        snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        snowCtx.fillStyle = f.gold
          ? `rgba(244, 223, 155, ${f.alpha})`
          : `rgba(255, 250, 240, ${f.alpha})`;
        snowCtx.fill();
      }
    }
    requestAnimationFrame(drawSnow);
  }

  snowToggle.addEventListener('click', () => {
    snowEnabled = !snowEnabled;
    snowToggle.setAttribute('aria-pressed', String(snowEnabled));
    showToast(snowEnabled ? 'Snowfall enabled' : 'Snowfall paused');
  });

  /* ===================================================
     GOLDEN CONFETTI BURST
  =================================================== */
  const confettiCanvas = document.getElementById('confetti-canvas');
  const confettiCtx = confettiCanvas.getContext('2d');
  let particles = [];
  let confettiRunning = false;

  function launchGoldConfetti() {
    const colors = ['#f6e29c', '#d4af37', '#fff8e1', '#b4283c', '#2d8a68'];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.45;

    for (let i = 0; i < 65; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 2.5;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.2,
        w: Math.random() * 7 + 4,
        h: Math.random() * 4 + 3,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        color: colors[i % colors.length],
        life: 1,
      });
    }

    if (!confettiRunning) {
      confettiRunning = true;
      requestAnimationFrame(drawConfetti);
    }
  }

  function drawConfetti() {
    confettiCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter((p) => p.life > 0);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.vx *= 0.99;
      p.rot += p.vRot;
      p.life -= 0.012;

      confettiCtx.save();
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate(p.rot);
      confettiCtx.globalAlpha = Math.max(0, p.life);
      confettiCtx.fillStyle = p.color;
      confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      confettiCtx.restore();
    }

    if (particles.length > 0) {
      requestAnimationFrame(drawConfetti);
    } else {
      confettiRunning = false;
    }
  }

  /* ===================================================
     GENTLE FESTIVE CHIMES (WEB AUDIO API)
  =================================================== */
  const MELODY_NOTES = [
    // Soft music-box chime inspired by "We Wish You a Merry Christmas"
    [392.0, 0.35], [523.25, 0.35], [523.25, 0.2], [587.33, 0.2],
    [523.25, 0.2], [493.88, 0.2], [440.0, 0.35], [440.0, 0.35],
    [440.0, 0.35], [587.33, 0.35], [587.33, 0.2], [659.25, 0.2],
    [587.33, 0.2], [523.25, 0.2], [493.88, 0.35], [392.0, 0.35],
    [392.0, 0.35], [659.25, 0.35], [659.25, 0.2], [698.46, 0.2],
    [659.25, 0.2], [587.33, 0.2], [523.25, 0.35], [440.0, 0.35],
    [392.0, 0.2], [392.0, 0.2], [440.0, 0.35], [587.33, 0.35],
    [493.88, 0.35], [523.25, 0.75],
  ];

  function playBellNote(freq, startTime, dur) {
    const osc = audioCtx.createOscillator();
    const harmonic = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, startTime);

    const hGain = audioCtx.createGain();
    hGain.gain.setValueAtTime(0.08, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.06, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur + 0.65);

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(startTime);
    harmonic.start(startTime);
    osc.stop(startTime + dur + 0.7);
    harmonic.stop(startTime + dur + 0.7);
  }

  function scheduleMelodyLoop() {
    if (!chimePlaying || !audioCtx) return;
    let cursor = audioCtx.currentTime + 0.08;
    for (const [freq, dur] of MELODY_NOTES) {
      playBellNote(freq, cursor, dur);
      cursor += dur + 0.06;
    }
    const loopMs = (cursor - audioCtx.currentTime + 1.4) * 1000;
    chimeTimer = setTimeout(scheduleMelodyLoop, loopMs);
  }

  musicToggle.addEventListener('click', () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      showToast('Audio chimes are not supported in this browser');
      return;
    }

    if (!chimePlaying) {
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      chimePlaying = true;
      musicToggle.setAttribute('aria-pressed', 'true');
      musicIcon.textContent = '♫';
      scheduleMelodyLoop();
      showToast('Festive chimes playing');
    } else {
      chimePlaying = false;
      clearTimeout(chimeTimer);
      musicToggle.setAttribute('aria-pressed', 'false');
      musicIcon.textContent = '♪';
      showToast('Chimes muted');
    }
  });

  /* ===================================================
     INIT
  =================================================== */
  const params = new URLSearchParams(window.location.search);
  const initialGuest = params.get('guest');
  const hasDirectGuest = Boolean(initialGuest && VALID_GUESTS.includes(initialGuest));
  if (hasDirectGuest) {
    currentGuest = initialGuest;
  }

  resizeCanvases();
  createSnowflakes();
  drawSnow();
  window.addEventListener('resize', () => {
    resizeCanvases();
    createSnowflakes();
  });

  applyConfigToDOM();

  if (hasDirectGuest) {
    showEnvelopeScreen();
  } else {
    showRoleScreen();
  }
})();
