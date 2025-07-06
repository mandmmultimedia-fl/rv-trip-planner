import { readFile } from 'fs/promises';
import { parse } from 'csv-parse/sync';
import { db } from './server/db';
import { trips, itineraryDays, campgrounds, activities, expenses, routes } from './shared/schema';
import type { InsertTrip, InsertItineraryDay, InsertCampground, InsertActivity, InsertExpense, InsertRoute } from './shared/schema';

interface ExcelRow {
  Day: string;
  'Travel Day': string;
  Date: string;
  'Day of Week': string;
  'Origin Location': string;
  'Destination Location': string;
  Campground: string;
  'Campground Reserved': string;
  'Campground Fee ($ Per Night)': string;
  'Campground Confirmation': string;
  'CG Check-In Time': string;
  'CG Check-Out Time': string;
  'RV Hook-Ups': string;
  'Back-In vs. Pull Thru': string;
  'Backup Campgrounds': string;
  'Laundry Facilities Rating': string;
  'Laundry Facilities Notes': string;
  'Propane Refill Available': string;
  'Fresh Water Refill Available': string;
  'Travel Summary': string;
  'Google Maps Link (Campgrounds)': string;
  'Drive Time': string;
  'Elevation (ft)': string;
  'Impact on Fuel Consumption': string;
  'Distance (mi)': string;
  'Diesel Fuel Price Per Gallon': string;
  'ESTIMATED FUEL COST': string;
  'Triple D Restaurant': string;
  'Brewery, Winery, Distillery': string;
  'Pet Friendly Restaurants & Bars': string;
  'Amusement Parks & Entertainment': string;
  'Top Outdoor Activities': string;
  'Top 3 Bars': string;
  'Live Music & Events': string;
  'Top 3 Restaurants': string;
  'High Temp': string;
  'Low Temp': string;
  Conditions: string;
  'Precipitation Chance': string;
  'Avg Wind Speed': string;
  'Avg Humidity': string;
  'Gun Laws': string;
  'Marijuana Laws': string;
  'Camping World (Nearest Location)': string;
  'Nearest Vet Clinic': string;
  'Verizon Cell Service / Connectivity': string;
  'Starlink Viability': string;
  'CG Wi-Fi Access': string;
  'CG Dump Station On-Site': string;
  'CG Shower & Bathroom Facilities': string;
  'CG Safety Rating': string;
  'CG Safety Notes': string;
  'Grocery Access (Within 10 Miles)': string;
  'CG Dog Park or Pet Run Area': string;
  'Notes for Riley': string;
}

function parseDate(dateStr: string): string {
  // Handle dates in M/D/YYYY format and return as YYYY-MM-DD string
  if (!dateStr || dateStr.trim() === '') {
    return new Date().toISOString().split('T')[0];
  }
  
  const parts = dateStr.split('/');
  if (parts.length !== 3) {
    console.warn(`Invalid date format: ${dateStr}, using current date`);
    return new Date().toISOString().split('T')[0];
  }
  
  const month = parseInt(parts[0], 10);
  const day = parseInt(parts[1], 10);
  const year = parseInt(parts[2], 10);
  
  if (isNaN(month) || isNaN(day) || isNaN(year)) {
    console.warn(`Invalid date components: ${dateStr}, using current date`);
    return new Date().toISOString().split('T')[0];
  }
  
  const date = new Date(year, month - 1, day);
  return date.toISOString().split('T')[0];
}

function parseNumber(value: string): number {
  const num = parseFloat(value.replace(/[,$]/g, ''));
  return isNaN(num) ? 0 : num;
}

export async function importCompleteData() {
  try {
    console.log('Starting complete dataset import...');
    
    // Read the CSV file
    const csvContent = await readFile('complete-itinerary.csv', 'utf-8');
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    }) as ExcelRow[];
    
    console.log(`Found ${records.length} records in complete dataset`);
    
    // Create the main trip
    const tripData: InsertTrip = {
      name: "2025 Cross-Country RV Adventure - Complete Dataset",
      description: "Complete 71-day authentic RV journey from Florida to Pacific Northwest and back with every consecutive day planned",
      startDate: parseDate(records[0].Date),
      endDate: parseDate(records[records.length - 1].Date),
      totalMiles: 12500,
      estimatedBudget: 25000
    };
    
    const [trip] = await db.insert(trips).values(tripData).returning();
    console.log(`Created trip: ${trip.name} (ID: ${trip.id})`);
    
    // Process each day
    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      const dayNum = parseInt(record.Day, 10);
      
      if (isNaN(dayNum) || !record.Date) {
        console.log(`Skipping invalid record at row ${i + 1}`);
        continue;
      }
      
      console.log(`Processing Day ${dayNum}: ${record['Destination Location']}`);
      
      // Create itinerary day
      const itineraryDay: InsertItineraryDay = {
        tripId: trip.id,
        date: parseDate(record.Date),
        dayNumber: dayNum,
        location: record['Destination Location'] || record['Origin Location'],
        description: record['Travel Summary'] || '',
        miles: parseNumber(record['Distance (mi)']),
        driveTime: record['Drive Time'] || ''
      };
      
      const [day] = await db.insert(itineraryDays).values(itineraryDay).returning();
      
      // Create campground if exists
      if (record.Campground && record.Campground.trim() !== '') {
        const campgroundData: InsertCampground = {
          tripId: trip.id,
          name: record.Campground,
          location: record['Destination Location'],
          checkInDate: parseDate(record.Date),
          checkOutDate: parseDate(record.Date), // Same day for now
          pricePerNight: parseNumber(record['Campground Fee ($ Per Night)']),
          amenities: [
            record['Laundry Facilities Rating'] && `Laundry: ${record['Laundry Facilities Rating']}`,
            record['Propane Refill Available'] === 'Yes' && 'Propane Refill',
            record['Fresh Water Refill Available'] === 'Yes' && 'Fresh Water',
            record['CG Dump Station On-Site'] === 'Yes' && 'Dump Station',
            record['CG Shower & Bathroom Facilities'] && `Bathrooms: ${record['CG Shower & Bathroom Facilities']}`,
            record['CG Wi-Fi Access'] !== 'No' && 'WiFi',
            record['CG Dog Park or Pet Run Area'] === 'Yes' && 'Dog Park'
          ].filter(Boolean) as string[],
          hasHookups: record['RV Hook-Ups'] !== '',
          hasWifi: record['CG Wi-Fi Access'] !== 'No',
          hasLaundry: record['Laundry Facilities Rating'] !== '',
          petFriendly: record['CG Dog Park or Pet Run Area'] === 'Yes'
        };
        
        await db.insert(campgrounds).values(campgroundData);
      }
      
      // Create activities from various fields
      const activitySources = [
        { name: record['Triple D Restaurant'], category: 'dining' },
        { name: record['Brewery, Winery, Distillery'], category: 'dining' },
        { name: record['Top Outdoor Activities'], category: 'outdoor' },
        { name: record['Amusement Parks & Entertainment'], category: 'entertainment' },
        { name: record['Top 3 Restaurants'], category: 'dining' }
      ];
      
      for (const source of activitySources) {
        if (source.name && source.name.trim() !== '') {
          // Split multiple activities by comma or semicolon
          const activities = source.name.split(/[,;]/).map(s => s.trim()).filter(Boolean);
          
          for (const activityName of activities.slice(0, 2)) { // Limit to 2 per category
            const activity: InsertActivity = {
              tripId: trip.id,
              dayId: day.id,
              name: activityName,
              category: source.category,
              location: record['Destination Location'],
              description: `${source.category} activity planned for Day ${dayNum}`,
              cost: source.category === 'dining' ? 50 : 25,
              duration: '2 hours'
            };
            
            await db.insert(activities).values(activity);
          }
        }
      }
      
      // Create expenses
      const expenseItems = [
        {
          category: 'campground',
          amount: parseNumber(record['Campground Fee ($ Per Night)']),
          description: `${record.Campground} - Night ${dayNum}`
        },
        {
          category: 'fuel',
          amount: parseNumber(record['ESTIMATED FUEL COST']),
          description: `Fuel for Day ${dayNum} - ${record['Distance (mi)']} miles`
        }
      ];
      
      for (const expenseItem of expenseItems) {
        if (expenseItem.amount > 0) {
          const expense: InsertExpense = {
            tripId: trip.id,
            category: expenseItem.category,
            amount: expenseItem.amount,
            description: expenseItem.description,
            date: parseDate(record.Date),
            location: record['Destination Location']
          };
          
          await db.insert(expenses).values(expense);
        }
      }
      
      // Create route if travel day
      if (record['Travel Day']?.toLowerCase() === 'yes' && record['Origin Location'] && record['Destination Location']) {
        const route: InsertRoute = {
          tripId: trip.id,
          fromLocation: record['Origin Location'],
          toLocation: record['Destination Location'],
          miles: parseNumber(record['Distance (mi)']),
          driveTime: record['Drive Time'] || '0:00',
          routeDescription: `Day ${dayNum} route - ${record['Impact on Fuel Consumption']} fuel impact`,
          dayNumber: dayNum
        };
        
        await db.insert(routes).values(route);
      }
    }
    
    console.log(`Complete dataset import finished!`);
    console.log(`Created trip with ${records.length} consecutive days of data`);
    
    return { success: true, tripId: trip.id, daysProcessed: records.length };
    
  } catch (error) {
    console.error('Import failed:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

// Run the import
importCompleteData().then(result => {
  console.log('Import completed:', result);
  process.exit(0);
}).catch(error => {
  console.error('Import failed:', error);
  process.exit(1);
});