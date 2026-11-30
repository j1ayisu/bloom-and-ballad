import {findingsContent as content,findingsCharts as charts,findingsEmotions as emotions} from './findings-data.js?v=plant-comparisons';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=s=>s[0].toUpperCase()+s.slice(1);
const fmt=n=>Number(n).toLocaleString('en-US');
import {roseCloud,topicComparison,emotionHeatmap,initChartReveal} from './findings-charts.js?v=data-patterns-1';
const sections=content.sections.slice(1);
const pageNav = [
  ['across', 'Across plants'], ['topics', 'Song topics'], ['feelings', 'Emotion scores'],
  ['reading', 'Checks'], ['basis', 'Counts and sources']
];
const supporting = new Set(['data', 'counts', 'words']);
const navigationSections = ['across', 'topics', 'feelings', 'reading', 'checks', 'patterns-summary', 'basis'];
const windowKeys = {1: 'group_mean_1line_x100', 3: 'final_group_mean_3line_x100', 5: 'group_mean_5line_x100'};

function leadingEmotion(plant, lines) {
  const rows = emotions.filter(row => row.plant === plant);
  return rows.reduce((first, row) => row[windowKeys[lines]] > first[windowKeys[lines]] ? row : first).emotion;
}

function groupsForWindow(lines) {
  const byEmotion = new Map();
  for (const {plant} of charts.frequency) {
    const label = leadingEmotion(plant, lines);
    if (!byEmotion.has(label)) byEmotion.set(label, []);
    byEmotion.get(label).push(plant);
  }
  const rows = [...byEmotion].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([label, plants]) => [cap(label), plants.length, plants.sort().map(cap).join(', ')]);
  return table({headers: ['Highest-scoring emotion', 'Plants', 'Plant names'], rows},
    'Highest of seven displayed mean emotion scores for each plant, ' + lines + '-line context');
}

function acrossPlants() {
  const stable = charts.frequency.filter(({plant}) => {
    const labels = [1, 3, 5].map(lines => leadingEmotion(plant, lines));
    return new Set(labels).size === 1;
  }).length;
  return `<section id="finding-across" class="finding-section" tabindex="-1" aria-labelledby="finding-title-across">
    <header class="finding-section-header"><h2 id="finding-title-across">Which plants share an emotional context?</h2>
    <p>Each of the twenty plants appears once below, grouped by its highest mean model score among the seven emotions in the heatmap. Related text groups carry equal weight.</p></header>
    <label class="window-picker">Lines of verse around each mention
      <select data-window-choice><option value="1">1 line</option><option value="3" selected>Up to 3 lines</option><option value="5">Up to 5 lines</option></select>
    </label>
    <div id="cross-plant-groups" aria-live="polite">${groupsForWindow(3)}</div>
    <p class="finding-caption">The count is the number of plant profiles in each row. The heatmap below shows the strength of each score. Only ${stable} of 20 plants keep the same leading emotion at all three passage lengths.</p>
    <div class="finding-result"><p>Rose and laurel share admiration at all three lengths. What draws the praise? “Cheeks” appears near rose in 38 of 192 groups. “Crown” appears near laurel in 13 of 44. The first points to physical beauty and the second to public honour.</p></div>
    <p class="finding-visible-note">Willow and myrtle offer another comparison. Both often occur in love-themed songs. In the three-line passages, willow scores almost equally for sadness and love. Myrtle scores highest for love and second-highest for sadness.</p>
    <div class="finding-actions"><a class="finding-link" href="#data-patterns?section=topics">Compare whole-song topics</a>
      <a class="finding-text-link" href="#data-patterns?section=feelings">See all seven scores</a></div></section>`;
}
const destinations={data:'#methods?section=corpus',counts:'#collection',words:'#plant?name=rose',topics:'#methods?section=topics',feelings:'#data-patterns?section=reading',reading:'#data-patterns?section=checks',checks:'#methods?section=sensitivity','patterns-summary':'#plants-society'};

function table(data,label){
 return `<div class="finding-table-scroll" tabindex="0" role="region" aria-label="${esc(label)}"><table class="finding-table"><thead><tr>${data.headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${data.rows.map(row=>`<tr>${row.map((v,i)=>i?`<td>${esc(v)}</td>`:`<th scope="row">${esc(v)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function dataPath(s){
 const c=charts.corpus;
 return `<figure class="finding-figure"><ol class="finding-data-path">${[[c.supplied,'Catalogue records supplied'],[c.verse_available,'Records with recovered lyrics'],[c.plant_records,'Records containing selected plants']].map(([n,t])=>`<li data-chart-reveal><strong>${fmt(n)}</strong><span>${t}</span></li>`).join('')}</ol><figcaption>${esc(s.caption)}</figcaption></figure>`;
}
function counts(s){
 const max=Math.max(...charts.frequency.map(r=>r.records));
 return `<figure class="finding-figure finding-frequency"><div class="finding-figure-top"><span>Catalogue records containing each plant</span><span>Records</span></div><ol class="finding-bars">${charts.frequency.map(r=>`<li data-chart-reveal><a href="#plant?name=${r.plant}" aria-label="${cap(r.plant)}: ${r.records} catalogue records. Open plant profile."><span>${cap(r.plant)}</span><span class="finding-bar-track" aria-hidden="true"><span style="width:${r.records/max*100}%"></span></span><strong>${r.records}</strong></a></li>`).join('')}</ol><figcaption>${esc(s.caption)}</figcaption></figure>`;
}
function words(s){
 return `<div class="finding-words"><figure class="finding-figure">${roseCloud(charts.rose_word_groups,charts.frequency.find(p=>p.plant==='rose').groups)}<figcaption>${esc(s.caption)}</figcaption></figure><div class="finding-word-table">${table(s.table,'Five recurring words near rose')}<details class="finding-details"><summary>All 24 word-cloud counts</summary>${table({headers:['Nearby word','Text groups'],rows:Object.entries(charts.rose_word_groups).map(([w,n])=>[w,`${n} / 192`])},'All rose word-cloud counts')}</details></div></div>`;
}
function heatmapTable(){
 const labels=['admiration','love','desire','joy','sadness','fear','anger'];
 return `<details class="finding-details finding-heatmap-data"><summary>View the emotion scores as a table</summary><p>Each cell shows the three-line score × 100, followed by the minimum–maximum across one-, three- and five-line contexts. These ranges are not confidence intervals.</p><div class="finding-table-scroll" tabindex="0" role="region" aria-label="All twenty plants and seven emotion scores; scroll horizontally for all columns"><table class="finding-table"><thead><tr><th scope="col">Plant</th><th scope="col">Records</th><th scope="col">Groups</th>${labels.map(l=>`<th scope="col">${cap(l)}</th>`).join('')}</tr></thead><tbody>${charts.frequency.map(p=>`<tr><th scope="row">${cap(p.plant)}</th><td>${p.records}</td><td>${p.groups}</td>${labels.map(l=>{const r=emotions.find(r=>r.plant===p.plant&&r.emotion===l);return `<td><strong>${r.final_group_mean_3line_x100.toFixed(1)}</strong><span class="finding-range">${r.context_min_x100.toFixed(1)}–${r.context_max_x100.toFixed(1)}</span></td>`;}).join('')}</tr>`).join('')}</tbody></table></div><a class="finding-text-link" href="data/findings/emotion-overview.csv" download>Download all scores and context-length checks</a></details>`;
}
function markedQuote(q){
 const terms=q.evidence.split('; ').map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 return esc(q.text).replace(new RegExp(`\\b(${terms.join('|')})\\b`,'g'),'<mark>$1</mark>');
}
function readings(s){
 return `<div class="finding-reading-pair">${s.quotes.map((q,i)=>`<article class="finding-verse finding-verse-${i}"><blockquote>${markedQuote(q)}</blockquote><a class="finding-text-link" href="https://ebba.english.ucsb.edu/ballad/${q.ebba_id}/ebba-xml-${q.ebba_id}" target="_blank" rel="noopener">EBBA ${q.ebba_id} · lines ${q.start}–${q.end}</a><dl><div><dt>Feeling</dt><dd>${esc(q.feeling)}</dd></div><div><dt>Plant role</dt><dd>${esc(q.role)}</dd></div><div><dt>Words to notice</dt><dd>${esc(q.evidence)}</dd></div></dl></article>`).join('')}</div><p class="finding-caption">${esc(s.caption)}</p>`;
}
function checks(s){
 return `<figure class="finding-figure"><ol class="finding-check-path"><li data-chart-reveal><strong>${charts.carnation.plant_records} <span>of ${charts.carnation.plant_labeled_records}</span></strong><p>Carnation records carry a death tag.</p></li><li data-chart-reveal><strong>${charts.carnation.positive_group_ids.length}</strong><p>Working text group contains all seven records.</p></li><li data-chart-reveal><strong class="finding-check-reading">Joy in heaven</strong><p>The feeling expressed in the checked passage.</p></li></ol><figcaption>${esc(s.caption)}</figcaption></figure>`;
}
function evidence(s){
 if(s.id==='data')return dataPath(s);
 if(s.id==='counts')return counts(s);
 if(s.id==='words')return words(s);
 if(s.id==='topics')return `<figure class="finding-figure">${topicComparison(charts.topic_comparison)}<figcaption>${esc(s.caption)}</figcaption></figure>`;
 if(s.id==='feelings')return `<div class="finding-figure-actions"><span>20 plants · 7 emotion labels</span><button type="button" class="finding-text-link" data-expand-heatmap>Enlarge chart</button></div><figure class="finding-figure finding-native-emotions">${emotionHeatmap(charts.frequency,emotions,charts.corpus)}<figcaption>${esc(s.caption)}</figcaption></figure>${heatmapTable()}`;
 if(s.id==='reading')return readings(s);
 if(s.id==='checks')return checks(s);
 return '';
}
function details(s){
 return s.details?`<details class="finding-details"><summary>${esc(s.details_title)}</summary><p>${esc(s.details)}</p>${s.data_table?table(s.data_table,'Topic comparison numerators and denominators'):''}${s.id==='topics'?'<a class="finding-text-link" href="#patterns?chart=topics">View the full twenty-plant topic comparison</a>':''}</details>`:'';
}
function sources(){
 return `<details class="finding-details finding-version-note"><summary>Sources and updates</summary><p>This page follows the Data Patterns content plan, version 2, of 28 November 2026. Its later botanical checks give 926 plant-bearing records and 587 working text groups, replacing 929 and 589 in the 24 November report. Vine now appears in 56 records and 35 groups.</p><p>The emotion overview is the final group-weighted figure of 25 November. The original report remains available unchanged; its earlier emotion figure uses different weighting. The supplied 28 November plan also incorporates the later twelve-excerpt qualitative review and the 27 November social-context comparisons.</p><div class="finding-source-links"><a href="data/study.pdf" target="_blank" rel="noopener">24 November research report</a><a href="data/findings/chart-data.json" download>Counts behind this page</a><a href="data/findings/emotion-overview.csv" download>25 November emotion scores</a></div></details>`;
}
function section(s){
 const conclusion=s.id==='patterns-summary';
 return `<section id="finding-${s.id}" class="finding-section${conclusion?' finding-conclusion':''}" aria-labelledby="finding-title-${s.id}" tabindex="-1"><header class="finding-section-header"><h2 id="finding-title-${s.id}">${esc(s.title)}</h2><p>${esc(s.body)}</p></header>${evidence(s)}<div class="finding-result"><p>${esc(s.finding)}</p></div>${s.visible_note?`<p class="finding-visible-note">${esc(s.visible_note)}</p>`:''}${details(s)}<div class="finding-actions"><a class="finding-link" href="${destinations[s.id]}">${esc(s.button)}</a>${s.source_link?`<a class="finding-text-link" href="${esc(s.source_link.url)}" target="_blank" rel="noopener">${esc(s.source_link.label)}</a>`:''}${s.secondary_button?`<a class="finding-link finding-link-secondary" href="#collection">${esc(s.secondary_button)}</a>`:''}</div>${conclusion?sources():''}</section>`;
}
export function initFindings(){
 const page=document.querySelector('#findings');
 const mainSections = sections.filter(item => !supporting.has(item.id));
 const sourceSections = sections.filter(item => supporting.has(item.id));
 page.innerHTML = `<header class="findings-hero"><h1>Patterns across<br><em>twenty plants</em></h1>
   <p>Which plants appear in similar emotional settings? Compare the language around plant names with the topics of the songs that contain them.</p></header>
   <div class="findings-index-shell"><nav class="findings-index" aria-label="On this Data Patterns page">${pageNav.map(([id,label])=>`<a href="#data-patterns?section=${id}" data-finding-nav="${id}">${label}</a>`).join('')}</nav></div>
   <div class="findings-content">${acrossPlants()}${mainSections.map(section).join('')}
   <details id="finding-basis" class="finding-details finding-section" tabindex="-1"><summary>Collection size, plant frequencies and nearby-word counts</summary>
   <p>Coverage tells you how much evidence supports a comparison. Rose draws on 192 groups of related texts, while carnation draws on five.</p>
   ${sourceSections.map(section).join('')}</details></div>`;
 page.querySelector('[data-window-choice]').addEventListener('change', event => {
   page.querySelector('#cross-plant-groups').innerHTML = groupsForWindow(Number(event.target.value));
 });
 initChartReveal(page);
 const expand=page.querySelector('[data-expand-heatmap]');
 expand.addEventListener('click',()=>{
  let dialog=page.querySelector('.finding-chart-dialog');
  if(!dialog){
   dialog=document.createElement('dialog');dialog.className='finding-chart-dialog';dialog.setAttribute('aria-label','Plants and emotional contexts in EBBA');
   const figure=page.querySelector('.finding-native-emotions').cloneNode(true);
   figure.querySelectorAll('[data-chart-reveal]').forEach(row=>row.classList.remove('chart-reveal-ready','chart-visible'));
   dialog.innerHTML='<form method="dialog" class="finding-chart-dialog-head"><button class="finding-link" autofocus>Close chart</button></form>';
   dialog.append(figure);page.append(dialog);
   dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
   dialog.addEventListener('close',()=>expand.focus({preventScroll:true}));
  }
  dialog.showModal();
 });
 // In-page links keep browser Back useful without reinitializing the charts.
 page.querySelectorAll('a[href^="#data-patterns?section="]').forEach(a=>a.addEventListener('click',e=>{
  if(a.getAttribute('href')!==location.hash)return;
  e.preventDefault();jumpToFinding(new URLSearchParams(location.hash.split('?')[1]).get('section'));
 }));
 let queued=false;
 const update=()=>{queued=false;if(page.hidden)return;let active='across';
  const shell=page.querySelector('.findings-index-shell');shell.classList.toggle('is-pinned',shell.getBoundingClientRect().top<=parseFloat(getComputedStyle(shell).top)+1);
  for(const id of navigationSections){if(document.getElementById('finding-'+id).getBoundingClientRect().top<=240)active=id;}
  if(['reading','checks','patterns-summary'].includes(active))active='reading';
  page.querySelectorAll('[data-finding-nav]').forEach(a=>{if(a.dataset.findingNav===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
 };
 window.addEventListener('scroll',()=>{if(!queued&&!page.hidden){queued=true;requestAnimationFrame(update);}},{passive:true});
 window.addEventListener('hashchange',()=>requestAnimationFrame(update));window.addEventListener('resize',()=>requestAnimationFrame(update));requestAnimationFrame(update);
}
export function jumpToFinding(id){
 if(id==='meaning')id='patterns-summary';
 if(!navigationSections.includes(id) && !supporting.has(id))return;
 if(id==='basis' || supporting.has(id)) document.getElementById('finding-basis').open=true;
 const target=document.getElementById('finding-'+id);target?.scrollIntoView({behavior:'instant',block:'start'});target?.focus({preventScroll:true});
}
