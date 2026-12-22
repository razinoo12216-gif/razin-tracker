// tests/content.test.mjs — the Content tab (2026-12-22)
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

let pass=0, fail=0;
const ok=(n,c)=>{ if(c){pass++;console.log('  ✓ '+n);} else {fail++;console.log('  ✗ '+n);} };

console.log('# adding a tab takes THREE edits — two makes a dead route');
ok('1. nav button exists in index.html', /data-tab="content"/.test(idx));
ok('2. render() has a branch', /activeTab === 'content'\) return renderContent\(\)/.test(src));
ok('3. the whitelist includes it (the one that is always forgotten)',
  /includes\(activeTab\)\)activeTab='today'/.test(src) &&
  /'agent','content'\]\.includes\(activeTab\)/.test(src));
ok('renderContent is defined', /function renderContent\(\)\{/.test(src));
ok('rows are loaded in loadAll', /from\('content_ideas'\)\.select\('\*'\)/.test(src));

console.log('# the typing trap — render() must not fire while he is writing a script');
ok('field edits go to memory, not the database, on each keystroke',
  /function contentEdit\(id, field, value\)\{[\s\S]{0,220}row\[field\] = value/.test(src));
ok('contentEdit does not call render', !/function contentEdit[\s\S]{0,300}render\(\)/.test(src));
ok('persistence happens on blur', /onblur="contentSave\('/.test(src));
ok('the script box is not re-rendered per keystroke', !/oninput="[^"]*render\(\)/.test(src));
ok('the new-idea box is not autofocused on open', !/id="content-new"[^>]*autofocus/.test(src));

console.log('# writes are verified, not assumed');
ok('insert reads the row back out of Postgres', /\.insert\(rec\)\.select\(\)\.single\(\)/.test(src));
ok('a failed tick is rolled back in the UI',
  /catch\(e\)\{[\s\S]{0,200}Object\.assign\(row, \{ done: !now/.test(src));
ok('delete asks first', /confirm\('Delete this idea\?/.test(src));

console.log('# behaviour');
ok('two channels, twelve and peptalks', /CONTENT_CHANNELS = \{ twelve: 'Twelve', peptalks: 'Peptalks' \}/.test(src));
ok('open ideas sort above made ones', /if \(!!a\.done !== !!b\.done\) return a\.done \? 1 : -1/.test(src));
ok('ticking stamps the posted date', /posted_on: now \? todayISO\(\) : null/.test(src));
ok('untick clears the posted date', /posted_on: now \? todayISO\(\) : null/.test(src));
ok('London date helper used, not toISOString', !/renderContent[\s\S]{0,3000}toISOString\(\)\.slice/.test(src));
ok('every handler is exposed on window',
  ['setContentChannel','addContentIdea','toggleContentDone','contentEdit','contentSave','deleteContentIdea','renderContent']
    .every(f => new RegExp('window\\.'+f+'\\s+=').test(src)));
ok('user text is escaped everywhere it is printed',
  !/\$\{i\.(title|hook|script|notes|link)\}/.test(src));

console.log('# chrome that does not belong on this tab is hidden');
['totalsEl','monthSelEl','addBtnEl'].forEach(el=>{
  const line=(src.match(new RegExp('if \\('+el+'\\)[^\\n]*'))||[''])[0];
  ok(el+" hides on the content tab", /activeTab === 'content'/.test(line));
});

console.log('# styles');
ok('.ct-wrap exists', /\.ct-wrap \{/.test(css));
ok('long idea titles wrap instead of stretching the card', /\.ct-title-txt \{[^}]*overflow-wrap:\s*anywhere/.test(css));
ok('the two-column row stacks on a phone', /@media \(max-width: 420px\) \{ \.ct-two \{ grid-template-columns: 1fr; \} \}/.test(css));
ok('the script box can be dragged taller', /\.ct-script \{[^}]*resize:\s*vertical/.test(css));

console.log('# version query strings bumped so the phone does not serve a stale app');
ok('app.js is v56', /app\.js\?v=56/.test(idx));
ok('styles.css is v34', /styles\.css\?v=34/.test(idx));

console.log('');
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
