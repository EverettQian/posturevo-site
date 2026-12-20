import { gsap } from 'gsap';
import { createIcons, createElement, ArrowDown, ArrowUp, ArrowUpRight, Rotate3d, RotateCcw, Layers, ChevronLeft, ChevronRight, Menu, Plus, X } from 'lucide';
import { viewer, field } from './viewer.js';
import { copy, chartData } from './copy.js';

const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const iconSet = { ArrowDown, ArrowUp, ArrowUpRight, Rotate3d, RotateCcw, Layers, ChevronLeft, ChevronRight, Menu, Plus, X };
createIcons({ icons: iconSet });

const nav = $('nav');
const burger = $('.burger');
const languageButtons = all('[data-language]');
let language = 'en';
let phase = 'before';
let capability = 'rehab';
let chartMode = 'pre';
let demoState = 'neutral';

function menu(open) {
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.replaceChildren(createElement(open ? X : Menu));
}

burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!burger.contains(event.target) && nav.classList.contains('open')) menu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') menu(false);
});
nav.addEventListener('click', event => {
  if (event.target.closest('a')) menu(false);
});

function text(key) {
  return copy[language][key] ?? copy.zh[key] ?? key;
}

function renderLanguage(next) {
  language = next;
  const dictionary = copy[language];
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  document.title = dictionary.title;
  $('meta[name="description"]').content = dictionary.description;
  all('[data-copy]').forEach(element => {
    const value = dictionary[element.dataset.copy];
    if (value === undefined) return;
    if (/<br\s*\/?\s*>|&nbsp;/.test(value)) element.innerHTML = value;
    else element.textContent = value;
  });
  all('[data-copy-aria]').forEach(element => {
    const value = dictionary[element.dataset.copyAria];
    if (value !== undefined) {
      element.setAttribute(element.tagName === 'NAV' ? 'aria-label' : 'aria-label', value);
      if (element.title) element.title = value;
    }
  });
  all('[data-copy-alt]').forEach(element => {
    const value = dictionary[element.dataset.copyAlt];
    if (value !== undefined) element.alt = value;
  });
  languageButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === language)));
  renderDemo(demoState);
  renderPhase(phase, capability, false);
  drawChart(chartMode, false);
  $('.toggle span').textContent = text(current === 2 ? 'product.collapse' : 'product.explode');
}

languageButtons.forEach(button => button.addEventListener('click', () => renderLanguage(button.dataset.language)));

const demoReadings = {
  neutral: { values: [2, 2, 1], widths: [12, 12, 7], status: 'demo.statusReady', detail: 'demo.statusReadyDetail', chip: 'demo.quiet', className: '' },
  forward: { values: [13, 10, 7], widths: [78, 61, 42], status: 'demo.statusCue', detail: 'demo.statusCueDetail', chip: 'demo.vibrate', className: 'is-alert' },
  side: { values: [8, 11, 9], widths: [48, 66, 54], status: 'demo.statusSide', detail: 'demo.statusSideDetail', chip: 'demo.vibrate', className: 'is-alert' }
};

function renderDemo(nextState) {
  demoState = nextState;
  const reading = demoReadings[demoState];
  all('[data-demo]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.demo === demoState)));
  all('.reading-row').forEach((row, index) => {
    row.querySelector('strong').textContent = `${reading.values[index]}°`;
    row.querySelector('.reading-track i').style.setProperty('--reading-width', `${reading.widths[index]}%`);
  });
  const panel = $('.demo-readout');
  const feedback = $('.feedback-state');
  panel.dataset.state = demoState;
  feedback.classList.toggle('is-alert', reading.className === 'is-alert');
  feedback.classList.toggle('is-side', reading.className === 'is-side');
  $('.feedback-state strong').textContent = text(reading.status);
  $('.feedback-state small').textContent = text(reading.detail);
  $('.feedback-chip').textContent = text(reading.chip);
}

all('[data-demo]').forEach(button => button.addEventListener('click', () => renderDemo(button.dataset.demo)));
renderDemo('neutral');

function animatePanel(element) {
  if (!element || reducedMotion) return;
  gsap.fromTo(element, { opacity: .35, y: 10, filter: 'blur(4px)' }, {
    opacity: 1, y: 0, filter: 'blur(0px)', duration: .38, ease: 'power2.out', overwrite: true
  });
}

function renderPhase(nextPhase, nextCapability = capability, animate = true) {
  phase = nextPhase;
  capability = nextCapability;
  const isBefore = phase === 'before';
  const selectedCapability = isBefore ? 'before' : capability;
  const prefix = selectedCapability === 'before' ? 'before' : selectedCapability;
  const panel = $('.phase-panel');
  all('.phase-tab').forEach(button => {
    const selected = button.dataset.phase === phase;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
  });
  $('.phase-panel').setAttribute('aria-labelledby', `phase-${phase}-tab`);
  const capabilityTabs = $('.capability-switch');
  capabilityTabs.hidden = isBefore;
  all('[data-capability]').forEach(button => {
    const selected = button.dataset.capability === capability;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
  });
  if (!isBefore) panel.setAttribute('aria-labelledby', `capability-${capability}-tab`);
  $('.phase-kicker span').textContent = text(`use.${prefix === 'before' ? 'beforeKicker' : 'afterKicker'}`);
  $('.phase-title').textContent = text(prefix === 'before' ? 'use.beforeTitle' : prefix === 'rehab' ? 'use.rehabTitle' : 'use.trendTitle');
  $('.phase-summary').textContent = text(prefix === 'before' ? 'use.beforeCoreSummary' : prefix === 'rehab' ? 'use.rehabSummary' : 'use.trendSummary');
  $('.hardware-copy').textContent = text(prefix === 'before' ? 'use.beforeHardware' : prefix === 'rehab' ? 'use.rehabHardware' : 'use.trendHardware');
  $('.software-copy').textContent = text(prefix === 'before' ? 'use.beforeAppCore' : prefix === 'rehab' ? 'use.rehabSoftware' : 'use.trendSoftware');
  $('.mode-note span').textContent = text(prefix === 'before' ? 'use.beforeNote' : prefix === 'rehab' ? 'use.rehabModeNote' : 'use.trendModeNote');
  all('[data-capability]').forEach((button, index) => {
    button.textContent = text(index === 0 ? 'use.rehabCoreTab' : 'use.trendCoreTab');
  });
  chartMode = prefix === 'before' ? 'pre' : prefix === 'rehab' ? 'rehab' : 'trend';
  drawChart(chartMode, animate);
  if (animate) animatePanel(panel);
}

all('.phase-tab').forEach(button => button.addEventListener('click', () => {
  renderPhase(button.dataset.phase, button.dataset.phase === 'before' ? capability : 'rehab');
}));
all('[data-capability]').forEach(button => button.addEventListener('click', () => {
  renderPhase('after', button.dataset.capability);
}));
function wireTabKeys(selector) {
  const tabs = all(selector);
  tabs.forEach((tab, index) => tab.addEventListener('keydown', event => {
    let next = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    tabs[next].focus();
    tabs[next].click();
  }));
}
wireTabKeys('.phase-tab');
wireTabKeys('[data-capability]');
renderPhase('before', 'rehab', false);

const chapterSections = all('[data-chapter-section]');
const chapterLinks = all('[data-chapter-link]');
if ('IntersectionObserver' in window) {
  const chapterObserver = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    chapterLinks.forEach(link => {
      if (link.dataset.chapterLink === visible.target.id) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-24% 0px -58% 0px', threshold: [0, .1, .25, .5, .75, 1] });
  chapterSections.forEach(section => chapterObserver.observe(section));
}

function drawChart(mode, animate = true) {
  const labels = text(`chart.${mode}Labels`);
  const ticks = text(`chart.${mode}Ticks`);
  const title = text(`chart.${mode}Title`);
  const note = text(`chart.${mode}Note`);
  const data = chartData[mode];
  const colors = ['#65caff', '#dddff6', '#83ddbb'];
  $('figcaption strong').textContent = title;
  $('.legend').innerHTML = labels.map((label, index) => `<span style="--color:${colors[index]}">${label}</span>`).join('');
  $('.ticks').innerHTML = ticks.map(tick => `<span>${tick}</span>`).join('');
  $('.insight').textContent = note;
  const lineMarkup = data.values.map((row, index) => {
    const points = row.map((value, pointIndex) => [480 * pointIndex / Math.max(1, row.length - 1), 153 - value * data.scale]);
    return `<polyline class="plot-line" points="${points.map(point => point.join(',')).join(' ')}" stroke="${colors[index]}" fill="none" stroke-width="2.4" stroke-linejoin="round"/>` +
      points.map(([x, y]) => `<circle class="plot-point" cx="${x}" cy="${y}" r="3" fill="${colors[index]}"/>`).join('');
  }).join('');
  const axis = data.axis.map(label => `<span>${label}</span>`).join('');
  $('.graph').innerHTML = `<div class="axis" aria-hidden="true">${axis}</div><svg role="img" aria-label="${title}. ${note}" viewBox="0 0 480 160" preserveAspectRatio="none"><path d="M0 18H480M0 63H480M0 108H480M0 153H480" stroke="#ffffff24"/>${lineMarkup}</svg>`;
  if (animate && !reducedMotion) {
    const lines = all('.plot-line', $('.graph'));
    lines.forEach(line => {
      const length = line.getTotalLength();
      gsap.fromTo(line, { strokeDasharray: length, strokeDashoffset: length }, {
        strokeDashoffset: 0, duration: .8, delay: .05, ease: 'power2.out', overwrite: true
      });
    });
    gsap.fromTo($('.insight'), { opacity: .25, y: 5 }, { opacity: 1, y: 0, duration: .32, ease: 'power2.out' });
  }
}

all('.modes button').forEach((button, index) => button.addEventListener('click', () => {
  const mode = index ? 'rehab' : 'pre';
  drawChart(mode);
}));
drawChart('pre', false);

field($('#field'));
const jump = index => {
  const point = [0, .59, 1][index];
  manualProgress = point;
  if (travel > 1) window.scrollTo({ top: start + travel * point, behavior: reducedMotion ? 'instant' : 'smooth' });
  else progress(point);
};
const heroView = viewer('.hero-view', 'hero', () => jump(1));
const modelView = viewer('.disassembly', 'detail', () => jump((current + 1) % 3));
const device = $('#device');
const sticky = $('.sticky');
const deviceSteps = all('.steps button');
const navLinks = all('[data-chapter-link]');
const motion = { progress: 0 };
let current = -1;
let travel = 0;
let start = 0;
let manualProgress = 0;
let previousProgress = -1;
let scheduledScroll = false;

function syncModel(progressValue) {
  const index = progressValue < .28 ? 0 : progressValue < .72 ? 1 : 2;
  modelView(progressValue);
  if (index !== current) {
    current = index;
    deviceSteps.forEach((button, stepIndex) => {
      button.setAttribute('aria-expanded', String(index === stepIndex));
      button.setAttribute('aria-disabled', String(index === stepIndex));
      button.nextElementSibling.hidden = index !== stepIndex;
    });
    $('.toggle span').textContent = text(index === 2 ? 'product.collapse' : 'product.explode');
    if (!reducedMotion) animatePanel(deviceSteps[index].nextElementSibling);
  }
}

function progress(value) {
  if (Math.abs(value - previousProgress) < .00001) return;
  previousProgress = value;
  if (reducedMotion) {
    syncModel(value);
    return;
  }
  gsap.to(motion, {
    progress: value,
    duration: Math.abs(value - motion.progress) > .15 ? .28 : .58,
    ease: 'power2.out', overwrite: true,
    onUpdate: () => syncModel(motion.progress)
  });
}

function updateScroll() {
  scheduledScroll = false;
  const value = travel > 1 ? gsap.utils.clamp(0, 1, (scrollY - start) / travel) : manualProgress;
  progress(value);
  const total = document.documentElement.scrollHeight - innerHeight;
  $('.reading-progress i').style.transform = `scaleX(${total > 0 ? scrollY / total : 0})`;
  let active = 0;
  navLinks.forEach((link, index) => {
    const section = $(link.getAttribute('href'));
    if (section && section.getBoundingClientRect().top < innerHeight * .45) active = index;
  });
  navLinks.forEach((link, index) => index === active ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current'));
}

function requestScrollUpdate() {
  if (scheduledScroll) return;
  scheduledScroll = true;
  requestAnimationFrame(updateScroll);
}

function measureDevice() {
  start = device.getBoundingClientRect().top + scrollY;
  travel = device.offsetHeight - sticky.offsetHeight;
  requestScrollUpdate();
}

new ResizeObserver(measureDevice).observe(device);
addEventListener('resize', measureDevice);
addEventListener('scroll', requestScrollUpdate, { passive: true });
measureDevice();
syncModel(0);

deviceSteps.forEach((button, index) => button.addEventListener('click', () => {
  if (index !== current) jump(index);
}));
$('.toggle').addEventListener('click', () => jump(current === 2 ? 0 : 2));
$('.toggle').addEventListener('keydown', event => {
  if (event.key === ' ') event.preventDefault();
});

const diagramDialog = $('.diagram-dialog');
all('[data-diagram-open]').forEach(button => button.addEventListener('click', () => {
  const figure = button.closest('figure');
  const image = figure.querySelector('img');
  const dialogImage = $('.diagram-dialog-image');
  dialogImage.src = image.src;
  dialogImage.alt = image.alt;
  $('.diagram-dialog-caption').textContent = figure.querySelector('figcaption').textContent;
  diagramDialog.showModal();
}));
$('.diagram-close').addEventListener('click', () => diagramDialog.close());
diagramDialog.addEventListener('click', event => {
  if (event.target === diagramDialog) diagramDialog.close();
});

if (!reducedMotion) {
  gsap.from('.intro > *', { opacity: 0, y: 18, filter: 'blur(6px)', duration: .8, stagger: .08, ease: 'power2.out', clearProps: 'all' });
  gsap.from('.hero-view', { opacity: 0, y: 16, scale: .985, duration: 1.05, delay: .12, ease: 'power2.out', clearProps: 'all' });
  const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    revealObserver.unobserve(entry.target);
    gsap.fromTo(entry.target.children, { opacity: 0, y: 20, filter: 'blur(5px)' }, {
      opacity: 1, y: 0, filter: 'blur(0px)', duration: .72, stagger: .09, ease: 'power2.out', clearProps: 'all'
    });
  }), { threshold: .18, rootMargin: '0px 0px -4% 0px' });
  all('.reveal').forEach(element => revealObserver.observe(element));
}

renderLanguage(language);
