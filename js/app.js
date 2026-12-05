import { profile, biography, education, career, experience, certifications, skills, projects } from './data.js?v=11';
import { createModal } from './modal.js';
import { initializeMotion } from './motion.js?v=8';
import { createResumeViewer } from './resume.js?v=3';
import { colorTrackDemo } from './color-track-demo.js';
import { ProjectDemoPlayer } from './project-demo-player.js?v=7';

// Data is rendered as text to keep edited content from becoming executable HTML.
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function tags(technologies) {
  const list = element('div', 'tags');
  technologies.forEach(technology => list.append(element('span', 'tag', technology)));
  return list;
}
function externalLink(label, href, className = '') {
  const link = element('a', className, label);
  link.href = href;
  if (!href.startsWith('mailto:') && !href.startsWith('assets/')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  return link;
}

const notice = document.querySelector('#notice-dialog');
const noticeModal = createModal(notice);
function showNotice(key) {
  const messages = {
    github: 'The GitHub profile URL has not been added yet.',
    linkedin: 'The LinkedIn profile URL has not been added yet.',
    email: 'The contact email address has not been added yet.',
  };
  document.querySelector('#notice-text').textContent = messages[key];
  noticeModal.open();
}

const openResume = createResumeViewer(document.querySelector('#resume-dialog'), profile.resume);
const labels = { github: 'GitHub', linkedin: 'LinkedIn', email: 'Email', resume: 'Resume' };
function profileAction(key, className = '', label = labels[key]) {
  let action;
  if (key === 'resume') {
    action = element('button', className, label);
    action.type = 'button';
    action.setAttribute('aria-haspopup', 'dialog');
    action.setAttribute('aria-controls', 'resume-dialog');
    action.addEventListener('click', openResume);
  } else if (profile[key]) {
    const href = key === 'email' ? `mailto:${profile[key]}` : profile[key];
    action = externalLink(label, href, className);
  } else {
    action = element('button', className, label);
    action.type = 'button';
    action.setAttribute('aria-label', `${label} — ${labels[key]} details coming soon`);
    action.addEventListener('click', () => showNotice(key));
  }
  return action;
}

document.querySelector('[data-profile-link="resume"]').append(profileAction('resume', 'button primary', 'Resume PDF'));
for (const key of ['github', 'linkedin', 'email']) {
  document.querySelector('[data-social-links]').append(profileAction(key, '', `${labels[key]} ↗`));
}
for (const key of ['email', 'linkedin', 'github', 'resume']) {
  const action = profileAction(key);
  if (!profile[key]) action.append(element('small', '', 'Coming soon'));
  action.append(element('span', 'contact-arrow', '↗'));
  document.querySelector('[data-contact-links]').append(action);
}
for (const key of ['github', 'linkedin']) {
  document.querySelector('[data-footer-links]').append(profileAction(key));
}

document.querySelector('#year').textContent = new Date().getFullYear();
document.querySelector('#profile-image').src = profile.portrait;
document.querySelector('#profile-image').alt = profile.portraitAlt;
document.querySelector('#portrait-caption').textContent = profile.portraitCaption;

document.querySelector('.hero-summary').textContent = biography.hero;
const aboutCopy = document.querySelector('.about-copy');
const aboutLink = aboutCopy.querySelector('a');
aboutCopy.replaceChildren(
  element('p', 'lead', biography.lead),
  ...biography.paragraphs.map(text => element('p', '', text)),
  aboutLink,
);

const educationCard = document.querySelector('.education-card');
educationCard.replaceChildren(
  element('h4', '', education.school),
  element('p', 'education-degree', education.degree),
  element('p', 'metadata', `${education.dates} · ${education.location}`),
);

document.querySelector('.experience .group-label').after(
  element('p', 'career-caption', `${career.company} · ${career.dates}`),
);
experience.forEach(item => {
  const article = element('article', 'experience-item');
  const top = element('div', 'experience-top');
  top.append(element('h4', '', item.title), element('span', 'mono metadata', item.dates));
  article.append(top, element('p', '', item.description));
  if (item.accomplishments.length) {
    const list = element('ul');
    item.accomplishments.forEach(text => list.append(element('li', '', text)));
    article.append(list);
  }
  article.append(tags(item.technologies));
  document.querySelector('#experience-list').append(article);
});

certifications.forEach(item => {
  const row = element('div', 'cert-item');
  row.append(element('span', 'cert-title', item.title));
  if (item.status) row.append(element('span', 'cert-status', item.status));
  document.querySelector('#certification-list').append(row);
});

skills.forEach(group => {
  const row = element('div', 'skill-row');
  row.append(element('h3', 'skill-category', group.category));
  const list = element('ul', 'skill-items');
  group.technologies.forEach(technology => list.append(element('li', '', technology)));
  row.append(list);
  document.querySelector('#skills-grid').append(row);
});

const projectDialog = document.querySelector('#project-dialog');
const detail = document.querySelector('#project-detail');
let activeDemoPlayer = null;
const projectModal = createModal(projectDialog, {
  onClose: () => {
    activeDemoPlayer?.destroy();
    activeDemoPlayer = null;
    detail.replaceChildren();
  },
});

function imageFigure(src, alt, caption) {
  const figure = element('figure', 'detail-media');
  const image = element('img');
  image.src = src;
  image.alt = alt || '';
  image.loading = 'lazy';
  figure.append(image);
  if (caption) figure.append(element('figcaption', '', caption));
  return figure;
}

function renderMedia(media) {
  if (media.type === 'image' || media.type === 'gif') return imageFigure(media.src, media.alt, media.caption);
  const figure = element('figure', 'detail-media');
  if (media.type === 'video') {
    const video = element('video');
    video.controls = true;
    video.preload = 'metadata';
    video.playsInline = true;
    video.src = media.src;
    if (media.poster) video.poster = media.poster;
    if (media.title) video.setAttribute('aria-label', media.title);
    if (media.captions) {
      const track = element('track');
      track.kind = 'captions';
      track.src = media.captions;
      track.srclang = 'en';
      track.label = 'English';
      video.append(track);
    }
    figure.append(video);
  } else if (media.type === 'youtube' && /^[\w-]{11}$/.test(media.videoId)) {
    const iframe = element('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${media.videoId}`;
    iframe.title = media.title || 'Project demonstration';
    iframe.loading = 'lazy';
    iframe.allow = 'fullscreen; picture-in-picture';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    figure.append(iframe);
  } else {
    const placeholder = element('div', 'media-placeholder');
    const icon = element('span', '', '▷');
    icon.setAttribute('aria-hidden', 'true');
    placeholder.append(icon, element('h3', '', media.title || 'Media placeholder'), element('p', '', 'MP4 / WebM / GIF / YouTube / image gallery'));
    figure.append(placeholder);
  }
  if (media.caption) figure.append(element('figcaption', '', media.caption));
  return figure;
}

function openProject(project, originEl) {
  detail.replaceChildren();
  const body = element('div', 'detail-body');
  const title = element('h2', '', project.title);
  title.id = 'dialog-title';
  const description = element('p', 'detail-lead', project.fullDescription);
  const cover = imageFigure(project.image, project.imageAlt, 'Concept diagram — project screenshot pending.');
  cover.classList.add('project-cover');
  // A primary player occupies the cover slot and uses the card image as its poster.
  const primary = project.media[0];
  const hasPrimaryPlayer = primary?.type === 'video' || (primary?.type === 'youtube' && /^[\w-]{11}$/.test(primary.videoId));
  if (hasPrimaryPlayer) {
    const player = renderMedia({ ...primary, poster: project.image }).firstElementChild;
    cover.firstElementChild.replaceWith(player);
    cover.querySelector('figcaption').textContent = primary.caption || primary.title || 'Project demonstration';
  }
  const isColorTrack = project.id === 'color-track';
  if (!isColorTrack) body.append(cover);
  const metaText = project.draft ? `${project.category} · Draft details` : `${project.category} · ${project.dates}`;
  body.append(element('span', 'detail-meta mono', metaText), title);
  if (isColorTrack) {
    activeDemoPlayer = ProjectDemoPlayer(colorTrackDemo);
    body.append(activeDemoPlayer.element);
  }
  body.append(description, tags(project.technologies));
  project.media.slice(hasPrimaryPlayer ? 1 : 0).forEach(media => body.append(renderMedia(media)));
  const grid = element('div', 'detail-grid');
  for (const [key, label] of [['goal', 'Problem & goal'], ['implementation', 'Technical implementation'], ['challenges', 'Challenges'], ['outcome', 'Outcome']]) {
    const section = element('section');
    section.append(element('h3', '', label), element('p', '', project[key]));
    grid.append(section);
  }
  body.append(grid);
  const links = element('div', 'detail-links');
  if (project.github) links.append(externalLink('GitHub repository ↗', project.github, 'button'));
  if (project.demo) links.append(externalLink('Live demonstration ↗', project.demo, 'button'));
  if (!project.github && !project.demo) links.append(element('p', 'placeholder-note', 'Repository and demo links to be added.'));
  body.append(links);
  detail.append(body);
  projectModal.open({ origin: originEl });
}

function buildFeaturedProject(project) {
  const article = element('article', 'featured-card');
  const visualWrap = element('button', 'featured-visual project-open');
  visualWrap.type = 'button';
  visualWrap.setAttribute('aria-label', `Explore ${project.title} interactive demo`);
  visualWrap.setAttribute('aria-haspopup', 'dialog');
  const image = element('img');
  image.src = project.image;
  image.alt = project.imageAlt;
  image.width = 640;
  image.height = 400;
  image.decoding = 'async';
  visualWrap.append(image);
  visualWrap.addEventListener('click', () => openProject(project, article));

  const info = element('div', 'featured-info');
  const kicker = element('div', 'project-meta');
  kicker.append(element('span', 'mono', `${project.category}${project.dates ? ` · ${project.dates}` : ''}`));

  const titleBtn = element('button', 'featured-title-btn');
  titleBtn.type = 'button';
  titleBtn.setAttribute('aria-haspopup', 'dialog');
  titleBtn.append(element('h3', 'project-title', project.title));
  titleBtn.addEventListener('click', () => openProject(project, article));

  const stack = element('p', 'project-stack', project.technologies.join(' / '));

  const footer = element('div', 'featured-footer');
  footer.append(stack);

  const actions = element('div', 'project-links');
  const demoBtn = element('button', 'accent-link', 'Live Demo →');
  demoBtn.type = 'button';
  demoBtn.setAttribute('aria-haspopup', 'dialog');
  demoBtn.addEventListener('click', () => openProject(project, article));
  actions.append(demoBtn);
  if (project.github) actions.append(externalLink('GitHub ↗', project.github, 'quiet-link'));
  footer.append(actions);

  info.append(kicker, titleBtn, element('p', 'featured-desc', project.description), footer);
  article.append(visualWrap, info);
  return article;
}

function buildEditorialProject(project) {
  const item = element('article', 'project-item');
  const openBtn = element('button', 'project-open');
  openBtn.type = 'button';
  openBtn.setAttribute('aria-label', `Explore ${project.title}`);
  openBtn.setAttribute('aria-haspopup', 'dialog');

  const meta = element('div', 'project-meta');
  meta.append(
    element('span', 'mono', project.category),
    element('span', 'mono', project.dates || (project.draft ? 'In progress' : '')),
  );

  const title = element('h4', 'project-title', project.title);
  const desc = element('p', 'project-desc', project.description);
  const stack = element('p', 'project-stack', project.technologies.join(' · '));

  openBtn.append(meta, title, desc, stack);
  openBtn.addEventListener('click', () => openProject(project, item));

  const links = element('div', 'project-item-footer');
  const detailsBtn = element('button', 'accent-link', 'Read details →');
  detailsBtn.type = 'button';
  detailsBtn.setAttribute('aria-haspopup', 'dialog');
  detailsBtn.addEventListener('click', () => openProject(project, item));
  links.append(detailsBtn);
  if (project.github) links.append(externalLink('GitHub ↗', project.github, 'quiet-link'));
  if (project.demo) links.append(externalLink('Demo ↗', project.demo, 'quiet-link'));

  item.append(openBtn, links);
  return item;
}

const featuredContainer = document.querySelector('#featured-project');
projects.forEach(project => {
  if (project.id === 'color-track') {
    featuredContainer.append(buildFeaturedProject(project));
    return;
  }
  const target = document.querySelector(`#${project.gallery === 'software' ? 'software' : 'infrastructure'}-projects`);
  target.append(buildEditorialProject(project));
});

const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#nav-links');
function closeMenu(returnFocus = false) {
  navigation.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  if (returnFocus) menuToggle.focus();
}
menuToggle.addEventListener('click', () => {
  const isOpen = navigation.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
});
navigation.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && navigation.classList.contains('is-open')) closeMenu(true); });
document.addEventListener('click', event => { if (!event.target.closest('.site-header')) closeMenu(); });
matchMedia('(min-width: 641px)').addEventListener('change', () => closeMenu());

const header = document.querySelector('#site-header');
const hero = document.querySelector('#home');
const heroTitle = document.querySelector('#hero-title');
function updateNavigation() {
  header.classList.toggle('is-scrolled', hero.getBoundingClientRect().bottom <= header.offsetHeight);
  header.classList.toggle('show-wordmark', heroTitle.getBoundingClientRect().bottom <= header.offsetHeight);
  let current = null;
  for (const section of document.querySelectorAll('main > section[id]')) {
    if (section.getBoundingClientRect().top <= header.offsetHeight + 120) current = section.id;
  }
  if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) current = 'contact';
  for (const link of navigation.querySelectorAll('a')) {
    if (link.hash === `#${current}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
let framePending = false;
window.addEventListener('scroll', () => {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(() => { updateNavigation(); framePending = false; });
}, { passive: true });
window.addEventListener('resize', updateNavigation);
updateNavigation();
initializeMotion();
