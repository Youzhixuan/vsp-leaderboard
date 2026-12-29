// node build.cjs — check the source data and make a portable, offline copy.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const {models, types, sources} = vm.runInNewContext(read('data.js')+'\n'+read('sources.js')+'\n({...catalogue,sources:evaluationSources})');
const views=[models,...sources.map(s=>s.rows)];
assert.equal(new Set(sources.map(s=>s.id)).size,sources.length);
for (const source of sources) {
  assert(source.rows.length && new URL(source.url).protocol==='https:',source.name);
  assert(source.rows.every(m=>m.sourceId===source.id && m.report && !m.others),source.name);
}
for (const view of views) {
  assert.equal(new Set(view.map(m=>m.name)).size,view.length,'Duplicate model name within the same view');
}
for (const m of new Set(views.flat())) {
  assert(m.name,'Missing model name');
  assert(types[m.cat-1] && (m.size>0 || (m.sourceId && m.size===null)) && m.venue && m.method && m.train && m.date, m.name);
  for (const s of [m, m.report, ...(m.others||[])].filter(Boolean)) {
    assert(Boolean(s.overall)!==Boolean(s.scores), m.name+' needs either overall or scores');
    if (s.overall) assert(/^\d+(\.\d+)?%$/.test(s.overall) && parseFloat(s.overall)<=100, m.name);
    if (s.scores) {
      assert(Object.keys(s.scores).length, m.name);
      for (const [l,n] of Object.entries(s.scores)) {
        assert(/^[1-9]\d*$/.test(l) && Number.isFinite(n) && n>=0 && n<=100, m.name+' L'+l);
      }
    }
    assert(s.url && new URL(s.url).protocol==='https:', m.name);
    for (const key of ['venueUrl','costUrl','scoreUrl','trainUrl','repo','weight','setupUrl','timeUrl']) {
      if(s[key]) assert(new URL(s[key]).protocol==='https:', m.name+' '+key);
    }
  }
}
const icon='data:image/svg+xml;base64,'+Buffer.from(read('mark.svg')).toString('base64');
let page=read('index.html').replace(/(\.(?:svg|js|css))\?v=\d+"/g,'$1"').replaceAll('mark.svg',icon)
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+read('style.css')+'\n</style>');
const scripts=[];
page=page.replace(/<script defer src="([\w.-]+)"><\/script>/g, (_,file)=>{
  const js=read(file);
  new vm.Script(js,{filename:file});
  scripts.push('<script>\n'+js.replace(/<\/script/gi,'<\\/script')+'\n</script>');
  return '';
});
assert(scripts.length===4 && !page.includes('style.css') && page.includes('</body>'));
page=page.replace('</body>',()=>scripts.join('\n')+'\n</body>');
fs.writeFileSync(path.join(__dirname,'VSP-Leaderboard.html'),page,'utf8');
console.log('VSP-Leaderboard.html:',models.length,'entries,',models.filter(m=>m.weight).length,'with weights,',models.filter(m=>m.repo).length,'with repository links.');
