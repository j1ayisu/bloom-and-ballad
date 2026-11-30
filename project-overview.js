import { studyCounts } from './study-counts.js';
export const overviewCounts = studyCounts;
export const overviewStops=[.25,.86];
export const overviewPage=progress=>Math.min(1,Math.floor(Math.max(0,progress)*2));
export const overviewTheatreProgress=progress=>Math.min(.68,Math.max(0,(progress-.5)*2)*.85);
const fmt=n=>n.toLocaleString('en-US');
const specimens=['rose','willow','barley','tobacco','laurel'];
export const overviewSpreads=[{
 left:`<header class="overview-heading"><h2>Bloom &amp; Ballad</h2><p class="overview-lead">How do plants express emotion in English broadside ballads?</p></header>
 <p class="overview-description">These twenty plant names each appeared in at least ten archive records in the initial search. Their lyrics connect the garden to stories of love, loss and public honour.</p>
 <div class="overview-specimens" aria-label="Selected plant illustrations">${specimens.map(name=>`<img src="assets/plant-atlas/${name}.webp" alt="${name}" width="1024" height="1536">`).join('')}</div>
 <p class="overview-scope"><strong>${overviewCounts.plants} plants in ${fmt(overviewCounts.matchingRecords)} records</strong> from a collection of ${fmt(overviewCounts.catalogueRecords)} English Broadside Ballad Archive records.</p>`,
 right:`<header class="overview-heading overview-examine-heading"><h2>What we examine</h2></header>
 <div class="overview-questions"><p><strong>Frequency:</strong> Where and how often does each plant appear?</p><p><strong>Context:</strong> What words, themes, and emotions surround it?</p><p><strong>Meaning:</strong> What role does it play, and what social ideas does it express?</p></div>
 <section class="overview-brief-section"><h3>How we study it</h3><p>We combine text analysis with close reading of lyrics, refrains, and changing song endings.</p></section>
 <section class="overview-brief-section"><h3>Main finding</h3><p>Plants have recurring emotional associations, while individual songs give those associations different meanings.</p></section>
 <div class="overview-page-footer"><button type="button" class="overview-turn" data-overview-turn="1">Read a song</button></div>`
}];
