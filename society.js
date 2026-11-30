import {societyContent as content,societyComparisons as comparisons,societyScholarship as scholarship,societyRefrains as refrains,societyNarratives as narratives} from './society-data.js?v=society-v3-1';
import {initChartReveal} from './findings-charts.js?v=data-patterns-1';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=s=>s[0].toUpperCase()+s.slice(1);
const pct=n=>Number(n).toFixed(1);
const gap=n=>`${n>0?'+':''}${pct(n)}`;
const nav=[['comparison','Comparison'],['beauty','Beauty'],['choice','Choice'],['pleasure','Pleasure'],['honour','Honour'],['ceremony','Ceremony'],['song-form','Song form'],['conclusion','Conclusion']];
const external=(url,label)=>`<a class="soc-text-link" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
const sourceLink=q=>external(q.url,`EBBA ${q.ebba_id} · lines ${q.start}–${q.end}`);
const plantLinks=plants=>plants.map(plant=>`<a class="soc-plant-link" href="#plant?name=${plant.toLowerCase()}">${esc(plant)}</a>`).join('');
const refs=ids=>`<ul class="soc-references">${ids.map(id=>{const s=scholarship.find(r=>r.id===id);return `<li>${external(s.url,`${s.author} (${s.year})`)}<span>${esc(s.locator)}</span></li>`}).join('')}</ul>`;
const details=(title,body,classes='')=>`<details class="soc-details ${classes}"><summary>${esc(title)}</summary><div class="soc-details-body">${body}</div></details>`;
const header=(id,title,body='')=>`<header class="soc-section-header"><h2 id="soc-title-${id}">${esc(title)}</h2>${body?`<p>${esc(body)}</p>`:''}</header>`;
const section=(id,body,classes='')=>`<section id="soc-${id}" class="soc-section ${classes}" tabindex="-1" aria-labelledby="soc-title-${id}">${body}</section>`;

export function comparisonChart(rows){
 return `<div class="soc-stat-chart"><div class="soc-chart-legend"><span><i class="soc-swatch"></i>Plant records</span><span><i class="soc-swatch soc-background"></i>Comparison records</span><span>0–100% scale</span></div><ul class="soc-stat-rows">${rows.map(r=>`<li class="soc-stat-row" data-chart-reveal data-plant="${r.plant}" data-topic="${esc(r.topic)}"><h4>${cap(r.plant)}<span>${esc(r.topic)}</span></h4><div class="soc-bar-pair">${[['Plant records',r.plant_percent,r.plant_records,r.plant_denominator,''],['Comparison records',r.background_percent,r.background_records,r.background_denominator,' soc-background']].map(([label,value,n,d,cls])=>`<div class="soc-bar-line"><span class="soc-sr-only">${label}: </span><div class="soc-bar-track" aria-hidden="true"><span class="soc-bar-fill${cls}" style="width:${value}%"></span></div><span class="soc-bar-value"><strong>${pct(value)}%</strong><span>(${n}/${d})</span></span></div>`).join('')}</div><div class="soc-gap"><strong>${gap(r.record_gap_pp)}</strong><span>percentage points</span></div></li>`).join('')}</ul><p class="soc-caption">Full supplied collection; records with topic labels. Gap = plant percentage minus comparison percentage.</p></div>`;
}

export function sensitivityTable(rows){
 return `<div class="soc-table-scroll" tabindex="0" role="region" aria-label="Sensitivity checks; scroll horizontally for every comparison"><table class="soc-table"><thead><tr><th scope="col">Plant / topic</th><th scope="col">Records gap</th><th scope="col">Equal-group gap</th><th scope="col">Restricted gap (focal n/N)</th><th scope="col">Leave-one-group range</th></tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${cap(r.plant)} / ${esc(r.topic)}</th><td>${gap(r.record_gap_pp)}</td><td>${gap(r.equal_group_gap_pp)}</td><td>${gap(r.restricted_gap_pp)} (${r.restricted_plant_records}/${r.restricted_plant_denominator})</td><td>${r.leave_one_group_gap_range_pp.map(gap).join(' to ')}</td></tr>`).join('')}</tbody></table></div><p class="soc-note">All gaps and ranges are percentage points. Ranges are diagnostic changes, not confidence intervals. The restricted subset provisionally meets England and 1601–1700 metadata rules. Comparison groups differ by plant and counting rule.</p>`;
}

function comparisonRecords(){
 return details(content.comparison_method.link,`<p>${esc(comparisons.description)}</p><div class="soc-records">${comparisons.rows.map(r=>`<details class="soc-record" id="soc-record-${r.ebba_id}"><summary><span class="soc-record-heading"><strong>${esc(r.title)}</strong><span>${esc(r.theme)} · EBBA ${r.ebba_id} · ${esc(r.date)}</span></span></summary><div class="soc-record-body"><dl class="soc-record-fields">${[['Theme',r.theme],['Feeling',r.feeling],['Plant & social link',r.plant_and_social_link],['Ending',r.outcome],['Counter-reading',r.counter_reading],['Evidence link',r.link_level],['Printing place',r.place],['Working text group',r.working_group],['Reading scope',r.read_scope],['Tune instructions',r.tune_instructions.join(' / ')]].map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><h4>Source passages</h4>${r.quotes.map(q=>`<figure class="soc-full-passage"><blockquote>${esc(q.text)}</blockquote><figcaption>${external(r.source_url,`EBBA ${r.ebba_id} · lines ${q.start}–${q.end}`)}</figcaption></figure>`).join('')}<p class="soc-note">${esc(r.status)}</p><div class="soc-actions">${external(r.catalogue_url,'Catalogue record')}${external(r.source_url,'Complete original transcription')}</div></div></details>`).join('')}</div><div class="soc-actions">${external('data/society/comparison-table.html','Open the complete comparison table')}<a class="soc-text-link" href="data/society/comparisons.json" download>Download the 17 records</a></div>`,'soc-comparison-ledger');
}

function method(){
 const m=content.comparison_method;
 return section('comparison',header('comparison',m.title,m.body)+`<ol class="soc-method-counts"><li data-chart-reveal><strong>20 <span>plants</span></strong><p>Shared word and topic procedure</p></li><li data-chart-reveal><strong>40 <span>passages</span></strong><p>Two existing profile passages per plant</p></li><li data-chart-reveal><strong>17 <span>records / groups</span></strong><p>Complete transcriptions compared with the same questions</p></li></ol><p class="soc-selection">${esc(m.selection)}</p><ol class="soc-method-rules">${m.rules.map(r=>`<li>${esc(r)}</li>`).join('')}</ol>${comparisonRecords()}${details('Selection, additional retrieval and scope',`<p>${esc(m.extra_check)}</p><p>${esc(m.scope)}</p>`)}`);
}

export function quoteCard(q){
 return `<article class="soc-quote"><header><h3>${esc(q.title)}</h3><p class="soc-date">${esc(q.date)}</p></header><p class="soc-voice">${esc(q.voice)}</p><blockquote data-ebba="${q.ebba_id}" data-lines="${q.preview_start}-${q.preview_end}">${esc(q.preview)}</blockquote><p class="soc-gloss">${esc(q.gloss)}</p>${sourceLink({...q,start:q.preview_start,end:q.preview_end})}</article>`;
}

function narrativeDiagram(){
 return details('Follow three narrative paths',`<div class="soc-narratives">${narratives.map(r=>`<article><h4>${esc(r.title)}</h4><ol>${r.stages.map(s=>`<li><span>${esc(s.label)}</span>${external(`https://ebba.english.ucsb.edu/ballad/${r.ebba_id}/ebba-xml-${r.ebba_id}`,`EBBA ${r.ebba_id} · ${s.lines}`)}</li>`).join('')}</ol></article>`).join('')}</div>`);
}

function story(s){
 const e=s.evidence;
 const dataSection=e.stats.length?comparisonChart(e.stats):'';
 const complete=`<p>${esc(s.detail)}</p><div class="soc-full-pair">${s.quotes.map(q=>`<figure class="soc-full-passage"><blockquote>${esc(q.text)}</blockquote><figcaption>${sourceLink(q)}</figcaption></figure>`).join('')}</div>`;
 return section(s.id,`<header class="soc-story-header"><div>${s.id==='ceremony'?`<p class="soc-scope-label">${esc(s.evidence_level)}</p>`:''}<h2 id="soc-title-${s.id}">${esc(s.title)}</h2></div><div class="soc-plant-links">${plantLinks(s.plants)}</div></header><h3 class="soc-stage-title">Measured pattern</h3><p class="soc-local">${esc(e.local)}</p>${dataSection}<p class="soc-check"><strong>Checks.</strong> ${esc(e.check)}</p><p class="soc-support">${esc(e.claim)}</p>${e.stats.length?details('View the full sensitivity checks',sensitivityTable(e.stats)):''}<div class="soc-quote-pair">${s.quotes.map(quoteCard).join('')}</div><div class="soc-interpretation"><h3>What the comparison explains</h3><div><p>${esc(s.interpretation)}</p><p class="soc-takeaway">${esc(s.takeaway)}</p><p class="soc-scholarship">${esc(s.scholarship)}</p>${refs(s.refs)}<p class="soc-boundary">${esc(e.boundary)}</p></div></div>${details(s.detail_title,complete)}${s.id==='choice'?narrativeDiagram():''}<div class="soc-actions"><a class="soc-text-link" href="#data-patterns?section=${s.id==='beauty'?'words':'topics'}">${esc(s.evidence_link||'See the word and topic evidence')}</a></div>`);
}

function refrainSelected(song,chosen=0){
 const s=song.sections[chosen];
 return `<p class="soc-note">Written section ${s.number} · lines ${s.start}–${s.end}${s.self_referential?' · Self-referential final section':''}</p><blockquote>${esc(s.text)}</blockquote>${external(song.url,`EBBA ${song.ebba_id} · original transcription`)}`;
}

function songForm(){
 const s=content.song_form;
 return section('song-form',header('song-form',s.title,s.body)+`<figure class="soc-refrain-chart">${refrains.map((r,index)=>`<article class="soc-refrain" data-chart-reveal><header><h3>${esc(r.title)}</h3><span>EBBA ${r.ebba_id}</span></header><div class="soc-sequence" role="group" aria-label="Written sections in ${esc(r.title)}">${r.sections.map((s,i)=>`<button type="button" class="${s.self_referential?'soc-ending':''}" data-refrain-song="${index}" data-refrain-section="${i}" aria-controls="soc-refrain-${r.ebba_id}" aria-pressed="${i===0}" aria-label="Read written section ${s.number}, lines ${s.start} to ${s.end}${s.self_referential?', names the song':''}">${s.number}</button>`).join('')}</div><p class="soc-note">${index===0?'Endings 1–9 prevent or end willow-wearing; 10 names the song.':'Every group ends with a rebuke of the drinkers, in variant spellings.'}</p><div id="soc-refrain-${r.ebba_id}" class="soc-refrain-reading" aria-live="polite" aria-atomic="true">${refrainSelected(r)}</div></article>`).join('')}<figcaption>${esc(s.caption)}</figcaption></figure><p class="soc-support">${esc(s.takeaway)}</p><p>${esc(s.scholarship)}</p>${refs(s.refs)}${details('Written endings and original transcriptions',`<p>${esc(s.detail)}</p><div class="soc-actions">${refrains.map(r=>external(r.url,`${r.title} · EBBA ${r.ebba_id}`)).join('')}</div>`)}`);
}

function conclusion(){
 const c=content.closing;
 const pairs=[['Body words and love-topic contrasts','Beauty, service and expressed desire'],['Willow / love and wearable vocabulary','Reconciliation and refusal'],['Barley / tobacco and alcohol contrasts','Paid welcome, restraint and care'],['Laurel / military and crowning words','Honour and disputed participation']];
 return section('conclusion',header('conclusion',c.title)+`<p>${esc(c.body)}</p><p class="soc-conclusion-lead">${esc(c.takeaway)}</p><div class="soc-conclusion-map"><div class="soc-map-head"><strong>Measured across records / groups</strong><strong>Explained in selected songs</strong></div>${pairs.map(([a,b])=>`<div><span>${a}</span><span>${b}</span></div>`).join('')}</div><p class="soc-boundary">${esc(c.scope)}</p><div class="soc-actions">${c.links.map((l,i)=>`<a class="soc-link" href="${['#data-patterns','#collection','#plants-society?section=sources'][i]}">${esc(l.label)}</a>`).join('')}</div>${details('Historical sources and page evidence',`<div id="soc-sources" tabindex="-1"><ul class="soc-source-list">${scholarship.filter(s=>['K','B','L','M','C'].includes(s.id)).map(s=>`<li>${external(s.url,`${s.author} (${s.year}). ${s.title}`)}<p>${esc(s.locator)}</p></li>`).join('')}</ul><p class="soc-note">Page content follows the supplied Plants & Society plan, version 3, 28 November 2026. The statistics and selected interpretations reuse the 27 November social-context study. No new corpus coding or emotion-model run is represented here.</p><div class="soc-actions"><a class="soc-text-link" href="data/society/topic-evidence.json" download>Topic comparisons and checks</a><a class="soc-text-link" href="data/society/comparisons.json" download>17-song comparative records</a><a class="soc-text-link" href="data/society/source-register.json" download>Source register</a>${external('data/society/content-plan.pdf','Supplied content plan')}${external('data/study.pdf','Final research report')}</div></div>`,'soc-source-details')}`,'soc-conclusion');
}

export function renderSociety(){
 return `<header class="soc-hero"><h1>From measured patterns to historical <em>meaning.</em></h1><div><p>${esc(content.hero.body)}</p><p class="soc-hero-scope">${esc(content.hero.scope)}</p></div></header><div class="soc-index-shell"><nav class="soc-index" aria-label="On this Plants and Society page">${nav.map(([id,label])=>`<a href="#plants-society?section=${id}" data-soc-nav="${id}">${label}</a>`).join('')}</nav></div>${method()}<aside class="soc-count-note"><p>${esc(content.hero.count_note)}</p></aside>${content.stories.map(story).join('')}${songForm()}${conclusion()}`;
}

export function initSociety(){
 const page=document.getElementById('songs');page.innerHTML=renderSociety();
 initChartReveal(page);
 page.addEventListener('click',event=>{
  const button=event.target.closest('[data-refrain-song]');
  if(button){
   const song=refrains[Number(button.dataset.refrainSong)];
   button.closest('.soc-sequence').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
   document.getElementById('soc-refrain-'+song.ebba_id).innerHTML=refrainSelected(song,Number(button.dataset.refrainSection));
  }
  const a=event.target.closest('a[href^="#plants-society?section="]');
  if(a&&a.getAttribute('href')===location.hash){event.preventDefault();jumpToSociety(new URLSearchParams(location.hash.split('?')[1]).get('section'));}
 });
 let queued=false;
 const update=()=>{
  queued=false;if(page.hidden)return;let active=nav[0][0];
  const shell=page.querySelector('.soc-index-shell');shell.classList.toggle('is-pinned',shell.getBoundingClientRect().top<=parseFloat(getComputedStyle(shell).top)+1);
  for(const [id] of nav){if(document.getElementById('soc-'+id).getBoundingClientRect().top<=240)active=id;}
  page.querySelectorAll('[data-soc-nav]').forEach(a=>{if(a.dataset.socNav===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
 };
 window.addEventListener('scroll',()=>{if(!queued&&!page.hidden){queued=true;requestAnimationFrame(update);}},{passive:true});
 window.addEventListener('hashchange',()=>requestAnimationFrame(update));window.addEventListener('resize',()=>requestAnimationFrame(update));requestAnimationFrame(update);
}

export function jumpToSociety(id){
 if(id==='sources')document.querySelector('#songs .soc-source-details').open=true;
 const target=document.getElementById('soc-'+id);
 if(!target)return;target.scrollIntoView({behavior:'instant',block:'start'});target.focus({preventScroll:true});
}
