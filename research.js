import { studyCounts } from './study-counts.js';
import {initFindings} from './findings.js?v=plant-comparisons';
import {initSociety} from './society.js?v=society-v3-1';
// Final report, revised 24 November 2026. Data are transcribed, never re-estimated.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=s=>s[0].toUpperCase()+s.slice(1),fmt=n=>Number(n).toLocaleString('en-US');
let report;
const pdf=(n,label=`Final report · p. ${n}`)=>`<a class="report-ref" href="data/study.pdf#page=${n}" target="_blank" rel="noopener">${label}</a>`;
const link=(n,label)=>`<a class="text-link" href="#report?page=${n}">${label||esc(report.pages[n-1].title)}</a>`;
const heading=(label,title,copy,page=1)=>`<div class="page-heading"><div><h1>${title}</h1><p>${copy}</p></div>${pdf(page)}</div>`;
export function reportBlocks(page){return page.blocks.map(b=>{
 switch(b.kind){
 case 'h':return `<h3>${b.html}</h3>`;
 case 'p':return b.style==='quote'?`<blockquote>${b.html}</blockquote>`:`<p class="report-${esc(b.style||'body')}">${b.html}</p>`;
 case 'image':return `<figure class="final-report-figure"><a href="${b.asset}" target="_blank" aria-label="Enlarge figure ${b.number}: ${esc(b.alt)}"><img src="${b.asset}" alt="${esc(b.alt)} · Figure ${b.number} from the final report" loading="lazy"></a></figure>`;
 case 'table':return `<div class="table-scroll" tabindex="0" role="region" aria-label="Data table from report page ${page.page}"><table class="data-table"><thead><tr>${b.head.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${b.rows.map(row=>`<tr>${row.map((v,i)=>i?`<td>${v}</td>`:`<th scope="row">${v}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 case 'stats':return `<dl class="report-stats">${b.values.map(([n,l])=>`<div><dt>${esc(l)}</dt><dd>${fmt(n)}</dd></div>`).join('')}</dl>`;
 case 'toc':return chapterCards([3,4,8,9,11,71,78,87,90,91,92,98,99,100]);
 default:return '';
 }
}).join('');}
export function reportExcerpt(n,{title=true}={}){const p=report.pages[n-1];return `<article class="report-excerpt" data-report-page="${n}">${title?`<header><h2>${esc(p.title)}</h2>${pdf(n)}</header>`:''}${reportBlocks(p)}</article>`;}
function chapterCards(numbers){return `<div class="report-chapter-grid">${numbers.map(n=>{const p=report.pages[n-1];return `<a href="#report?page=${n}"><h3>${esc(p.title)}</h3></a>`;}).join('')}</div>`;}
const detail=(n,open=false)=>`<details class="final-report-detail" ${open?'open':''}><summary>${esc(report.pages[n-1].title)}</summary>${reportExcerpt(n,{title:false})}${link(n,'Open this chapter')}</details>`;
const downloadRows=()=>[
 ['study.pdf','Final report · PDF · 101 pages'],['plant_frequencies.csv','Plant frequencies · CSV'],['collocates.csv','Complete nearby-word results · CSV'],['plant_topic_comparisons.csv','All 1,040 plant–topic comparisons · CSV'],['emotion_profiles.csv','Primary-model profiles · CSV'],['matched_contrasts.csv','Matched comparisons · CSV'],['sensitivity_profiles.csv','Sensitivity results · CSV'],['contexts.json','All 1,985 audited lyric contexts · JSON'],['readings.json','Fourteen comparative readings · JSON'],['research/theme_context_cases.json','Forty plant-profile readings · JSON'],['reader-check.json','Eight original reader responses · JSON'],['research/human_reader_corrected_inputs.json','Reader excerpts and current model scores · JSON'],['research/analysis_settings.json','Lexical settings · JSON'],['research/topic_protocol.json','Archive-topic protocol · JSON'],['research/correction_protocol.json','Source-text model protocol · JSON'],['research/lexical_correction.json','Lexical correction record · JSON'],['research/leave_one_group_out.csv','Leave-one-group-out results · CSV'],['report-audit.json','Website transcription checks · JSON'],['provenance.json','Report provenance and figure hashes · JSON']
].map(([file,label])=>`<a class="download-row" href="data/${file}" download>${label}</a>`).join('');
export function initResearch(data){
 report=data;
 document.querySelector('#study').innerHTML=heading('THE RESEARCH','Plants, feeling<br>& <em>song.</em>','Twenty plant names, a shared set of questions, and a return to the original verse.')+`<div class="final-study-intro"><div>${reportExcerpt(1,{title:false})}</div><aside><img src="assets/plant-atlas/collection-bouquet.webp" alt="Illustrated botanical collection" width="1254" height="1254"><a class="button primary" href="#collection">Explore the twenty plants</a></aside></div>`+chapterCards([4,6,71,91,92,100]);
 initFindings();
 const statistics = [
   [studyCounts.catalogueRecords, 'Catalogue records examined'],
   [studyCounts.matchingRecords, 'Records containing a selected plant'],
   [studyCounts.workingGroups, 'Groups of related texts'],
   [studyCounts.plantLines, 'Plant-line entries']
 ];
 const countMarkup = statistics.map(([value, label]) => `<div><dt>${label}</dt><dd>${fmt(value)}</dd></div>`).join('');
 document.querySelector('#methods').innerHTML =
   heading('METHODS','From archive<br>to <em>analysis.</em>','How we counted plant names, compared songs and checked our readings.',3) +
   `<dl class="report-stats">${countMarkup}</dl>
   <article class="report-excerpt" id="methods-corpus"><h2>Counting plants in the lyrics</h2>
   <p>We searched ${fmt(studyCounts.recoveredLyrics)} available lyric transcriptions for twenty plant names and their older spellings. Python scripts located matching lines. Checking the words in context removed fourteen uses of <i>vine</i> that meant <i>fine</i>.</p>
   <p>The corrected collection contains ${fmt(studyCounts.occurrences)} written mentions. A refrain can mention a plant several times in one record. Grouping closely related versions lets us check how widely a pattern appears across different texts.</p>
   <a class="text-link" href="data/findings/current-plant-counts.csv" download>Download the corrected plant counts</a></article>
   <article class="report-excerpt" id="methods-topics"><h2>Comparing words and song topics</h2>
   <p>For each plant line we looked one line above and below, within the same verse, and counted a nearby word once per text group. We compared the archive’s topic labels for records containing a plant with labels on other records, excluding related versions of that plant’s texts.</p>
   <a class="text-link" href="#data-patterns?section=topics">See the topic comparisons</a></article>
   <article class="report-excerpt" id="methods-sensitivity"><h2>Checking emotional language</h2>
   <p>We ran the GoEmotions classifier on the original wording and compared one-, three- and five-line passages. Each related-text group gets equal weight in the heatmap. We then read lyrics, refrains and endings to see how the speaker uses the plant.</p>
   <a class="text-link" href="#data-patterns?section=feelings">Explore the heatmap</a></article>
   <h2>Research report of 24 November 2026</h2>
   <p>The chapters below document the earlier analysis. The corrected counts appear at the top of this page.</p>` +
   [3,4,5,8,9,10,92,93,99].map(n => detail(n)).join('') + chapterCards([94,95,96,97,98]);
 initSociety();
 document.querySelector('#resources').innerHTML=heading('RESOURCES','Follow the <em>sources.</em>','The final report, accompanying research results and the evidence behind the website.',100)+`<div class="resource-grid"><a href="data/study.pdf" target="_blank" rel="noopener" class="resource-tile"><h2>Plants, Feeling,<br>and Symbolic Roles<br>in Broadside Songs</h2><p>Revised 24 November 2026 · 101 pages · 53 figures.</p><b>Open unchanged PDF</b></a><a href="#report?page=1" class="resource-tile"><h2>Move through<br>the evidence.</h2><p>All report chapters, tables, passages and figures, with page references.</p><b>Open the report reader</b></a></div><div class="final-resource-layout"><section><h2>Corrected study data</h2><a class="download-row" href="data/findings/current-plant-counts.csv" download>Plant counts for the 28 November analysis · CSV</a><a class="download-row" href="data/findings/chart-data.json" download>Data Patterns chart values · JSON</a><h2>24 November report downloads</h2><p>These files accompany the dated report and retain its original counts.</p>${downloadRows()}</section><aside><h2>Methods & attribution</h2><p>Original verse is the authority. Archive topics describe entire records. Modern-model scores remain exploratory; the eight actual reader responses are a diagnostic check.</p>${link(99,'Reproducibility & decisions')}<br>${link(100,'References & source access')}<br>${link(101,'Authorship & reuse')}<p>Botanical artwork and 3D models are illustrations. The garden’s arrangement is not an exact quantitative encoding.</p></aside></div>`;
 document.querySelector('#about').innerHTML=heading('SOURCES & REUSE','The roots of<br><em>the research.</em>','Bibliography and attribution from the final report.',100)+reportExcerpt(100,{title:false})+reportExcerpt(101)+`<a class="button outline" href="#resources">Research downloads</a>`;
 document.querySelector('#research-nav').innerHTML=[['study','The study'],['methods','Methods'],['patterns','Visualizations'],['readings','Close readings'],['findings','Data Patterns']].map(([id,t])=>`<a href="#${id==='findings'?'data-patterns':id}" data-research-nav="${id}">${t}</a>`).join('');
 document.querySelector('#readings .page-heading').insertAdjacentHTML('afterend',`<div class="reading-principle">Read affect in the language, the plant’s role, and the speaker’s stance together. These selected comparative readings are retained in the final report; they are not estimates of role prevalence. ${pdf(78,'Final report · pp. 78–89')}</div>`);
}
export function renderReportPage(value){
 const n=Math.min(101,Math.max(1,Number.parseInt(value,10)||1)),p=report.pages[n-1];
 const navigation=`<nav class="report-pagination" aria-label="Report pages">${n>1?`<a href="#report?page=${n-1}">Previous</a>`:'<span></span>'}<span>${n} / 101</span>${n<101?`<a href="#report?page=${n+1}">Next</a>`:'<a href="#resources">Resources</a>'}</nav>`;
 document.querySelector('#report').innerHTML=`<div class="report-reader-toolbar"><a href="#resources" class="text-link">All resources</a><label>Go to report page <select id="report-page-select">${report.pages.map(x=>`<option value="${x.page}" ${x.page===n?'selected':''}>${x.page} · ${esc(x.title)}</option>`).join('')}</select></label></div>${heading(esc(p.section),esc(p.title),'Source report text and figures · revised 24 November 2026',n)}${navigation}${reportExcerpt(n,{title:false})}${navigation}`;
 document.querySelector('#report-page-select').onchange=e=>location.hash=`report?page=${e.target.value}`;
}
export const chartSources={frequency:[6,'Frequency within the selected panel'],topics:[72,'Archive topic comparisons · pp. 72–74'],emotion:[94,'Original-text model profiles and matched comparisons · pp. 94–95'],words:[8,'Local words: shared method and twenty profiles'],repetition:[7,'Repetition and willow roles · pp. 7, 80, 87–89'],robustness:[96,'Current source-text sensitivity checks'],diagnostics:[97,'Input correction and actual reader evidence · pp. 97–98']};
export function chartCitation(chart){const [p,t]=chartSources[chart];return `<div class="chart-provenance"><span>${t}</span>${pdf(p)}</div>`;}
export function renderAnalysisChart({chart,plants,wordPlant,metric,onMetric,onWordPlant,onPlant,onWord}){
 const el=document.querySelector('#chart-content');let html=chartCitation(chart);
 const options=(entries,current)=>entries.map(([v,l])=>`<option value="${v}" ${v===current?'selected':''}>${l}</option>`).join('');
 const bars=(rows,max)=>`<div class="bar-chart">${rows.map(r=>`<button class="bar-row" ${r.plant?`data-result-plant="${r.plant}"`:`data-result-word="${esc(r.word)}"`} aria-label="${esc(r.label)}: ${r.value}"><span class="bar-label">${esc(r.label)}</span><span class="bar-track"><span class="bar-fill" style="width:${r.value/max*100}%"></span></span><span class="bar-value">${r.value}</span></button>`).join('')}</div>`;
 if(chart==='frequency'){
  const labels={records:'Catalogue records',occurrences:'Written occurrences',groups:'Working text groups'},sorted=[...plants].sort((a,b)=>b[metric]-a[metric]);
  html+=`<div class="chart-panel"><div class="chart-heading"><div><h2>How often does a plant appear?</h2><p>Different units reveal distribution and repetition.</p></div><label>Count by <select id="frequency-metric">${options(Object.entries(labels),metric)}</select></label></div>${bars(sorted.map(p=>({label:cap(p.plant),plant:p.plant,value:p[metric]})),Math.max(...plants.map(p=>p[metric])))}<p class="annotation">${labels[metric]} · Fixed twenty-name panel. Record denominator: 5,818. Records with multiple plants contribute to each; working groups are heuristic families.</p><a class="text-link" href="data/plant_frequencies.csv" download>Download frequency data</a></div>${detail(6)}`;
 }else if(chart==='words'){
  const p=plants.find(p=>p.plant===wordPlant)||plants[0],rows=p.top_ten.map(w=>p.collocates.find(r=>r.word===w));
  html+=`<div class="chart-panel"><div class="chart-heading"><div><h2>The words around ${p.plant}</h2><p>Top ten from the final report. Each word counts once per working text group.</p></div><label>Select a plant <select id="words-plant">${options(plants.map(p=>[p.plant,cap(p.plant)]),p.plant)}</select></label></div><div class="final-word-comparison"><div>${bars(rows.map(w=>({label:w.word,word:w.word,value:w.groups})),Math.max(...rows.map(w=>w.groups)))}<p class="annotation">Group denominator: ${p.groups}. Counts below three groups are illustrative.</p></div><img src="${p.cloudAsset}" alt="${cap(p.plant)} word cloud from the final report"></div><p>${esc(p.association.observation)}</p><a class="text-link" href="#plant?name=${p.plant}&section=words">Read the complete ${p.plant} analysis</a></div>${detail(8)}`;
 }else if(chart==='topics')html+=[72,73,74].map(n=>reportExcerpt(n)).join('')+`<a class="text-link" href="data/plant_topic_comparisons.csv" download>Download all 1,040 comparisons</a>`;
 else if(chart==='emotion')html+=[94,95].map(n=>reportExcerpt(n)).join('')+`<a class="text-link" href="data/emotion_profiles.csv" download>Download all current model profiles</a>`;
 else if(chart==='repetition')html+=[7,80,87].map(n=>reportExcerpt(n)).join('')+chapterCards([88,89]);
 else if(chart==='robustness')html+=reportExcerpt(96)+`<a class="text-link" href="data/sensitivity_profiles.csv" download>Download current sensitivity results</a>`;
 else if(chart==='diagnostics')html+=reportExcerpt(97)+reportExcerpt(98)+`<details class="final-report-detail"><summary>Read the eight original reader responses</summary><div id="human-check-table">Loading reader observations…</div></details>`;
 el.innerHTML=html;
 el.querySelector('#frequency-metric')?.addEventListener('change',e=>onMetric(e.target.value));
 el.querySelector('#words-plant')?.addEventListener('change',e=>onWordPlant(e.target.value));
 el.querySelectorAll('[data-result-plant]').forEach(b=>b.onclick=()=>onPlant(b.dataset.resultPlant));
 el.querySelectorAll('[data-result-word]').forEach(b=>b.onclick=()=>onWord(wordPlant,b.dataset.resultWord));
 if(chart==='diagnostics')fetch('data/reader-check.json').then(r=>{if(!r.ok)throw Error('Reader data unavailable');return r.json()}).then(rows=>{const t=el.querySelector('#human-check-table');if(t)t.innerHTML=renderReaderCheck(rows)}).catch(()=>{const t=el.querySelector('#human-check-table');if(t)t.innerHTML='<a href="data/reader-check.json">Open the original reader responses</a>';});
}
export function renderReaderCheck(rows){return `<div class="table-scroll"><table class="data-table"><thead><tr><th>Case</th><th>Reader: affect</th><th>Reader: plant role</th><th>Original response & uncertainty</th></tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${esc(r.case_id)}</th><td>${esc(r.emotion_english)}</td><td>${esc(r.role_english)}</td><td><details><summary>Read response</summary><p lang="zh">${esc(r.raw_response_zh)}</p><p>${esc(r.uncertainty_english)}</p></details></td></tr>`).join('')}</tbody></table></div><a href="data/reader-check.json" class="text-link" download>Download all eight original responses</a>`;}
