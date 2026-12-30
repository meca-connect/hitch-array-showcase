const slides = [...document.querySelectorAll('main section')];
const tabs = [...document.querySelectorAll('nav a[href^="#"]')];
const stepper = document.querySelector('.stepper');
const auto = document.querySelector('#auto');
const full = document.querySelector('#full');
const movie = document.querySelector('#movie');
const pairNote = document.querySelector('#pair-note');
let current = 0;
let timer;

// The numbers and mounting positions follow the simulated microphone coordinates
// in room.html and ambient.html. Pixel anchors refer to room.png and plan.svg.
const pairs = [
  {zone: 'D1', name: 'By the door', plan: [714,127], image: [[1043,310],[1043,482]]},
  {zone: 'D2', name: 'By the cabinet', plan: [714,501], image: [[829,554],[829,725]]},
  {zone: 'A2', name: 'Near the window', plan: [126,501], image: [[205,347],[205,519]]},
  {zone: 'A1', name: 'By the sofa', plan: [126,127], image: [[420,104],[420,276]]}
];
const number = n => String(n).padStart(2,'0');
function position(element, [x,y], width, height) {
  element.style.left = x / width * 100 + '%';
  element.style.top = y / height * 100 + '%';
}

function selectPair(index) {
  document.querySelectorAll('#pairs button').forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === index));
  });
  const pair = pairs[index];
  const heights = document.createElement('span');
  heights.textContent = number(2*index+1) + ' at 2.35 m  ·  ' + number(2*index+2) + ' at 0.55 m';
  pairNote.replaceChildren(pair.name + ' · ' + pair.zone, heights);
}

pairs.forEach((pair, i) => {
  const [high, low] = [number(2*i+1), number(2*i+2)];
  const button = document.createElement('button');
  button.className = pair.plan[0] > 420 ? 'east' : 'west';
  button.textContent = high + ' + ' + low;
  button.title = pair.name + ' · ' + pair.zone;
  button.setAttribute('aria-label', pair.name + ', boards ' + high + ' and ' + low);
  position(button, pair.plan, 840, 590);
  button.addEventListener('click', () => selectPair(i));
  document.querySelector('#pairs').append(button);
  pair.image.forEach((point, j) => {
    const link = document.createElement('a');
    link.href = '#layout';
    link.title = 'View pair ' + high + ' + ' + low + ' · ' + pair.name;
    link.setAttribute('aria-label', 'Board ' + (j ? low : high) + ' · ' + link.title);
    position(link, point, 1312, 878);
    link.addEventListener('click', () => selectPair(i));
    document.querySelector('#markers').append(link);
  });
});
selectPair(0);

const sides = document.querySelector('.switch');
sides.hidden = false;
for (const side of sides.querySelectorAll('button')) {
  side.onclick = () => {
    for (const item of sides.querySelectorAll('button')) {
      item.setAttribute('aria-pressed', String(item === side));
      document.getElementById(item.getAttribute('aria-controls')).hidden = item !== side;
    }
  };
}

function show(index) {
  if (slides[index].id !== 'film') movie.pause();
  current = index;
  slides.forEach((slide, i) => {
    slide.hidden = i !== index;
    if (index === i) tabs[i].setAttribute('aria-current','step');
    else tabs[i].removeAttribute('aria-current');
  });
  document.title = 'hitchnote. / Array · ' + tabs[index].lastChild.textContent;
  window.scrollTo(0, 0);
}

function go(index) {
  const i = (index + slides.length) % slides.length;
  history.replaceState(null,'','#' + slides[i].id);
  show(i);
}

function stop() {
  clearInterval(timer);
  timer = null;
  auto.querySelector('use').setAttribute('href','#play');
  auto.querySelector('span').textContent = 'Play';
  auto.title = 'Play slides';
}

function route() {
  const hash = location.hash;
  // Preserve links from the original deck.
  if (hash === '#map') return location.replace('pcb.html#map');
  if (hash === '#voices') return location.replace('room.html');
  if (hash === '#sync') return go(2);
  show(Math.max(0, slides.findIndex(section => '#' + section.id === hash)));
}

function watchFilm() {
  stop();
  if (movie.ended) movie.currentTime = 0;
  movie.play().catch(() => {}); // Native playback controls remain available.
}

function play() {
  if (timer) return stop();
  if (current === slides.length-1) go(0);
  auto.querySelector('use').setAttribute('href','#pause');
  auto.querySelector('span').textContent = 'Pause';
  auto.title = 'Pause slides';
  timer = setInterval(() => {
    go(current + 1);
    if (slides[current].id === 'film') watchFilm();
  }, 9000);
}

stepper.hidden = auto.hidden = false;
stepper.firstElementChild.onclick = () => go(current-1);
stepper.lastElementChild.onclick = () => go(current+1);
auto.onclick = play;
document.addEventListener('click', event => {
  const item = event.target.closest('a,button');
  if (item && item !== auto && item !== full) stop();
  if (item?.matches('a[href^="#"]') && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    const index = slides.findIndex(slide => '#' + slide.id === item.hash);
    if (index < 0) return;
    event.preventDefault();
    go(index);
    if (item.hash === '#film') watchFilm();
  }
}, true);
document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target === movie) return;
  switch (e.key) {
    case 'ArrowLeft': stop(); go(current-1); break;
    case 'ArrowRight': stop(); go(current+1); break;
    case 'Home': stop(); go(0); break;
    case 'End': stop(); go(slides.length-1); break;
    case ' ':
      if (e.target.closest('a,button')) return;
      if (slides[current].id === 'film') movie.paused ? watchFilm() : movie.pause();
      else play();
      break;
    default: return;
  }
  e.preventDefault();
});
if (document.fullscreenEnabled) {
  full.hidden = false;
  full.onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  document.addEventListener('fullscreenchange', () => {
    const expanded = !!document.fullscreenElement;
    full.title = expanded ? 'Exit fullscreen' : 'Fullscreen';
    full.setAttribute('aria-label', full.title);
    full.querySelector('use').setAttribute('href', expanded ? '#contract' : '#expand');
  });
}
window.addEventListener('hashchange', () => {stop(); route()});
window.addEventListener('pagehide', () => {stop(); movie.pause()});
route();
