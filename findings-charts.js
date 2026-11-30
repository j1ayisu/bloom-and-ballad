// Presentation only: use the checked Findings data without altering any values.
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap = value => value[0].toUpperCase() + value.slice(1);
export const emotionLabels = ['admiration','love','desire','joy','sadness','fear','anger'];

export function roseCloud(words, groupCount) {
  const entries = Object.entries(words);
  const maximum = Math.max(...entries.map(([, count]) => count));
  // Font size encodes the same within-plant counts; placement carries no meaning.
  return `<div class="finding-cloud" role="list" aria-label="Words near rose, counted once per working text group">${entries.map(([word, count], i) => {
    const size = 24 + 48 * (count / maximum);
    return `<div class="finding-cloud-item" role="listitem" data-chart-reveal style="--reveal-delay:${(i % 6) * 35}ms;--word-size:${size / 6}cqi;--word-max:${size}px"><span class="finding-cloud-word" tabindex="0" data-word="${esc(word)}" data-count="${count}" aria-label="${esc(word)}: ${count} of ${groupCount} text groups"><span>${esc(word)}</span><span class="finding-cloud-tip" aria-hidden="true">${count} / ${groupCount} groups</span></span></div>`;
  }).join('')}</div>`;
}

export function topicComparison(rows) {
  return `<div class="finding-topic-chart" aria-label="Records carrying the archive topic, percent"><div class="finding-topic-legend"><span><i class="finding-key-plant" aria-hidden="true"></i>Plant records</span><span><i class="finding-key-other" aria-hidden="true"></i>Other records</span></div><div class="finding-topic-axis" aria-hidden="true"><span>0</span><span>25</span><span>50</span><span>75</span><span>100%</span></div><ol class="finding-topic-rows">${rows.map(row => `<li class="finding-topic-row" data-chart-reveal data-topic-plant="${row.plant}"><div class="finding-topic-label"><strong>${cap(row.plant)}</strong><span>${esc(row.topic === 'military / war' ? 'war' : row.topic)}</span></div><div class="finding-topic-pair">${[['plant','Plant records'],['background','Other records']].map(([key, label]) => {
    const value = row[key + '_percent'];
    const count = row[key + '_count'];
    const denominator = row[key + '_denominator'];
    return `<div class="finding-topic-series finding-series-${key}" data-series="${key}" data-value="${value}" data-count="${count}" data-denominator="${denominator}"><div class="finding-topic-track" aria-hidden="true"><span style="width:${value}%"></span></div><span class="finding-topic-value" aria-label="${label}: ${value.toFixed(1)} percent, ${count} of ${denominator} records">${value.toFixed(1)}%</span></div>`;
  }).join('')}</div></li>`).join('')}</ol><p class="finding-axis-title">Records carrying the archive topic (%)</p></div>`;
}

export function heatmapColour(score) {
  // One fixed, linear 0–15 scale, matching the original figure's colour legend.
  const t = Math.max(0, Math.min(1, score / 15));
  const light = [242,244,234], dark = [35,91,99];
  const rgb = light.map((n, i) => Math.round(n + (dark[i] - n) * t));
  const linear = rgb.map(n => { const c = n / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  const luminance = linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
  // Choose the more legible foreground without changing the cell's colour value.
  const darkInkLuminance = .006286, lightInkLuminance = .98977;
  const darkContrast = (luminance + .05) / (darkInkLuminance + .05);
  const lightContrast = (lightInkLuminance + .05) / (luminance + .05);
  return {background: `rgb(${rgb.join(',')})`, ink: lightContrast > darkContrast ? '#fffefa' : '#061417'};
}

export function emotionHeatmap(plants, scores, corpus) {
  const lookup = new Map(scores.map(row => [`${row.plant}/${row.emotion}`, row]));
  return `<div class="finding-live-heatmap"><div class="finding-heatmap-heading"><div><h3>Plants and emotional contexts in EBBA</h3><p>${corpus.plants} selected plants · ${corpus.plant_records} records · ${corpus.text_groups} working text groups</p><p>Original verse · equal weight per working text group</p></div><div class="finding-heatmap-scale"><span>Mean model score × 100</span><div class="finding-heatmap-gradient" aria-hidden="true"></div><div class="finding-heatmap-ticks">${[0,3,6,9,12,15].map(n=>`<span>${n}</span>`).join('')}</div></div></div><div class="finding-heatmap-scroll" tabindex="0" role="region" aria-label="Emotion scores for twenty plants; scroll horizontally for all seven emotions"><table class="finding-heatmap-table"><caption>Large number: 3-line mean score × 100. Small range: 1-, 3- and 5-line sensitivity.</caption><thead><tr><th scope="col">Plant</th><th scope="col">Records</th><th scope="col">Groups</th>${emotionLabels.map(l=>`<th scope="col">${cap(l)}</th>`).join('')}</tr></thead><tbody>${plants.map(p => `<tr data-chart-reveal data-heatmap-plant="${p.plant}"><th scope="row">${cap(p.plant)}</th><td class="finding-heatmap-count">${p.records}</td><td class="finding-heatmap-count">${p.groups}</td>${emotionLabels.map(label => {
    const row = lookup.get(`${p.plant}/${label}`);
    const score = row.final_group_mean_3line_x100;
    const min = row.context_min_x100, max = row.context_max_x100;
    const colour = heatmapColour(score);
    return `<td class="finding-heatmap-cell" data-emotion="${label}" data-score="${score}" data-min="${min}" data-max="${max}" style="--cell-bg:${colour.background};--cell-ink:${colour.ink}"><strong>${score.toFixed(1)}</strong><span>${min.toFixed(1)}–${max.toFixed(1)}</span></td>`;
  }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
}

export function initChartReveal(page) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const targets = [...page.querySelectorAll('[data-chart-reveal]')];
  if (motion.matches || !('IntersectionObserver' in window)) return;
  // Content is readable by default; only a working observer enables the effect.
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || page.hidden) continue;
      entry.target.classList.add('chart-visible');
      observer.unobserve(entry.target);
    }
  }, {threshold: .08, rootMargin: '0px 0px -24px 0px'});
  targets.forEach(target => {target.classList.add('chart-reveal-ready');observer.observe(target);});
  page.addEventListener('focusin', event => {
    const target = event.target.closest('[data-chart-reveal]');
    if (target) {target.classList.add('chart-visible');observer.unobserve(target);}
  });
  motion.addEventListener('change', event => {
    if (event.matches) {targets.forEach(target => target.classList.add('chart-visible'));observer.disconnect();}
  });
  window.addEventListener('beforeprint', () => targets.forEach(target => target.classList.add('chart-visible')));
}
