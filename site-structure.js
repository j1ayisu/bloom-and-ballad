const cap=s=>s[0].toUpperCase()+s.slice(1);
const artNames=['rose','lily','barley','oak','wheat','willow','tobacco','vine','laurel','apple','myrtle','hemp','violet','holly','oat','marigold','carnation','ivy','primrose','rosemary'];
const art=name=>`assets/botanical-cards/${String(artNames.indexOf(name)+1).padStart(2,'0')}-${name}.png`;
const reserve=(title,description,kind='wide')=>`<article class="reserved-panel ${kind}"><div><h2>${title}</h2><p>${description}</p></div><div class="reserved-space"><span>Reserved for the analysis</span></div></article>`;
const heading=(label,title,copy)=>`<div class="page-heading section-heading"><div><span class="eyebrow">${label}</span><h1>${title}</h1><p>${copy}</p></div><span class="section-status">In preparation</span></div>`;

export function initSiteStructure(){
 // Keep every existing report view available, without presenting placeholder
 // graphics as research results or discarding earlier work.
 const findings=document.querySelector('#findings'),conclusions=findings.innerHTML;
 findings.innerHTML=`${heading('FINDINGS','Across the <em>garden.</em>','What becomes visible when we read the twenty plants together?')}
 <div class="reserved-grid">${reserve('Plant frequency','A comparison across the twenty selected plants.')}${reserve('Words & themes','Shared vocabulary and contrasts between plants.')}${reserve('Patterns & interpretation','A place to bring the comparisons together.','full')}</div>
 <details class="existing-research"><summary>Open the existing report conclusions</summary><div class="existing-report-content">${conclusions}</div></details><a class="text-link" href="#patterns">Open existing report visualizations</a>`;
 const methods=document.querySelector('#methods'),methodContent=methods.innerHTML;
 methods.innerHTML=`${heading('METHODS','From archive<br>to <em>analysis.</em>','A traceable route through the sources, data preparation and interpretation.')}
 <div class="reserved-grid">${reserve('Corpus & scope','Sources, coverage and the selected plant panel.')}${reserve('Prepare the data','Lexical matching, review and counting units.')}${reserve('Read the contexts','Nearby words, comparisons and analytical choices.')}${reserve('Return to the songs','Close reading, interpretation and limitations.')}</div>
 <details class="existing-research"><summary>Open the existing data and method walkthrough</summary><div class="existing-report-content">${methodContent}</div></details>`;
 document.querySelector('#songs').innerHTML=`${heading('SONGS & SYMBOLS','Meaning in <em>motion.</em>','How are plant associations formed, changed or refused within particular songs?')}
 <div class="reserved-grid">${reserve('A song and its source','A space for the original verse and archival record.','full')}${reserve('The plant in context','Speaker, action and surrounding language.')}${reserve('A symbol changes','Comparative readings and counterexamples.')}</div><a class="text-link" href="#readings">Open existing close readings</a>`;
 document.querySelector('#resources').innerHTML=`<div class="page-heading section-heading"><div><span class="eyebrow">RESOURCES</span><h1>Follow the <em>sources.</em></h1><p>The report, research data and references behind the project.</p></div></div>
 <div class="resource-grid"><a href="data/study.pdf" target="_blank" rel="noopener" class="resource-tile"><span>THE REPORT</span><h2>Plants, Affect<br>& Symbolic Roles</h2><p>Read the supplied study in full.</p><b>Open PDF</b></a><a href="#about" class="resource-tile"><span>RESEARCH MATERIALS</span><h2>Data &<br>references</h2><p>Existing downloads, provenance and bibliography.</p><b>Browse resources</b></a></div>
 <div class="reserved-grid">${reserve('Further resources','Room for additional reading and project materials.','full')}</div>`;
}

export function renderPlantPage(plants,name,onOpen){
 const plant=plants.find(p=>p.plant===name)||plants[0];if(!plant)return;
 const index=plants.indexOf(plant),page=document.querySelector('#plant');
 page.innerHTML=`<a class="plant-back text-link" href="#collection">All plants</a><div class="plant-page-lead"><div class="plant-page-art"><img src="${art(plant.plant)}" alt="${cap(plant.plant)} botanical card"></div><div><span class="eyebrow">PLANTS · ${plant.kind.toUpperCase()}</span><h1>${cap(plant.plant)}</h1><span class="plant-page-zh" lang="zh">${plant.zh}</span><p>A dedicated space for this plant’s occurrences, nearby words and readings.</p><span class="section-status">Analysis layout in preparation</span><button id="existing-plant-notes" class="text-link">View existing plant notes</button></div></div>
 <div class="reserved-grid">${reserve('Occurrences','Frequency, records and distribution.')}${reserve('Nearby words','Words that recur in this plant’s local contexts.')}${reserve('Word cloud','Space for a source-based vocabulary view.','full')}${reserve('Reading the plant','Interpretation and original song examples.','full')}</div>
 <div class="plant-page-nav"><a href="#plant?name=${plants[(index+plants.length-1)%plants.length].plant}">Previous plant</a><span>${index+1} / ${plants.length}</span><a href="#plant?name=${plants[(index+1)%plants.length].plant}">Next plant</a></div>`;
 document.querySelector('#existing-plant-notes').onclick=()=>onOpen(plant.plant);
}
