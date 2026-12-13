import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const catalog = JSON.parse(fs.readFileSync('scripts/odyssey.json'));
const root = 'local/site/';
const assets = 'local/assets/';
fs.accessSync(root+'wp-content');
const target = root + 'wp-content/uploads/planar/';
fs.mkdirSync(target,{recursive:true});
function copy(file) {
  const dest = target + file.split('/').pop();
  if (!fs.existsSync(dest)) fs.copyFileSync(assets+file,dest,fs.constants.COPYFILE_FICLONE);
}
const inspiration = JSON.parse(fs.readFileSync('scripts/inspiration.json'));
const titles = JSON.parse(fs.readFileSync('scripts/titles.json'));
for (const work of catalog.entries) {
  work.inspiration = inspiration[work.id];
  work.printTitle = titles[work.id] || work.title;
  copy('media/'+work.card);
  for (const key of [work.landscape,work.paladin].filter(Boolean)) {
    copy('downloads/'+key+'.png');
    for (const width of catalog.sizes) copy('media/'+key+'-'+width+'.webp');
  }
}
fs.writeFileSync('local/pg-seed.json',JSON.stringify(catalog));
