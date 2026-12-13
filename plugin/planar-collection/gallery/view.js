(() => {
const root = document.querySelector('.planar[data-works]');
if (!root) return;
const entries = JSON.parse(root.dataset.works);
const $ = s => root.querySelector(s);
const editing = e => e.target.isContentEditable || e.target.closest?.('input,select,textarea,[role=textbox]');
const text = (selector, value) => $(selector).textContent = value;
const imageURL = (image, size) => {
  const sizes = image.sizes;
  return sizes[Object.keys(sizes).find(n => +n >= size)] || Object.values(sizes).at(-1);
};
let index, edition;
for (const modal of root.querySelectorAll('dialog')) {
  const close = document.createElement('button');
  close.className = 'exit';
  close.innerHTML = '<svg><use href="#close"/></svg>';
  close.setAttribute('aria-label', 'Close');
  close.onclick = () => modal.close();
  modal.prepend(close);
  modal.onclick = e => {
    const r = modal.getBoundingClientRect();
    if (e.target === modal && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) modal.close();
  };
}
for (const button of root.querySelectorAll('[data-open]')) {
  button.onclick = () => {
    if (button.dataset.open === 'viewer') expanded();
    if (button.dataset.open === 'guide') $('#paper').src = imageURL(edition.image,960);
    if (button.dataset.open === 'reference') $('#largeCard').src = $('#scan').src;
    $('#'+button.dataset.open).showModal();
  };
}

if ($('.directory')) return;

function enableSwipe(art,step) {
  let start;
  art.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  art.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx)>55 && Math.abs(dx)>2*Math.abs(dy)) step(dx<0 ? 1 : -1);
  }, {passive:true});
}

if ($('.featured')) {
  const controls = $('.featured nav');
  const art = $('.featured-art');
  let scene = $('#scene');
  const viewport = $('.pan-window');
  const pan = $('.pan-control');
  const number = n => String(n).padStart(2,'0');
  let current = 0;
  function syncPan() {
    const distance = viewport.scrollWidth - viewport.clientWidth;
    if (distance > 0) pan.value = 100 * viewport.scrollLeft / distance;
  }
  function framePrint() {
    const width = viewport.scrollWidth;
    const visible = viewport.clientWidth;
    if (!width) return;
    pan.style.setProperty('--portion', 100 * visible / width + '%');
    viewport.scrollLeft = width * entries[current].focus / 100 - visible / 2;
    syncPan();
  }
  function setFormat({width,height}) {
    scene.width = width;
    scene.height = height;
    art.style.setProperty('--ratio', width + ' / ' + height);
    viewport.classList.toggle('matted', width <= height);
    $('.featured').classList.toggle('pan-ready', width > height);
  }
  setFormat(entries[current].image);
  viewport.addEventListener('scroll',syncPan,{passive:true});
  pan.addEventListener('input',()=>{
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) * pan.valueAsNumber / 100;
  });
  new ResizeObserver(() => {
    // A crop from before a rotation no longer fits the frame.
    root.querySelectorAll('.outgoing').forEach(layer => layer.remove());
    framePrint();
  }).observe(viewport);
  framePrint();
  if (!controls) return;
  // Keep the old crop in place while the new frame pans to its own focal point.
  function fadeOut(old, bounds, frame) {
    if (!old.naturalWidth || !old.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const layer = document.createElement('div');
    layer.className = 'outgoing';
    layer.setAttribute('aria-hidden','true');
    layer.style.height = frame.height+'px';
    old.removeAttribute('id');
    old.alt = '';
    old.style.width = bounds.width+'px';
    old.style.height = bounds.height+'px';
    old.style.transform = 'translateX('+(bounds.left-frame.left)+'px)';
    layer.append(old);
    viewport.after(layer);
    const fade = layer.animate([{opacity:1},{opacity:0}], {duration:320,easing:'ease-in-out'});
    fade.onfinish = fade.oncancel = () => layer.remove();
  }
  let requested = current;
  let pending;
  async function show(i,animate = true) {
    requested = (i + entries.length) % entries.length;
    const work = entries[requested];
    text('#slide-error','');
    const next = new Image(work.image.width,work.image.height);
    pending = next;
    if (requested === current) return;
    next.alt = work.image.alt;
    next.sizes = scene.sizes;
    next.srcset = Object.entries(work.image.sizes).map(([w,url])=>url+' '+w+'w').join(', ');
    next.src = imageURL(work.image,1600);
    try {
      await next.decode();
    } catch {
      if (pending !== next) return;
      if (!next.naturalWidth) {
        text('#slide-error','This artwork could not be loaded. Try another print.');
        return;
      }
    }
    if (pending !== next) return;
    const old = scene;
    const bounds = old.getBoundingClientRect();
    const frame = viewport.getBoundingClientRect();
    current = requested;
    scene = next;
    scene.id = 'scene';
    old.replaceWith(scene);
    setFormat(work.image);
    if (animate) fadeOut(old,bounds,frame);
    art.href = $('#featured-title a').href = work.url;
    text('#featured-title a',work.title);
    $('.collection-name').href = work.collection_url;
    text('.collection-name',work.collection);
    text('#position',number(current+1)+' / '+number(entries.length));
    framePrint();
    history.replaceState({...history.state, featured:work.url},'');
  }
  const previous = entries.findIndex(work=>work.url === history.state?.featured);
  if (previous > 0) show(previous,false);
  const step = delta => show(requested + delta);
  for (const button of controls.querySelectorAll('[data-step]')) {
    button.onclick = () => step(Number(button.dataset.step));
  }
  document.addEventListener('keydown',e=>{
    if (editing(e) || e.metaKey || e.ctrlKey || e.altKey || $('dialog[open]')) return;
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  enableSwipe(art,delta=>{
    if (viewport.scrollWidth <= viewport.clientWidth) step(delta);
  });
  controls.hidden = false;
  return;
}

let zoomSource;
function resetZoom() {
  $('#canvas').classList.remove('zoom');
  $('#large').setAttribute('aria-pressed','false');
}
function showExpanded(image,title) {
  const large = $('#large');
  zoomSource = image.original;
  resetZoom();
  large.width = image.width;
  large.height = image.height;
  large.style.setProperty('--native-width',image.width+'px');
  large.style.setProperty('--image-ratio',image.width / image.height);
  large.sizes = 'min(100vw, calc((100svh - 62px) * '+(image.width / image.height)+'))';
  large.srcset = image.set || Object.entries(image.sizes).map(([w,url])=>url+' '+w+'w').join(', ');
  large.src = image.src || imageURL(image,1600);
  large.alt = image.alt;
  large.setAttribute('aria-label','Toggle zoom. '+(image.alt || title));
  text('#current',title);
}
$('#viewer').onclose = resetZoom;
$('#large').onclick = e => {
  const area = $('#canvas');
  const rect = e.currentTarget.getBoundingClientRect();
  const x = e.detail ? (e.clientX - rect.left) / rect.width : .5;
  const y = e.detail ? (e.clientY - rect.top) / rect.height : .5;
  const zoomed = area.classList.toggle('zoom');
  const large = e.currentTarget;
  large.setAttribute('aria-pressed',String(zoomed));
  if (zoomed) {
    large.src = zoomSource;
    large.removeAttribute('srcset');
    area.scrollTo(x * large.offsetWidth - area.clientWidth/2, y * large.offsetHeight - area.clientHeight/2);
  }
};
$('#large').onkeydown = e => {
  if (['Enter',' '].includes(e.key)) { e.preventDefault(); e.currentTarget.click(); }
};

if ($('.works-grid')) {
  const prints = [];
  let active = 0;
  function browse(step) {
    active = (active+step+prints.length)%prints.length;
    const {variant,title} = prints[active];
    showExpanded(variant,title+'  /  '+variant.label);
  }
  for (const button of root.querySelectorAll('#viewer [data-step]')) {
    button.onclick = () => browse(Number(button.dataset.step));
  }
  $('#viewer').addEventListener('keydown',e=>{
    if ($('#canvas.zoom') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') browse(-1);
    if (e.key === 'ArrowRight') browse(1);
  });
  // Keep each choice with this history entry so Back restores the grid.
  const choices = { ...history.state?.renditions };
  const legacy = location.hash.slice(1);
  for (const link of root.querySelectorAll('.work-link')) {
    const variants = JSON.parse(link.dataset.images);
    const image = link.querySelector('img');
    const group = link.parentElement.querySelector('.previews');
    const buttons = group ? Array.from(group.querySelectorAll('button')) : [];
    const slot = prints.length;
    const key = link.pathname;
    const title = link.querySelector('.title').textContent;
    function select(variant) {
      prints[slot] = {variant,title};
      image.srcset = variant.set;
      image.src = variant.src;
      image.alt = variant.alt;
      link.querySelector('.count').textContent = variant.print_code;
      link.hash = variant === variants[0] ? '' : variant.slug;
      buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(variants[i] === variant)));
    }
    buttons.forEach((button,i) => {
      button.onclick = () => {
        select(variants[i]);
        choices[key] = variants[i].slug;
        history.replaceState({...history.state, renditions:choices}, '');
      };
    });
    select(variants.find(v => v.slug === (choices[key] || legacy)) || variants[0]);
    if (group) group.hidden = false;
    link.parentElement.querySelector('.expand').onclick = () => {
      active = slot;
      browse(0);
      $('#viewer').showModal();
    };
  }
  return;
}

function visit(i, version = edition.slug) {
  const work = entries[(i + entries.length) % entries.length];
  const choice = work.renditions.find(r => r.slug === version) || work.renditions[0];
  const url = work.url + (choice === work.renditions[0] ? '' : '#' + choice.slug);
  if (url !== location.href) history.pushState(null, '', url);
  render();
}
function sizeGuide() {
  const width = Number($('#width').value);
  $('#density').value = Math.round(edition.image.width / width) + ' ppi';
  $('#paper').style.width = (width * 3.25) + '%';
}
function expanded() {
  showExpanded(edition.image,entries[index].title+'  /  '+edition.label);
}
function showRenditions(work) {
  const strip = $('.renditions');
  // Arrow navigation and Back can replace the focused rendition buttons.
  const focusIndex = Array.from(strip.children).indexOf(document.activeElement);
  const multiple = work.renditions.length > 1;
  $('.choices').hidden = !multiple;
  if (!multiple) {
    if (focusIndex >= 0) $('.art').focus();
    return;
  }
  if (strip.dataset.for !== work.url) {
    const items = work.renditions.map((variant, n) => {
      const button = document.createElement('button');
      const preview = new Image();
      preview.alt = '';
      preview.src = imageURL(variant.image,480);
      const caption = document.createElement('span');
      caption.className = 'rendition-caption';
      caption.append(variant.label);
      if (variant.print_code) {
        const code = document.createElement('span');
        code.textContent = variant.print_code;
        caption.append(code);
        button.setAttribute('aria-label',variant.label+' · '+variant.print_label);
      }
      button.append(preview,caption);
      button.title = (variant.print_label || 'Rendition '+(n+1)+' of '+work.renditions.length)+' · '+variant.label;
      button.onclick = () => visit(index, variant.slug);
      return button;
    });
    strip.replaceChildren(...items);
    strip.dataset.for = work.url;
    if (focusIndex >= 0) (items[focusIndex] || items[0]).focus({preventScroll:true});
  }
  for (const [i,button] of Array.from(strip.children).entries()) {
    const active = work.renditions[i] === edition;
    button.setAttribute('aria-pressed', String(active));
    if (focusIndex < 0 && active) strip.scrollLeft = button.offsetLeft - (strip.clientWidth - button.offsetWidth)/2;
  }
}
const catalog = $('.planar-catalog');
const initialSchema = catalog?.textContent;
function syncMetadata(work) {
  if (catalog) catalog.textContent = work.schema ? JSON.stringify(work.schema).replaceAll('<','\\u003c') : initialSchema;
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.href = work.url;
  const preview = work.renditions[0].image;
  const image = imageURL(preview,1600);
  const tags = {
    'description':work.description, 'og:description':work.description, 'twitter:description':work.description,
    'og:url':work.url, 'og:title':work.title+' · Planar Gallery', 'twitter:title':work.title+' · Planar Gallery',
    'og:image':image, 'twitter:image':image, 'og:image:alt':preview.alt, 'twitter:image:alt':preview.alt
  };
  for (const [key,value] of Object.entries(tags)) {
    const tag = document.querySelector('meta[property="'+key+'"],meta[name="'+key+'"]');
    if (tag) tag.content = value;
  }
}
function render() {
  const previousIndex = index;
  const pos = entries.findIndex(w => new URL(w.url).pathname === location.pathname);
  index = pos === -1 ? Number(root.dataset.initial) : pos;
  const work = entries[index];
  if (previousIndex !== undefined && previousIndex !== index) syncMetadata(work);
  edition = work.renditions.find(r => r.slug === location.hash.slice(1)) || work.renditions[0];
  $('.collection-name').href = work.collection_url;
  const picture = edition.image;
  const name = work.title + ' — ' + edition.label;
  const disclosure = 'AI-generated' + (edition.model ? ' with ' + edition.model : '');
  document.title = name + ' · Planar Gallery';
  const scene = $('#scene');
  scene.width = picture.width;
  scene.height = picture.height;
  scene.alt = picture.alt || work.description;
  const srcset = Object.entries(picture.sizes).map(([w,url])=>url+' '+w+'w').join(', ');
  if (scene.srcset !== srcset) {
    scene.srcset = srcset;
    scene.src = imageURL(picture,1600);
  }
  $('.art').setAttribute('aria-label', 'Expand ' + name + '. ' + scene.alt);
  text('.title', work.title);
  text('.collection-name', work.collection);
  $('#print-code').parentElement.hidden = !work.print_code;
  text('#print-code', work.print_code);
  text('.world', work.plane);
  text('#scene-note',work.description);
  $('.world').parentElement.hidden = !work.plane;
  text('#print-model', edition.model || 'Unspecified');
  showRenditions(work);
  const notes = $('#notes');
  notes.hidden = !work.card && !work.inspiration;
  $('.mount').hidden = !work.card;
  if (work.card) {
    $('#scan').src = work.card.original;
    if ($('#reference').open) $('#largeCard').src = work.card.original;
    $('#largeCard').alt = $('#scan').alt = work.card_name + ' by ' + work.artist;
  }
  text('#credit', [work.card_name,work.artist].filter(Boolean).join(' by '));
  text('#essay',work.inspiration || work.description);
  for (const [id,values] of Object.entries({
    printing:[work.series,work.year,work.number && '#'+work.number],
    plane:[work.plane], type:[work.type,work.mana && work.mana+' mana']
  })) {
    const content = values.filter(Boolean).join('  ·  ');
    text('#'+id,content);
    $('#'+id).parentElement.hidden = !content;
  }
  $('#spell').hidden = !work.link;
  if (work.link) $('#spell').href = work.link;
  $('.save').href = picture.original;
  $('.save').download = name.replace(' — ', '-') + '-5K.png';
  text('#printTitle', work.title);
  text('#version', edition.label+'  ·  '+disclosure);
  sizeGuide();
  if ($('#guide').open) $('#paper').src = imageURL(picture,960);
  if ($('#viewer').open) expanded();
}

// Keep keyboard and reading order in sync with the stacked print layout.
const stacked = window.matchMedia('(max-width: 940px)');
const sequence = $('.sequence');
function placeSequence() {
  const parent = stacked.matches ? $('.exhibit') : $('.stage');
  if (sequence.parentElement !== parent) parent.append(sequence);
}
placeSequence();
stacked.addEventListener('change',placeSequence);
for (const button of root.querySelectorAll('[data-step]')) {
  button.onclick = () => {
    visit(index + Number(button.dataset.step));
    if (stacked.matches && sequence.contains(button)) {
      $('.art').focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  };
}
$('#width').onchange = sizeGuide;
document.addEventListener('keydown', e => {
  if (editing(e) || e.metaKey || e.ctrlKey || e.altKey || $('dialog[open]:not(#viewer)') || $('#canvas.zoom') && $('#viewer').open) return;
  if (e.key === 'ArrowLeft') visit(index - 1);
  if (e.key === 'ArrowRight') visit(index + 1);
});
window.addEventListener('popstate', render);
render();
enableSwipe($('.art'),delta=>visit(index+delta));
})();
