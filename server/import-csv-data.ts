import fs from 'fs';
import { parse } from 'csv-parse/sync';
import { storage } from './storage';
import type { InsertTrip, InsertCampground, InsertItineraryDay, InsertActivity, InsertExpense, InsertRoute } from '@shared/schema';

interface CSVRow {
  Day: string;
  Date: string;
  'Day of Week': string;
  'Origin Location': string;
  'Destination Location': string;
  Campground: string;
  'Campground Reserved': string;
  'Campground Confirmation': string;
  'CG Check-In Time': string;
  'CG Check-Out Time': string;
  'RV Hook-Ups': string;
  'Back-In vs. Pull Thru': string;
  'Backup Campgrounds': string;
  'Travel Day': string;
  'Laundry Plan': string;
  'Laundry Facilities Rating': string;
  'Laundry Facilities Notes': string;
  'Propane Refill Available': string;
  'Fresh Water Refill Available': string;
  'Travel Summary': string;
  'Campground Fee ($)': string;
  'Google Maps Link (Campgrounds)': string;
  'Drive Time': string;
  'Elevation (ft)': string;
  'Impact on Fuel Consumption': string;
  'Distance (mi)': string;
  'Diesel Fuel Price Per Gallon': string;
  'Fuel Effiency (Miles Per Gallon)': string;
  'ESTIMATED FUEL COST': string;
  'START THINGS TO DO': string;
  'National Parks / Monuments in Area': string;
  'Triple D Restaurant': string;
  'Sporting Event (with Ticket Link)': string;
  'Brewery, Winery, Distillery': string;
  'Pet Friendly Restaurants & Bars': string;
  'Top Things To Do En Route': string;
  'Amusement Parks & Entertainment': string;
  'Festivals/Events': string;
  'Top Outdoor Activities': string;
  'Top 3 Bars': string;
  'Live Music & Events': string;
  'Top 3 Restaurants': string;
  'WEATHER RELATED DATA': string;
  'High Temp': string;
  'Low Temp': string;
  Conditions: string;
  'Precipitation Chance': string;
  'Avg Wind Speed': string;
  'Avg Humidity': string;
  MISC: string;
  'Gun Laws': string;
  'Marijuana Laws': string;
  'Camping World (Nearest Location)': string;
  'Nearest Vet Clinic': string;
  'NEW IDEAS': string;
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

export async function importCSVData(csvPath: string) {
  try {
    console.log('Starting CSV import...');
    
    // Read and parse CSV file
    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const records: CSVRow[] = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    });

    console.log(`Found ${records.length} records in CSV`);

    // Create the main trip
    const tripData: InsertTrip = {
      name: "2025 Cross-Country RV Adventure",
      description: "Epic 55-day RV journey from Fort Myers, FL to the Pacific Northwest, exploring national parks, iconic cities, and hidden gems across America",
      startDate: "2025-08-28",
      endDate: "2025-12-10",
      estimatedBudget: 15000
    };

    const trip = await storage.createTrip(tripData);
    console.log(`Created trip: ${trip.name} (ID: ${trip.id})`);

    let dayCounter = 1;
    const processedLocations = new Set<string>();

    // Process each CSV row
    for (const row of records) {
      if (!row.Day || !row.Date || row.Day === 'Day') continue; // Skip header rows
      
      const dayNum = parseInt(row.Day);
      if (isNaN(dayNum)) continue;

      console.log(`Processing Day ${dayNum}: ${row['Destination Location']}`);

      // Create itinerary day
      const itineraryDay: InsertItineraryDay = {
        tripId: trip.id,
        dayNumber: dayNum,
        date: row.Date,
        location: row['Destination Location'] || row['Origin Location'],
        description: row['Travel Summary'] || `Day ${dayNum} in ${row['Destination Location']}`,
        miles: parseInt(row['Distance (mi)']) || 0,
        driveTime: row['Drive Time'] || '00:00:00'
      };

      const day = await storage.createItineraryDay(itineraryDay);

      // Create campground if specified
      if (row.Campground && row.Campground !== '' && row.Campground !== 'Dry Camp Options') {
        const campgroundFee = parseFloat(row['Campground Fee ($)']) || 0;
        
        const campground: InsertCampground = {
          tripId: trip.id,
          name: row.Campground,
          location: row['Destination Location'],
          checkInDate: row.Date,
          checkOutDate: row.Date, // Will be updated with checkout date
          pricePerNight: campgroundFee,
          amenities: [
            row['RV Hook-Ups'] || 'Unknown',
            row['Back-In vs. Pull Thru'] || 'Unknown',
            row['Laundry Facilities Rating'] ? `Laundry: ${row['Laundry Facilities Rating']}` : '',
            row['Propane Refill Available'] === 'Yes' ? 'Propane Available' : '',
            row['Fresh Water Refill Available'] === 'Yes' ? 'Fresh Water' : '',
            row['CG Wi-Fi Access'] === 'Yes' ? 'Wi-Fi' : '',
            row['CG Dump Station On-Site'] === 'Yes' ? 'Dump Station' : '',
            row['CG Dog Park or Pet Run Area'] === 'Yes' ? 'Dog Park' : ''
          ].filter(Boolean),
          status: row['Campground Reserved'] === 'Yes' ? 'confirmed' : 'pending'
        };

        await storage.createCampground(campground);
      }

      // Create route if it's a travel day
      if (row['Travel Day'] === 'Yes' && row['Origin Location'] && row['Destination Location']) {
        const distance = parseFloat(row['Distance (mi)']) || 0;
        const fuelCost = parseFloat(row['ESTIMATED FUEL COST'].replace('$', '')) || 0;
        
        const route: InsertRoute = {
          tripId: trip.id,
          fromLocation: row['Origin Location'],
          toLocation: row['Destination Location'],
          miles: distance,
          driveTime: row['Drive Time'] || '00:00:00',
          routeDescription: `${row['Impact on Fuel Consumption']} fuel consumption. Elevation: ${row['Elevation (ft)']}`,
          dayNumber: dayNum
        };

        await storage.createRoute(route);
      }

      // Create activities from the rich activity data
      const activities = [];
      
      if (row['National Parks / Monuments in Area']) {
        activities.push({
          name: `Visit ${row['National Parks / Monuments in Area']}`,
          category: 'sightseeing',
          description: `Explore ${row['National Parks / Monuments in Area']}`
        });
      }

      if (row['Brewery, Winery, Distillery']) {
        activities.push({
          name: `Brewery Visit: ${row['Brewery, Winery, Distillery']}`,
          category: 'dining',
          description: `Experience local brewing at ${row['Brewery, Winery, Distillery']}`
        });
      }

      if (row['Top Outdoor Activities']) {
        activities.push({
          name: 'Outdoor Adventures',
          category: 'outdoor',
          description: row['Top Outdoor Activities']
        });
      }

      if (row['Sporting Event (with Ticket Link)']) {
        activities.push({
          name: row['Sporting Event (with Ticket Link)'],
          category: 'entertainment',
          description: `Sporting event in ${row['Destination Location']}`
        });
      }

      // Create activity records
      for (const activity of activities) {
        const activityRecord: InsertActivity = {
          tripId: trip.id,
          dayId: day.id,
          name: activity.name,
          category: activity.category as any,
          location: row['Destination Location'],
          time: '10:00:00',
          duration: '6 hours',
          cost: 0,
          description: activity.description
        };

        await storage.createActivity(activityRecord);
      }

      // Create expense for campground
      if (row['Campground Fee ($)']) {
        const fee = parseFloat(row['Campground Fee ($)']) || 0;
        if (fee > 0) {
          const expense: InsertExpense = {
            tripId: trip.id,
            category: 'campgrounds',
            amount: fee,
            description: `${row.Campground} - ${row.Date}`,
            date: row.Date,
            location: row['Destination Location']
          };

          await storage.createExpense(expense);
        }
      }

      // Create expense for fuel
      if (row['ESTIMATED FUEL COST']) {
        const fuelCost = parseFloat(row['ESTIMATED FUEL COST'].replace('$', '')) || 0;
        if (fuelCost > 0) {
          const expense: InsertExpense = {
            tripId: trip.id,
            category: 'fuel',
            amount: fuelCost,
            description: `Fuel for ${row['Origin Location']} to ${row['Destination Location']}`,
            date: row.Date,
            location: row['Origin Location']
          };

          await storage.createExpense(expense);
        }
      }

      dayCounter++;
    }

    console.log('CSV import completed successfully!');
    console.log(`Created trip with ${dayCounter} days of data`);
    
    return {
      success: true,
      tripId: trip.id,
      daysProcessed: dayCounter - 1
    };

  } catch (error) {
    console.error('Error importing CSV:', error);
    throw error;
  }
}