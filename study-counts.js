import { findingsCharts } from './findings-data.js?v=plant-comparisons';

// Record and group counts come from the same table that draws Data Patterns.
// The line and mention totals reconcile with data/findings/current-plant-counts.csv.
const { corpus } = findingsCharts;
export const studyCounts = {
  catalogueRecords: corpus.supplied,
  recoveredLyrics: corpus.verse_available,
  matchingRecords: corpus.plant_records,
  workingGroups: corpus.text_groups,
  plants: corpus.plants,
  plantLines: 1971,
  occurrences: 2040,
};
