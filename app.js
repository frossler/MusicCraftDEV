const stage = document.querySelector('main');
const panorama = document.querySelector('#panorama');
const selector = document.querySelector('#period');
const periods = [...selector.options].map(option => option.value);
const hour = new Date().getHours();
const current = hour < 6 || hour >= 21 ? 'night' : hour < 10 ? 'dawn' : hour < 18 ? 'day' : 'sunset';

function selectPeriod(period) {
  if (!periods.includes(period)) return;
  selector.value = period;
  panorama.src = 'assets/' + period + '.png';
  stage.style.setProperty('--sky-image', 'url("' + panorama.src + '")');
  stage.style.setProperty('--workshop-image', 'url("assets/workshop-' + period + '.png")');
}

function frameScene() {
  const { width, height } = stage.getBoundingClientRect();
  const isMobile = width <= 600;
  const scale = isMobile
    ? Math.max(width / 1672, height / 2500)
    : Math.max(width / 1672, height / 2400);
  const sceneWidth = 1672 * scale;
  const sceneHeight = 2941 * scale;
  const foreground = isMobile ? Math.min(250, Math.max(186, height * .285)) : 0;
  stage.style.setProperty('--foreground', foreground + 'px');
  const skyFraction = .62;
  const extraSky = isMobile ? Math.max(0, height * 1.12 - sceneHeight * skyFraction) : 0;
  const skyBlendStart = extraSky + sceneHeight * .682;
  const skyBlendEnd = extraSky + sceneHeight * .74;
  stage.style.setProperty('--sky-blend-start', skyBlendStart + 'px');
  stage.style.setProperty('--sky-blend-end', skyBlendEnd + 'px');
  stage.style.setProperty('--extended-image-height', (skyBlendStart / skyFraction) + 'px');
  stage.style.setProperty('--scene-width', sceneWidth + 'px');
  stage.style.setProperty('--sky-height', extraSky + 'px');
  stage.style.setProperty('--landscape-height', sceneHeight + 'px');
  stage.style.setProperty('--home-bottom', '0px');
  stage.style.setProperty('--travel', Math.max(0, sceneHeight + extraSky + foreground - height) + 'px');
}

const sectionBadges = {"shop": "shop-header-back.png", "workshop": "workshop-header-back.png"};
let lastSection = 'shop';
const sceneLayers = [document.querySelector('.workshop-art'), document.querySelector('.panorama')];
let workshopVisit = 0;

async function syncWorkshopForm(entering) {
  const visit = ++workshopVisit;
  stage.classList.remove('workshop-ready');
  if (!entering) return;

  // getAnimations flushes the route's style change and includes reversed transitions.
  const transitions = sceneLayers.flatMap(layer => layer.getAnimations())
    .filter(animation => animation.transitionProperty === 'transform');
  await Promise.allSettled(transitions.map(animation => animation.finished));
  if (visit === workshopVisit && location.hash === '#workshop') {
    stage.classList.add('workshop-ready');
  }
}

function syncView(moveFocus) {
  const route = location.hash.slice(1);
  const inside = route === 'shop' || route === 'workshop';
  stage.classList.toggle('is-shop', route === 'shop');
  stage.classList.toggle('is-workshop', route === 'workshop');
  stage.classList.toggle('inside', inside);
  syncWorkshopForm(route === 'workshop');
  if (inside) {
    lastSection = route;
    const badge = document.querySelector('#sectionTitle');
    badge.src = 'assets/' + sectionBadges[route];
    badge.alt = route.toUpperCase();
    document.querySelector('#shopScreen').setAttribute('aria-label', badge.alt);
  }
  for (const [id, hidden] of [['homeScreen', inside], ['shopScreen', !inside]]) {
    const section = document.getElementById(id);
    section.inert = hidden;
    section.setAttribute('aria-hidden', String(hidden));
  }
  document.title = 'MUSIC CRAFT | ' + (inside ? route.toUpperCase() : 'Inicio');
  if (moveFocus) {
    const target = inside ? '.return-strip' : '.road-sign[href="#' + lastSection + '"]';
    document.querySelector(target).focus({preventScroll:true});
  }
}

selectPeriod(current);
frameScene();
syncView(false);
selector.addEventListener('change', () => selectPeriod(selector.value));
document.addEventListener('musiccraft:scenechange', e => selectPeriod(e.detail?.period));
window.addEventListener('resize', frameScene);
window.addEventListener('hashchange', () => syncView(true));

const requestForm = document.getElementById('serviceRequest');
const cameraInput = document.getElementById('cameraFile');
const galleryInput = document.getElementById('galleryFiles');
const selectedPhotos = [];
const photoLimit = 5;
const statusText = document.getElementById('requestStatus');

function renderPhotos() {
  const list = document.getElementById('selectedPhotos');
  list.replaceChildren();
  selectedPhotos.forEach((file, index) => {
    const item = document.createElement('li');
    item.append(file.name);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove ' + file.name);
    remove.addEventListener('click', () => {
      selectedPhotos.splice(index, 1);
      statusText.textContent = '';
      renderPhotos();
      (list.querySelector('button') || document.getElementById('uploadPhotos')).focus();
    });
    item.append(remove);
    list.append(item);
  });
  document.getElementById('photoCount').textContent = selectedPhotos.length + '/' + photoLimit;
}

function addPhotos(event) {
  const input = event.target;
  const files = Array.from(input.files);
  const photos = files.filter(file => file.type.startsWith('image/') ||
    (!file.type && /\.(jpe?g|png|webp|gif|avif|heic|heif)$/i.test(file.name)));
  const accepted = photos.slice(0, photoLimit - selectedPhotos.length);
  selectedPhotos.push(...accepted);
  const notes = [];
  if (photos.length < files.length) notes.push('Choose image files only.');
  if (accepted.length < photos.length) notes.push('Up to five photos per request.');
  statusText.textContent = notes.join(' ');
  input.value = '';
  renderPhotos();
}

function choosePhotos(input) {
  if (selectedPhotos.length === photoLimit) {
    statusText.textContent = 'Remove a photo before adding another.';
    return;
  }
  input.click();
}

document.getElementById('takePhoto').addEventListener('click', () => choosePhotos(cameraInput));
document.getElementById('uploadPhotos').addEventListener('click', () => choosePhotos(galleryInput));
cameraInput.addEventListener('change', addPhotos);
galleryInput.addEventListener('change', addPhotos);
requestForm.addEventListener('submit', event => {
  event.preventDefault();
  statusText.textContent = 'Demo only. Your request and photos have not been sent.';
  statusText.scrollIntoView({block: 'nearest'});
});
