import { importCSVData } from "./server/import-csv-data";

async function runImport() {
  try {
    console.log('Starting CSV import...');
    const result = await importCSVData('./attached_assets/RV Harvey Samples Data - 07.04.25 - Oregon Coast of Scratch Pad (As Of 06.15.25) 1_1751678482936.csv');
    console.log('Import completed:', result);
  } catch (error) {
    console.error('Import failed:', error);
  }
}

runImport();