import XLSX from 'xlsx';
import fs from 'fs';

// Read the Excel file
const workbook = XLSX.readFile('attached_assets/Cleaned_Itinerary (1) 2_1751831366801.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];

// Convert to CSV
const csvData = XLSX.utils.sheet_to_csv(worksheet);

// Write to file
fs.writeFileSync('complete-itinerary.csv', csvData);

console.log('Excel file converted to CSV successfully!');
console.log('First few lines:');
console.log(csvData.split('\n').slice(0, 5).join('\n'));
console.log(`\nTotal rows: ${csvData.split('\n').length}`);