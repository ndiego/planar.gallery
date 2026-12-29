import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const host = process.env.PLANAR_URL || 'http://localhost:8884';
const get = async path => {
  const result = await fetch(new URL(path,host));
  assert(result.ok, result.status+' '+path);
  return result;
};
const records = await (await get('/wp-json/wp/v2/artworks')).json();
assert.equal(records.length,5);
const artworkSchema = await (await fetch(new URL('/wp-json/wp/v2/artworks',host),{method:'OPTIONS'})).json();
const focus = artworkSchema.schema.properties.meta.properties.pg_featured_focus;
assert.deepEqual([focus.type,focus.default,focus.minimum,focus.maximum],['integer',50,0,100]);
const directoryFocus = artworkSchema.schema.properties.meta.properties.pg_directory_focus;
assert.deepEqual([directoryFocus.type,directoryFocus.default,directoryFocus.minimum,directoryFocus.maximum],['integer',-1,-1,100]);
const [dominaria] = await (await get('/wp-json/wp/v2/planes?slug=dominaria')).json();
assert.equal(dominaria.taxonomy,'planar_plane');
assert.equal(dominaria.name,'Dominaria');
assert.equal(dominaria.count,records.length);
const byPlane = await (await get('/wp-json/wp/v2/artworks?planes='+dominaria.id+'&_fields=id')).json();
assert.deepEqual(byPlane,records.map(({id})=>({id})));
const excluded = await (await get('/wp-json/wp/v2/artworks?planes_exclude='+dominaria.id+'&_fields=id')).json();
assert.deepEqual(excluded,[]);
const home = await (await get('/')).text();
assert(home.includes('rel="canonical" href="'+host+'/"'));
assert(home.includes('data-works='),home.slice(-550));
assert(home.includes('planar-collection/gallery/view.js'));
assert(home.includes('planar-collection/gallery/style.css'));
assert(home.includes('<figure class="featured">'));
assert(home.includes('aria-label="Pan across artwork"'));
assert(!home.includes('class="dock"'));
assert(!home.includes('id="viewer"'));
const featured = JSON.parse(home.match(/data-works="([^"]+)"/)[1].replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
const ordered = records.filter(p=>p.meta.pg_featured_order>0).sort((a,b)=>a.meta.pg_featured_order-b.meta.pg_featured_order);
assert.equal(featured.length,ordered.length);
assert(home.includes('class="featured-art" href="'+featured[0].url+'"'));
for (const [index,post] of ordered.entries()) {
  const version = post.meta.pg_renditions.find(r=>r.slug===post.meta.pg_featured_rendition) || post.meta.pg_renditions[0];
  const suffix = version === post.meta.pg_renditions[0] ? '' : '#'+version.slug;
  assert.equal(featured[index].url,post.link+suffix);
  assert.equal(featured[index].title,post.title.rendered);
  assert.equal(featured[index].focus,post.meta.pg_featured_focus);
  assert(featured[index].focus>=0 && featured[index].focus<=100);
  const media = await (await get('/wp-json/wp/v2/media/'+version.media)).json();
  assert.equal(featured[index].image.width,media.media_details.width);
  assert.equal(featured[index].image.original,media.source_url);
  assert.equal(featured[index].image.height,media.media_details.height);
  assert.equal(featured[index].image.sizes[1600],media.media_details.sizes['pg-1600'].source_url);
}
const directory = await (await get('/collections/')).text();
const [odyssey] = await (await get('/wp-json/wp/v2/collections?slug=odyssey')).json();
assert.equal(odyssey.link,host+'/collections/odyssey/');
assert(directory.includes('<h1>Collections</h1>'));
assert(directory.includes('class="series" href="'+odyssey.link+'"'));
assert(directory.includes('class="source">Dominaria · 5 AI-generated prints</span>'));
const panels = [...directory.matchAll(/<span class="sample">\s*<img\b[^>]*>/g)].map(match=>match[0]);
assert.equal(panels.length,5);
for (const item of featured) {
  const post = records.find(record=>record.link===item.url.split('#')[0]);
  const target = post.meta.pg_directory_focus < 0 ? item.focus : post.meta.pg_directory_focus;
  assert(panels.some(panel=>panel.includes(item.image.sizes[960]) && panel.includes('--focus:'+target+'%')));
}
const collection = await (await get(odyssey.link)).text();
async function checkRedirect(from,to) {
  const response = await fetch(host+from,{redirect:'manual'});
  assert.equal(response.status,301,from);
  assert.equal(response.headers.get('location'),to);
}
await checkRedirect('/collection/',odyssey.link);
for (const path of ['/planes/dominaria/','/collections/missing/','/art/other/storm-over-otaria/','/art/odyssey/missing/']) {
  assert.equal((await fetch(host+path,{redirect:'manual'})).status,404,path);
}
function checkGalleryFrame(html) {
  assert.match(html, /<a class="brand" [^>]+>Planar Gallery<\/a>/);
  assert.match(html, /<footer class="notice">\s*<p>Planar Gallery is unofficial fan content/);
  assert(!html.includes('Explore Spellbinder'));
  for (const [tag] of html.matchAll(/<dialog\b[^>]*>/g)) {
    assert.match(tag, /\bautofocus\b/, 'Open the dialog without focusing its Close button');
  }
}
checkGalleryFrame(home);
checkGalleryFrame(directory);
checkGalleryFrame(collection);
assert(collection.includes('rel="canonical" href="'+odyssey.link+'"'));
assert(collection.includes('<h1>Odyssey</h1>'));
assert(!collection.includes('data-filter='));
assert.equal(collection.match(/class="previews"/g)?.length,records.length);
assert(collection.includes('class="plane-name">Dominaria</span>'));
const legacy = ['plains','island','swamp','mountain','forest'];
const slugs = ['storm-over-otaria','low-tide-at-balshan-bay','the-fens-of-otaria','dusk-in-the-pardics','the-road-to-krosa'];
for (const post of records) {
  assert.deepEqual(post.collections,[odyssey.id]);
  assert.equal(post.link,host+'/art/odyssey/'+post.slug+'/');
  assert(collection.includes('class="work-link" href="'+post.link+'"'));
  await checkRedirect('/art/'+legacy[slugs.indexOf(post.slug)]+'/',post.link);
  assert.deepEqual(post.planes,[dominaria.id]);
  assert(!Object.hasOwn(post.meta,'pg_plane'));
  assert.equal(post.meta.pg_print_number,slugs.indexOf(post.slug)+1);
  const code = String(post.meta.pg_print_number).padStart(2,'0');
  const number = 'Print '+code;
  const label = code+'A';
  assert(collection.includes('class="count">'+label+'</span>'));
  const page = await (await get(post.link)).text();
  checkGalleryFrame(page);
  assert(!page.includes('artwork-focus.js') && !page.includes('artwork-focus.css'));
  const schema = JSON.parse(page.match(/class="planar-catalog">([^<]+)<\/script>/)[1]);
  assert.equal(schema['@type'],'VisualArtwork');
  assert.equal(schema.url,post.link);
  assert.equal(schema.isBasedOn.creator.name,post.meta.pg_artist);
  assert.deepEqual(schema.image.map(image=>image.identifier),[code+'A',code+'B']);
  assert(schema.image.every(image=>image.contentUrl.endsWith('.png') && image.width===5120 && image.height===2880));
  assert(page.includes('property="og:image"'));
  assert(page.includes('name="twitter:card" content="summary_large_image"'));
  assert(!collection.includes('class="count">Print '));
  assert(page.includes('class="collection-name" href="'+odyssey.link+'"'));
  assert(page.includes('class="collection-link" href="'+host+'/collections/"'));
  assert(page.includes('View on Spellbinder'));
  assert(page.includes('class="title">'+post.title.rendered+'</h1>'),post.link);
  assert(!page.includes('id="position"'));
  assert(page.includes('class="art-status" role="status"'));
  assert(page.includes('<dd id="print-code">'+code+'</dd>'));
  assert.deepEqual([...page.matchAll(/<dt>([^<]+)<\/dt>/g)].slice(0,6).map(match=>match[1]),['Collection','Print','Plane','Inspiration','AI model','Published']);
  const works = JSON.parse(page.match(/data-works="([^"]+)"/)[1].replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
  for (const other of works.filter(w=>w.url!==post.link)) {
    assert.equal(other.schema.url,other.url);
    assert.equal(other.schema.name,other.title);
    assert.equal(other.schema.isBasedOn.creator.name,other.artist);
    assert.deepEqual(other.schema.image.map(image=>image.contentUrl),other.renditions.map(r=>r.image.original));
  }
  for (const html of [page,collection]) {
    assert(html.includes('id="viewer" aria-label="Expanded artwork"'));
    assert(html.includes('data-zoom="fit"') && html.includes('class="viewer-pan"'));
  }
  const work = works.find(w=>w.url===post.link);
  assert.equal(work.published_iso,post.date.slice(0,10));
  assert(work.published);
  assert(page.includes('<time id="print-published" datetime="'+work.published_iso+'">'+work.published+'</time>'));
  assert.deepEqual(work.renditions.map(r=>r.print_label),[number+'A',number+'B']);
  assert.equal(work.focus,post.meta.pg_featured_focus);
  assert.equal(work.print_code,code);
  assert.deepEqual(work.renditions.map(r=>r.print_code),[code+'A',code+'B']);
  assert(page.includes('<dialog id="inspiration"'));
  assert(page.includes('data-open="inspiration"'));
  assert(page.includes('<button class="download" data-open="guide"'));
  assert(page.includes('<a class="download" href="'+work.renditions[0].image.original+'" download>'));
  assert(page.includes('<summary>Print size guide'));
  assert(page.includes('<table aria-label="Print sizes at full resolution">'));
  assert.equal(post.meta.pg_renditions.length,2);
  assert(page.includes('<dl class="print-details"'));
  assert.equal(work.plane,dominaria.name);
  assert(page.includes('<dd class="world">'+dominaria.name+'</dd>'));
  assert(page.includes('id="print-model" aria-live="polite">'+(post.meta.pg_renditions[0].model || post.meta.pg_model)+'</dd>'));
  const credit = post.meta.pg_card_name+' by '+post.meta.pg_artist;
  assert.equal(work.credit,credit);
  assert(page.includes('data-open="inspiration" aria-haspopup="dialog">'+credit+'</button>'));
  assert(page.indexOf('class="world"') < page.indexOf('id="notes"'));
  assert(page.indexOf('id="notes"') < page.indexOf('id="print-model"'));
  assert(page.indexOf('class="print-details"') < page.indexOf('class="choices"'));
  assert(post.meta.pg_inspiration.length>50);
  assert.equal(post.meta.pg_renditions[0].media,post.meta.pg_landscape);
  assert.equal(post.meta.pg_renditions[1].media,post.meta.pg_paladin);
  for (const field of ['pg_landscape','pg_paladin','pg_card']) {
    const a = await (await get('/wp-json/wp/v2/media/'+post.meta[field])).json();
    const file = new URL(a.source_url).pathname.split('/').at(-1);
    const bytes = Buffer.from(await (await get(a.source_url)).arrayBuffer());
    const original = await readFile(new URL('../local/assets/'+(field==='pg_card'?'media/':'downloads/')+file, import.meta.url));
    const digest = buf=>createHash('sha256').update(buf).digest('hex');
    assert.equal(digest(bytes),digest(original),file);
    if (field!=='pg_card') {
      for (const w of [480,960,1600,2560,3840]) {
        const url = a.media_details.sizes['pg-'+w].source_url;
        const preview = await get(url);
        assert.equal(preview.headers.get('content-type').split(';')[0],'image/webp');
        await preview.arrayBuffer();
      }
    }
  }
  console.log('Verified '+post.link);
}
