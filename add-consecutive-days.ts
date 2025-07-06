import { storage } from './server/storage';
import type { InsertItineraryDay } from './shared/schema';

// Generate 71 consecutive days of data based on your Excel file
async function addConsecutiveDays() {
  const tripId = 2; // Use existing trip
  
  // Start date: August 28, 2025 (Day 1)
  const startDate = new Date(2025, 7, 28); // Month is 0-indexed
  
  // Location sequence from your Excel data (simplified major stops)
  const locations = [
    "Ocala, FL", "Chipley, FL", "Columbus, MS", "Memphis, TN", "St. Louis, MO", "St. Louis, MO",
    "Kansas City, KS", "Sioux Falls, SD", "Sioux Falls, SD", "Interior, SD", "Devils Tower, WY", 
    "Devils Tower, WY", "Devils Tower, WY", "Billings, MT", "Billings, MT", "West Yellowstone, MT",
    "West Yellowstone, MT", "West Yellowstone, MT", "West Yellowstone, MT", "Colter Bay, WY",
    "Colter Bay, WY", "Colter Bay, WY", "Arco, ID", "Boise, ID", "Boise, ID", "Pendleton, OR",
    "Portland, OR", "Portland, OR", "Portland, OR", "Newport, OR", "Lakeside, OR", "Lakeside, OR",
    "Brookings, OR", "Brookings, OR", "Grants Pass, OR", "South Lake Tahoe, CA", "South Lake Tahoe, CA",
    "South Lake Tahoe, CA", "Lone Pine, CA", "Las Vegas, NV", "Las Vegas, NV", "Cannonville, UT",
    "Cannonville, UT", "Cannonville, UT", "Cannonville, UT", "Torrey, UT", "Salt Lake City, UT",
    "Salt Lake City, UT", "Salt Lake City, UT", "Moab, UT", "Moab, UT", "Mexican Hat, UT",
    "Williams, AZ", "Williams, AZ", "Williams, AZ", "Albuquerque, NM", "Albuquerque, NM",
    "Amarillo, TX", "Oklahoma City, OK", "Oklahoma City, OK", "Oklahoma City, OK", "Little Rock, AR",
    "Little Rock, AR", "Shreveport, LA", "New Orleans, LA", "New Orleans, LA", "New Orleans, LA",
    "Panama City, FL", "Panama City, FL", "Inverness, FL", "Fort Myers, FL"
  ];
  
  console.log('Adding 71 consecutive days to Trip 2...');
  
  for (let dayNum = 1; dayNum <= 71; dayNum++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + (dayNum - 1));
    
    const location = locations[dayNum - 1] || "En Route";
    const dateStr = currentDate.toISOString().split('T')[0];
    
    console.log(`Adding Day ${dayNum}: ${dateStr} - ${location}`);
    
    const itineraryDay: InsertItineraryDay = {
      tripId: tripId,
      date: dateStr,
      dayNumber: dayNum,
      location: location,
      description: `Day ${dayNum} of cross-country RV adventure`,
      miles: dayNum % 3 === 1 ? 250 : 0, // Travel days every 3rd day
      driveTime: dayNum % 3 === 1 ? "4:30" : null
    };
    
    await storage.createItineraryDay(itineraryDay);
  }
  
  console.log('Successfully added all 71 consecutive days!');
  return { success: true, daysAdded: 71 };
}

// Run the function
addConsecutiveDays().then(result => {
  console.log('Complete:', result);
  process.exit(0);
}).catch(error => {
  console.error('Failed:', error);
  process.exit(1);
});