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
function openDialog(dialog) {
  dialog.showModal();
  // Some browsers still focus the first control despite autofocus on the dialog.
  if (document.activeElement !== dialog) dialog.focus({preventScroll:true});
}
for (const button of root.querySelectorAll('[data-open]')) {
  button.onclick = () => {
    if (button.dataset.open === 'viewer') return expanded();
    if (button.dataset.open === 'guide') $('#paper').src = imageURL(edition.image,960);
    if (button.dataset.open === 'reference') $('#largeCard').src = $('#scan').src;
    openDialog($('#'+button.dataset.open));
  };
}

// A resize can fail independently of the original. Retry only once.
function recover(image, original, failed) {
  let retried = false;
  image.onerror = () => {
    if (!image.complete || image.naturalWidth) return;
    if (!original || retried) {
      image.onerror = null;
      failed?.();
      return;
    }
    retried = true;
    image.src = original;
    image.removeAttribute('srcset');
  };
  if (image.complete && !image.naturalWidth) image.onerror();
}

if ($('.directory')) {
  for (const panel of root.querySelectorAll('.sample img[data-original]')) {
    recover(panel,panel.dataset.original);
  }
  return;
}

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
  recover(scene,entries[current].image.original);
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
    await next.decode().catch(()=>{});
    if (pending !== next) return;
    if (!next.naturalWidth && work.image.original) {
      next.src = work.image.original;
      next.removeAttribute('srcset');
      await next.decode().catch(()=>{});
      if (pending !== next) return;
    }
    if (!next.naturalWidth) {
      text('#slide-error','This artwork could not be loaded. Try another print.');
      return;
    }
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

const showExpanded = (() => {
  // Shared by the print page and the collection preview. Positions are CSS pixels
  // in the dialog, with a scale relative to the original artwork dimensions.
  const viewer = $('#viewer');
  const canvas = $('#canvas');
  const pan = $('.viewer-pan');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v,low,high) => Math.min(high,Math.max(low,v));
  const pointers = new Map();
  let large = $('#large'), artwork, pending, focus, x, y, scale, fit, initial, maximum;
  let frameWidth, frameHeight, motion, lastTap, tapTimer, drag, original;

  function paint() {
    const width = artwork.width * scale;
    const height = artwork.height * scale;
    const dx = width - frameWidth, dy = height - frameHeight;
    x = dx > 0 ? clamp(x,-dx,0) : -dx/2;
    y = dy > 0 ? clamp(y,-dy,0) : -dy/2;
    $('[data-zoom="fit"]').setAttribute('aria-label',scale <= fit*1.01 && initial > fit ? 'Fill screen' : 'Fit full artwork');
    large.style.transform = 'translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
    canvas.classList.toggle('movable',dx > 1 || dy > 1);
    pan.hidden = dx <= 1;
    if (!pan.hidden) {
      pan.style.setProperty('--portion',Math.max(10,100*frameWidth/width)+'%');
      pan.value = -1000 * x/dx;
      pan.setAttribute('aria-valuetext', Math.round(-100*x/dx)+'% across');
    }
  }

  function startScale(image,w,h) {
    return w <= 940 && h > w && image.width > image.height ? h/image.height : Math.min(w/image.width,h/image.height);
  }
  function layout() {
    frameWidth = canvas.clientWidth;
    frameHeight = canvas.clientHeight;
    const w = frameWidth/artwork.width, h = frameHeight/artwork.height;
    fit = Math.min(w,h);
    initial = startScale(artwork,frameWidth,frameHeight);
    maximum = Math.max(initial,1,fit*3);
    scale = initial;
    x = frameWidth/2 - artwork.width*scale*focus/100;
    y = 0;
    large.sizes = Math.ceil(artwork.width*scale)+'px';
    paint();
  }

  function stopMotion() {
    cancelAnimationFrame(motion);
  }
  function resetInput() {
    stopMotion();
    clearTimeout(tapTimer);
    lastTap = drag = null;
    pointers.clear();
  }
  function cleanLayers() {
    canvas.querySelectorAll('.fading').forEach(layer=>layer.remove());
  }
  new ResizeObserver(()=>{
    if (!viewer.open || !artwork || (frameWidth === canvas.clientWidth && frameHeight === canvas.clientHeight)) return;
    resetInput();
    cleanLayers();
    layout();
  }).observe(canvas);

  function showExpanded(image,title,point,preview) {
    const opening = !viewer.open;
    if (opening) openDialog(viewer);
    resetInput();
    viewer.classList.remove('quiet');
    const next = new Image(image.width,image.height);
    next.alt = image.alt || title;
    next.draggable = false;
    next.style.width = image.width+'px';
    pending = next;

    function display() {
      if (pending !== next || !viewer.open) return;
      const old = large;
      old.removeAttribute('id');
      next.id = 'large';
      large = next;
      artwork = image;
      original = null;
      focus = point ?? 50;
      canvas.append(large);
      layout();
      text('#current',title);
      if (!opening && !reduced.matches && old.naturalWidth) {
        const layer = document.createElement('div');
        layer.className = 'fading';
        layer.setAttribute('aria-hidden','true');
        layer.append(old);
        canvas.append(layer);
        const fade = layer.animate([{opacity:1},{opacity:0}],{duration:320,easing:'ease-in-out'});
        fade.onfinish = fade.oncancel = () => layer.remove();
      } else old.remove();
    }

    // Use the already visible thumbnail while the larger WebP is on its way.
    if (opening) {
      if (preview) next.src = preview;
      display();
    } else {
      next.sizes = Math.ceil(startScale(image,canvas.clientWidth,canvas.clientHeight)*image.width)+'px';
    }
    next.srcset = image.set || Object.entries(image.sizes).map(([w,url])=>url+' '+w+'w').join(', ');
    next.src = image.src || imageURL(image,1600);
    if (opening) recover(next,image.original);
    if (!opening) next.decode().then(display,()=>{
      if (pending !== next || !viewer.open) return;
      if (next.naturalWidth) display();
      else if (preview) {
        next.removeAttribute('srcset');
        next.src = preview;
        display();
      } else text('#current','Could not load '+title);
    });
  }

  viewer.onclose = () => {
    resetInput();
    cleanLayers();
    pending = artwork = original = null;
    large.removeAttribute('srcset');
    large.removeAttribute('src');
    viewer.classList.remove('quiet');
  };

  // A slow 5K request must never replace an artwork selected in the meantime.
  function sharpen() {
    if (original || scale <= initial*1.01 || !artwork.original) return;
    const target = large, full = new Image();
    original = full;
    full.src = artwork.original;
    full.decode().then(()=>{
      if (target !== large || original !== full) return;
      target.src = full.src;
      target.removeAttribute('srcset');
    },()=>{ if (original === full) original = null; });
  }

  function zoomTo(value, cx=frameWidth/2, cy=frameHeight/2, animate=false) {
    const next = clamp(value,fit,maximum);
    const before = large.style.transform;
    x = cx - (cx-x)*next/scale;
    y = cy - (cy-y)*next/scale;
    scale = next;
    paint();
    sharpen();
    if (animate && !reduced.matches) {
      large.animate([{transform:before},{transform:large.style.transform}],{duration:210,easing:'ease-out'});
    }
  }
  function toggleZoom(point) {
    if (scale > fit*1.01) zoomTo(fit,0,0,true);
    else {
      const cx = point ? clamp(point.x,x,frameWidth-x) : frameWidth/2;
      const cy = point ? clamp(point.y,y,frameHeight-y) : frameHeight/2;
      zoomTo(initial > fit ? initial : fit*2.25,cx,cy,true);
    }
  }
  function zoomAction(action) {
    stopMotion();
    if (action === 'fit') {
      if (scale <= fit*1.01 && initial > fit) layout();
      else zoomTo(fit,0,0,true);
    } else zoomTo(scale*(action === 'in' ? 1.5 : 1/1.5),undefined,undefined,true);
  }
  for (const button of viewer.querySelectorAll('[data-zoom]')) {
    button.onclick = () => zoomAction(button.dataset.zoom);
  }
  pan.oninput = () => {
    stopMotion();
    x = (frameWidth - artwork.width*scale)*pan.valueAsNumber/1000;
    paint();
  };
  canvas.addEventListener('wheel',e=>{
    if (!artwork) return;
    e.preventDefault();
    stopMotion();
    const delta = e.deltaY*(e.deltaMode ? 16 : 1);
    zoomTo(scale*Math.exp(-clamp(delta,-160,160)*.0025),e.clientX,e.clientY);
  },{passive:false});

  // Pinch about the midpoint of the fingers. Restart the drag when one lifts.
  function gesture() {
    const [a,b] = pointers.values();
    if (!b) return {x:a.x,y:a.y,span:0};
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function beginDrag(tappable) {
    const center = gesture();
    drag = {center,x,y,scale,tappable,time:performance.now(),vx:0,vy:0};
  }
  function tap(point) {
    const now = performance.now();
    if (lastTap && now-lastTap.time < 310 && Math.hypot(lastTap.x-point.x,lastTap.y-point.y) < 32) {
      clearTimeout(tapTimer);
      lastTap = null;
      toggleZoom(point);
      return;
    }
    lastTap = {...point,time:now};
    tapTimer = setTimeout(()=>{
      lastTap = null;
      viewer.classList.toggle('quiet');
    },310);
  }
  canvas.onpointerdown = e => {
    if (!artwork || e.button !== 0 || pointers.size >= 2) return;
    stopMotion();
    clearTimeout(tapTimer);
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (pointers.size === 2) lastTap = null;
    beginDrag(pointers.size === 1);
  };
  canvas.onpointermove = e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const point = gesture();
    const start = drag.center;
    if (drag.tappable && Math.hypot(point.x-start.x,point.y-start.y) < 5) return;
    drag.tappable = false;
    lastTap = null;
    const oldX = x, oldY = y;
    if (point.span) scale = clamp(drag.scale*point.span/start.span,fit,maximum);
    x = point.x - (start.x-drag.x)*scale/drag.scale;
    y = point.y - (start.y-drag.y)*scale/drag.scale;
    paint();
    const now = performance.now(), elapsed = Math.max(6,now-drag.time);
    drag.vx = (x-oldX)/elapsed;
    drag.vy = (y-oldY)/elapsed;
    drag.time = now;
  };
  function coast({vx,vy,time}) {
    if (reduced.matches || performance.now()-time > 65) return;
    let previous = performance.now();
    function tick(now) {
      const dt = clamp(now-previous,0,32);
      previous = now;
      vx *= Math.exp(-dt/150);
      vy *= Math.exp(-dt/150);
      if (Math.hypot(vx,vy)<.03) return;
      x += clamp(vx,-3,3)*dt;
      y += clamp(vy,-3,3)*dt;
      paint();
      motion = requestAnimationFrame(tick);
    }
    motion = requestAnimationFrame(tick);
  }
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size) return beginDrag(false);
    if (e.type !== 'pointerup') return;
    if (drag.tappable) tap(drag.center);
    else {
      sharpen();
      if (e.pointerType !== 'mouse') coast(drag);
    }
  };

  viewer.addEventListener('keydown',e=>{
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    clearTimeout(tapTimer);
    viewer.classList.remove('quiet');
    stopMotion();
    if (e.key === 'Tab' || e.key === 'Escape') return;
    const actions = {'+':'in','=':'in','-':'out','0':'fit'};
    if (actions[e.key]) zoomAction(actions[e.key]);
    else if (e.target === canvas && ['Enter',' '].includes(e.key)) toggleZoom();
    else if (e.target === pan) return;
    else if (e.target === canvas && canvas.classList.contains('movable') && e.key.startsWith('Arrow')) {
      x += ({ArrowLeft:70,ArrowRight:-70}[e.key] || 0);
      y += ({ArrowUp:70,ArrowDown:-70}[e.key] || 0);
      paint();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      viewer.querySelector('[data-step="'+(e.key === 'ArrowLeft' ? -1 : 1)+'"]').click();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  });
  return showExpanded;
})();

// Draft permalinks share a path and identify the print with ?p=ID.
// Keep tracking parameters and edition fragments out of the identity.
function printKey(url) {
  const id = url.searchParams.get('p');
  return id ? url.pathname+'?p='+id : url.pathname;
}

if ($('.works-grid')) {
  const prints = [];
  let active = 0;
  function browse(step) {
    active = (active+step+prints.length)%prints.length;
    const {variant,title,image} = prints[active];
    showExpanded(variant,title+'  /  '+variant.label,variant.focus,image.currentSrc || variant.src);
  }
  for (const button of root.querySelectorAll('#viewer [data-step]')) {
    button.onclick = () => browse(Number(button.dataset.step));
  }
  // Keep each choice with this history entry so Back restores the grid.
  const choices = { ...history.state?.renditions };
  const legacy = location.hash.slice(1);
  for (const link of root.querySelectorAll('.work-link')) {
    const variants = JSON.parse(link.dataset.images);
    const image = link.querySelector('img');
    const group = link.parentElement.querySelector('.previews');
    const buttons = group ? Array.from(group.querySelectorAll('button')) : [];
    const slot = prints.length;
    const key = printKey(new URL(link.href));
    const title = link.querySelector('.title').textContent;
    function select(variant) {
      prints[slot] = {variant,title,image};
      image.srcset = variant.set;
      image.src = variant.src;
      recover(image,variant.original);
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
function updatePrintGuide({width,height}) {
  const cm = inches => (inches * 2.54).toFixed(1);
  const rows = $('#guide tbody');
  rows.replaceChildren();
  for (const inches of [12,16,20,24]) {
    const tall = inches * height / width;
    const row = rows.insertRow();
    row.insertCell().textContent = inches + ' × ' + Number(tall.toFixed(2));
    row.insertCell().textContent = cm(inches) + ' × ' + cm(tall);
    row.insertCell().textContent = Math.round(width / inches);
  }
}
function expanded() {
  if (artFrame.dataset.state === 'failed') {
    loadScene(edition.image,true);
    return;
  }
  showExpanded(edition.image,entries[index].title+'  /  '+edition.label,entries[index].focus,$('#scene').currentSrc);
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
  const key = printKey(new URL(location.href));
  const pos = entries.findIndex(w => printKey(new URL(w.url)) === key);
  index = pos === -1 ? Number(root.dataset.initial) : pos;
  const work = entries[index];
  if (previousIndex !== undefined && previousIndex !== index) syncMetadata(work);
  edition = work.renditions.find(r => r.slug === location.hash.slice(1)) || work.renditions[0];
  $('.collection-name').href = work.collection_url;
  const picture = edition.image;
  const name = work.title + ' — ' + edition.label;
  document.title = name + ' · Planar Gallery';
  loadScene(picture);
  text('.title', work.title);
  text('.collection-name', work.collection);
  $('#print-code').parentElement.hidden = !work.print_code;
  text('#print-code', work.print_code);
  text('.world', work.plane);
  text('#scene-note',work.description);
  $('.world').parentElement.hidden = !work.plane;
  text('#print-model', edition.model || 'Unspecified');
  const published = $('#print-published');
  const draft = $('#draft-status');
  if (draft) draft.hidden = !work.draft;
  published.closest('div').hidden = !!work.draft;
  published.dateTime = work.published_iso;
  published.textContent = work.published;
  showRenditions(work);
  const notes = $('#notes');
  notes.closest('div').hidden = !work.card && !work.inspiration;
  notes.textContent = work.credit || 'View details';
  $('.mount').hidden = !work.card;
  if (work.card) {
    $('#scan').src = work.card.original;
    if ($('#reference').open) $('#largeCard').src = work.card.original;
    $('#largeCard').alt = $('#scan').alt = work.credit;
  }
  text('#credit', work.credit);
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
  const download = $('#guide .download');
  download.href = picture.original;
  download.download = name.replace(' — ', '-') + '-5K.png';
  text('#printTitle', work.title);
  text('#version', edition.label+'  ·  '+picture.width+' × '+picture.height+' px  ·  AI-generated');
  updatePrintGuide(picture);
  if ($('#guide').open) $('#paper').src = imageURL(picture,960);
  if ($('#viewer').open) expanded();
}

const artFrame = $('.art-frame');
const artStatus = $('.art-status');
let loadingTimer;
function loadScene(picture,retry = false) {
  const old = $('#scene');
  const srcset = Object.entries(picture.sizes).map(([w,url])=>url+' '+w+'w').join(', ');
  // Reuse the server-rendered request, but isolate subsequent selections so a
  // slow response from an earlier edition cannot change the current state.
  const reuse = !retry && old.srcset === srcset;
  const scene = reuse ? old : new Image(picture.width,picture.height);
  clearTimeout(loadingTimer);
  delete artFrame.dataset.state;
  artStatus.textContent = '';
  const button = $('.art');
  const name = entries[index].title + ' — ' + edition.label;
  scene.alt = picture.alt || entries[index].description;
  button.setAttribute('aria-label','Expand ' + name + '. ' + scene.alt);
  function finish(failed) {
    if (scene !== $('#scene')) return;
    clearTimeout(loadingTimer);
    delete artFrame.dataset.state;
    button.removeAttribute('aria-busy');
    artStatus.textContent = failed ? 'Artwork unavailable. Try again' : '';
    if (failed) {
      artFrame.dataset.state = 'failed';
      button.setAttribute('aria-label','Retry loading ' + name);
    }
  }
  if (!reuse) {
    scene.id = 'scene';
    scene.sizes = old.sizes;
    scene.fetchPriority = 'high';
    scene.srcset = srcset;
    scene.src = imageURL(picture,1600);
    old.replaceWith(scene);
  }
  scene.onload = () => finish(false);
  button.setAttribute('aria-busy','true');
  loadingTimer = setTimeout(()=>{
    artFrame.dataset.state = 'loading';
    artStatus.textContent = 'Loading artwork…';
  },300);
  recover(scene,picture.original,()=>finish(true));
  if (scene.complete && scene.naturalWidth) finish(false);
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
document.addEventListener('keydown', e => {
  if (editing(e) || e.metaKey || e.ctrlKey || e.altKey || $('dialog[open]')) return;
  if (e.key === 'ArrowLeft') visit(index - 1);
  if (e.key === 'ArrowRight') visit(index + 1);
});
window.addEventListener('popstate', render);
render();
enableSwipe($('.art'),delta=>visit(index+delta));
})();
