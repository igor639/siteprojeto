// Shared interactions for the static site and its legal-information pages.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionDuration = { fast: 150, base: 220, enter: 260 };
const motionCurve = 'cubic-bezier(.2,.8,.2,1)';

document.documentElement.classList.add('js-enabled');
const actionAnimations = new WeakMap();

function playMotion(element, frames, duration = motionDuration.base) {
  if (!element || reduceMotion.matches || typeof element.animate !== 'function') return;
  actionAnimations.get(element)?.cancel();
  const animation = element.animate(frames, { duration, easing: motionCurve, fill: 'none' });
  actionAnimations.set(element, animation);
}

function setPointerOrigin(source, target, event) {
  if (!source || !target || !event || !event.detail) return;
  const rect = target.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
  const y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
  target.style.setProperty('--origin-x', `${x}px`);
  target.style.setProperty('--origin-y', `${y}px`);
}

// Mobile navigation: keyboard, pointer, Escape, outside click and responsive state.
const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');
const mobileNav = window.matchMedia('(max-width: 768px)');

function setMenuOpen(open, event) {
  if (!menuToggle || !nav) return;
  const shouldOpen = Boolean(open && mobileNav.matches);
  if (shouldOpen && event) setPointerOrigin(menuToggle, nav, event);
  nav.classList.toggle('active', shouldOpen);
  menuToggle.classList.toggle('active', shouldOpen);
  menuToggle.setAttribute('aria-expanded', String(shouldOpen));
  menuToggle.setAttribute('aria-label', shouldOpen ? 'Fechar menu principal' : 'Abrir menu principal');
  if (mobileNav.matches) nav.inert = !shouldOpen;
  else nav.inert = false;
}

if (menuToggle && nav) {
  nav.inert = mobileNav.matches;
  menuToggle.addEventListener('click', event => setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true', event));
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenuOpen(false)));
  document.addEventListener('click', event => {
    if (mobileNav.matches && nav.classList.contains('active') && !nav.contains(event.target) && !menuToggle.contains(event.target)) {
      setMenuOpen(false);
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('active')) {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });
  mobileNav.addEventListener('change', () => setMenuOpen(false));
}

// Single-open FAQ. Native buttons and explicit ARIA states preserve keyboard semantics.
const faqButtons = [...document.querySelectorAll('.faq-question[aria-controls]')];
const faqAnimations = new WeakMap();
const faqIconAnimations = new WeakMap();

function animateFaq(answer, open) {
  const currentHeight = answer.getBoundingClientRect().height;
  const activeAnimation = faqAnimations.get(answer);
  if (activeAnimation) activeAnimation.cancel();
  answer.style.height = `${currentHeight}px`;
  answer.style.opacity = open ? '0' : '1';
  answer.classList.toggle('is-open', open);
  answer.setAttribute('aria-hidden', String(!open));
  if (open) answer.closest('.faq-item')?.classList.add('active');
  else answer.closest('.faq-item')?.classList.remove('active');

  const targetHeight = open ? answer.scrollHeight : 0;
  if (reduceMotion.matches || typeof answer.animate !== 'function') {
    answer.style.height = open ? 'auto' : '0px';
    answer.style.opacity = open ? '1' : '0';
    return;
  }
  const animation = answer.animate(
    [
      { height: `${currentHeight}px`, opacity: open ? 0 : 1, transform: open ? 'scale(.985)' : 'scale(1)' },
      { height: `${targetHeight}px`, opacity: open ? 1 : 0, transform: open ? 'scale(1)' : 'scale(.985)' }
    ],
    { duration: motionDuration.base, easing: motionCurve }
  );
  faqAnimations.set(answer, animation);
  animation.onfinish = () => {
    if (faqAnimations.get(answer) !== animation) return;
    answer.style.height = open ? 'auto' : '0px';
    answer.style.opacity = open ? '1' : '0';
    faqAnimations.delete(answer);
  };
}

faqButtons.forEach(button => {
  const answer = document.getElementById(button.getAttribute('aria-controls'));
  if (!answer) return;
  answer.style.height = '0px';
  answer.style.opacity = '0';
  answer.setAttribute('aria-hidden', 'true');
  button.addEventListener('click', event => {
    const willOpen = button.getAttribute('aria-expanded') !== 'true';
    faqButtons.forEach(other => {
      const otherAnswer = document.getElementById(other.getAttribute('aria-controls'));
      if (!otherAnswer) return;
      if (other !== button && other.getAttribute('aria-expanded') === 'true') {
        other.setAttribute('aria-expanded', 'false');
        animateFaq(otherAnswer, false);
      }
    });
    button.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) setPointerOrigin(button, answer, event);
    const icon = button.querySelector('.faq-icon');
    if (icon && !reduceMotion.matches && typeof icon.animate === 'function') {
      faqIconAnimations.get(icon)?.cancel();
      const iconAnimation = icon.animate(
        [{ scale: '1 1' }, { scale: '.94 1.1' }, { scale: '1.06 1' }],
        { duration: motionDuration.base, easing: motionCurve }
      );
      faqIconAnimations.set(icon, iconAnimation);
    }
    animateFaq(answer, willOpen);
  });
});

// Header elevation is tied to scroll position, without continuous layout work.
const header = document.querySelector('.header');
let headerFrame = 0;
if (header) {
  const updateHeader = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 40);
    headerFrame = 0;
  };
  window.addEventListener('scroll', () => {
    if (!headerFrame) headerFrame = window.requestAnimationFrame(updateHeader);
  }, { passive: true });
  updateHeader();
}

// Scroll reveals only when IntersectionObserver is available; content remains visible otherwise.
const revealElements = [...document.querySelectorAll('.step, .diferencial, .depoimento, .docs-box, .faq-item, .cta-text, .cta-card')];
if (reduceMotion.matches || !('IntersectionObserver' in window)) {
  revealElements.forEach(element => element.classList.add('is-visible'));
} else if (revealElements.length) {
  revealElements.forEach((element, index) => {
    element.style.setProperty('--reveal-delay', `${(index % 5) * 45}ms`);
    element.classList.add('reveal');
  });
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
  revealElements.forEach(element => observer.observe(element));
}

// Small, interruptible button feedback. No optional tracker is loaded by this site.
document.querySelectorAll('button, .btn').forEach(element => {
  element.addEventListener('pointerdown', event => setPointerOrigin(element, element, event));
  element.addEventListener('click', () => {
    playMotion(element, [
      { transform: 'scale(1)' },
      { transform: 'scale(.975)' },
      { transform: 'scale(1.045)' },
      { transform: 'scale(1)' }
    ], motionDuration.enter);
  });
});

// Consent UI: stores only the visitor's choice in localStorage. No analytics/marketing
// integrations exist in this source, so accepting a category does not load a tracker.
const consentKey = 'impacto-jovem-consent-v1';
const banner = document.getElementById('cookieBanner');
const manageCookies = document.getElementById('manageCookies');
const preferences = document.getElementById('cookiePreferences');
const status = document.getElementById('cookieStatus');
const analyticsBox = document.getElementById('analyticsConsent');
const marketingBox = document.getElementById('marketingConsent');
const customizeButton = document.getElementById('customizeCookies');
const saveButton = document.getElementById('saveCookies');
const closeButton = document.getElementById('closeCookieBanner');
let returnFocus = null;

function readConsent() {
  try {
    const value = JSON.parse(window.localStorage.getItem(consentKey) || 'null');
    return value && value.version === 1 ? value : null;
  } catch {
    return null;
  }
}

function openConsentPanel({ custom = false, trigger = null, event = null } = {}) {
  if (!banner) return;
  returnFocus = trigger || null;
  if (trigger && event) setPointerOrigin(trigger, banner, event);
  const currentChoice = readConsent();
  if (analyticsBox) analyticsBox.checked = Boolean(currentChoice?.analytics);
  if (marketingBox) marketingBox.checked = Boolean(currentChoice?.marketing);
  banner.hidden = false;
  banner.classList.remove('is-confirmed');
  status.textContent = '';
  closeButton?.setAttribute('hidden', '');
  banner.querySelectorAll('.cookie-actions .cookie-button').forEach(button => button.removeAttribute('hidden'));
  preferences.hidden = !custom;
  customizeButton?.setAttribute('aria-expanded', String(custom));
  if (custom) {
    saveButton?.removeAttribute('hidden');
    analyticsBox?.focus();
  } else {
    saveButton?.setAttribute('hidden', '');
  }
}

function storeConsent(analytics, marketing) {
  const consent = { version: 1, necessary: true, analytics: Boolean(analytics), marketing: Boolean(marketing), savedAt: new Date().toISOString() };
  try {
    window.localStorage.setItem(consentKey, JSON.stringify(consent));
  } catch {
    status.textContent = 'Não foi possível salvar a preferência neste navegador. Você pode ajustar as configurações de armazenamento do navegador e tentar novamente.';
    return;
  }
  if (analyticsBox) analyticsBox.checked = consent.analytics;
  if (marketingBox) marketingBox.checked = consent.marketing;
  preferences.hidden = true;
  customizeButton?.setAttribute('aria-expanded', 'false');
  banner.classList.add('is-confirmed');
  status.textContent = 'Preferências salvas neste navegador. Nenhum rastreador opcional está configurado para carregar.';
  banner.querySelectorAll('.cookie-actions .cookie-button').forEach(button => button.setAttribute('hidden', ''));
  closeButton?.removeAttribute('hidden');
  closeButton?.focus();
}

if (banner) {
  const saved = readConsent();
  if (!saved) banner.hidden = false;
  else {
    if (analyticsBox) analyticsBox.checked = saved.analytics;
    if (marketingBox) marketingBox.checked = saved.marketing;
  }
  document.getElementById('acceptCookies')?.addEventListener('click', () => storeConsent(true, true));
  document.getElementById('rejectCookies')?.addEventListener('click', () => storeConsent(false, false));
  customizeButton?.addEventListener('click', () => {
    const isExpanded = customizeButton.getAttribute('aria-expanded') === 'true';
    preferences.hidden = isExpanded;
    customizeButton.setAttribute('aria-expanded', String(!isExpanded));
    saveButton.hidden = isExpanded;
    if (!isExpanded) analyticsBox?.focus();
  });
  saveButton?.addEventListener('click', () => storeConsent(analyticsBox?.checked, marketingBox?.checked));
  closeButton?.addEventListener('click', () => {
    banner.hidden = true;
    if (returnFocus && returnFocus !== document.body && document.contains(returnFocus)) returnFocus.focus();
    else (document.getElementById('main-content') || document.getElementById('legal-content'))?.focus();
  });
  manageCookies?.addEventListener('click', event => openConsentPanel({ custom: true, trigger: manageCookies, event }));
}
