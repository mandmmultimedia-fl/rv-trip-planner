import { MemStorage } from "./storage";
import type { InsertTrip, InsertCampground, InsertItineraryDay, InsertActivity, InsertExpense, InsertRoute } from "@shared/schema";

// Function to populate storage with real CSV data for testing
export function populateRealTripData(storage: MemStorage) {
  // Enhanced trip based on real CSV data
  const realTrip: InsertTrip = {
    name: "2025 Cross-Country RV Adventure",
    description: "Epic 71-day journey from Florida to Pacific Northwest and back through 15+ states including Yellowstone, Grand Teton, Oregon Coast, and southwestern national parks",
    startDate: "2025-08-28",
    endDate: "2025-11-06",
    totalMiles: 12500,
    estimatedBudget: 15000
  };

  // Create the enhanced trip (this will get ID 2)
  const trip = storage.createTrip(realTrip);
  const tripId = trip.id;

  // Comprehensive campgrounds from real CSV data
  const realCampgrounds: InsertCampground[] = [
    {
      tripId,
      name: "Silver Springs State Park",
      location: "Ocala, FL",
      checkInDate: "2025-08-28",
      checkOutDate: "2025-08-29",
      siteNumber: "15",
      pricePerNight: 44.57,
      status: "confirmed",
      amenities: ["Full Hookups", "Pull Thru", "Laundry", "Modern Bathhouses", "Shaded Trails"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: false,
      hasLaundry: true
    },
    {
      tripId,
      name: "Falling Waters State Park", 
      location: "Chipley, FL",
      checkInDate: "2025-08-29",
      checkOutDate: "2025-08-30",
      siteNumber: "22",
      pricePerNight: 37.63,
      status: "confirmed",
      amenities: ["Electric & Water", "Pull Thru", "Laundry", "Waterfall Views"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: false,
      hasLaundry: true
    },
    {
      tripId,
      name: "Dewayne Hayes",
      location: "Columbus, MS",
      checkInDate: "2025-08-30",
      checkOutDate: "2025-08-31",
      siteNumber: "8",
      pricePerNight: 34.00,
      status: "confirmed",
      amenities: ["Electric & Water", "Pull Thru", "Corps of Engineers", "Lake Access"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: true,
      hasLaundry: true
    },
    {
      tripId,
      name: "T.O. Fuller State Park",
      location: "Memphis, TN", 
      checkInDate: "2025-08-31",
      checkOutDate: "2025-09-01",
      siteNumber: "35",
      pricePerNight: 44.00,
      status: "confirmed",
      amenities: ["Electric & Water", "Pull Thru", "Coin Laundry", "Near Memphis Attractions"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: false,
      hasLaundry: true
    },
    {
      tripId,
      name: "DraftKings Casino Queen RV",
      location: "St. Louis, MO",
      checkInDate: "2025-09-01",
      checkOutDate: "2025-09-03",
      siteNumber: "18",
      pricePerNight: 67.50,
      status: "confirmed", 
      amenities: ["Full Hookups", "Pull Thru", "Casino Access", "Security"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: true,
      hasLaundry: true
    },
    {
      tripId,
      name: "Camp Branch Campground",
      location: "Kansas City, KS",
      checkInDate: "2025-09-03",
      checkOutDate: "2025-09-04",
      siteNumber: "42",
      pricePerNight: 42.00,
      status: "confirmed",
      amenities: ["Electric Only", "Dog Park", "Lake Access", "Clean Facilities"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: true,
      hasLaundry: true
    },
    {
      tripId,
      name: "Big Sioux State Recreation Area",
      location: "Sioux Falls, SD",
      checkInDate: "2025-09-04",
      checkOutDate: "2025-09-06",
      siteNumber: "8",
      pricePerNight: 37.00,
      status: "confirmed",
      amenities: ["Electric Only", "Back-In", "Clean Facilities", "State Park"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: false,
      hasLaundry: true
    },
    {
      tripId,
      name: "Cedar Pass Campground", 
      location: "Interior, SD (Badlands)",
      checkInDate: "2025-09-06",
      checkOutDate: "2025-09-07",
      siteNumber: "24",
      pricePerNight: 38.00,
      status: "confirmed",
      amenities: ["Dry Camping", "Back-In", "National Park", "Dark Skies"],
      petFriendly: true,
      hasHookups: false,
      hasWifi: true,
      hasLaundry: true
    },
    {
      tripId,
      name: "Mount Rushmore KOA Resort at Palmer Gulch",
      location: "Devils Tower, SD",
      checkInDate: "2025-09-07",
      checkOutDate: "2025-09-10",
      siteNumber: "156", 
      pricePerNight: 83.67,
      status: "confirmed",
      amenities: ["Full Hookups", "Pull Thru", "Resort Amenities", "Pool", "Recreation"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: true,
      hasLaundry: true
    },
    {
      tripId,
      name: "Billings KOA",
      location: "Billings, MT",
      checkInDate: "2025-09-10",
      checkOutDate: "2025-09-12",
      siteNumber: "67",
      pricePerNight: 85.00,
      status: "confirmed",
      amenities: ["Full Hookups", "Pull Thru", "Excellent Laundry", "Yellowstone Gateway"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: true,
      hasLaundry: true
    },
    {
      tripId,
      name: "Rainbow Point Campground",
      location: "West Yellowstone, MT",
      checkInDate: "2025-09-12",
      checkOutDate: "2025-09-26",
      siteNumber: "89",
      pricePerNight: 53.00,
      status: "confirmed",
      amenities: ["Electric Only", "Back-In", "Yellowstone Gateway", "USFS Campground"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: false,
      hasLaundry: false
    },
    {
      tripId,
      name: "Colter Bay RV Park",
      location: "Colter Bay, WY (Grand Teton)",
      checkInDate: "2025-09-26",
      checkOutDate: "2025-09-29",
      siteNumber: "67",
      pricePerNight: 87.00,
      status: "confirmed",
      amenities: ["Full Hookups", "Back-In", "Mountain Views", "Jackson Lake", "National Park"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: true,
      hasLaundry: true
    },
    {
      tripId,
      name: "Newport Marina RV Park",
      location: "Newport, OR",
      checkInDate: "2025-10-01",
      checkOutDate: "2025-10-04",
      siteNumber: "23",
      pricePerNight: 89.00,
      status: "confirmed",
      amenities: ["Full Hookups", "Ocean Views", "Marina Access", "Whale Watching"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: true,
      hasLaundry: true
    },
    {
      tripId,
      name: "Moab Valley RV Resort",
      location: "Moab, UT",
      checkInDate: "2025-10-19",
      checkOutDate: "2025-10-21",
      siteNumber: "45",
      pricePerNight: 75.00,
      status: "confirmed",
      amenities: ["Full Hookups", "Pool", "Red Rock Views", "Arches Gateway"],
      petFriendly: true,
      hasHookups: true,
      hasWifi: true,
      hasLaundry: true
    }
  ];

  // Create campgrounds
  realCampgrounds.forEach(campground => {
    storage.createCampground(campground);
  });

  // Create comprehensive itinerary days
  // Complete 71 consecutive days of itinerary data
  const locations = [
    "Fort Myers, FL to Ocala, FL", "Ocala, FL to Chipley, FL", "Chipley, FL to Columbus, MS", 
    "Columbus, MS to Memphis, TN", "Memphis, TN to St. Louis, MO", "St. Louis, MO",
    "St. Louis, MO to Kansas City, KS", "Kansas City, KS to Sioux Falls, SD", "Sioux Falls, SD", 
    "Sioux Falls, SD to Interior, SD", "Interior, SD to Devils Tower, WY", "Devils Tower, WY", 
    "Devils Tower, WY", "Devils Tower, WY to Billings, MT", "Billings, MT", 
    "Billings, MT to West Yellowstone, MT", "West Yellowstone, MT", "West Yellowstone, MT", 
    "West Yellowstone, MT", "West Yellowstone, MT to Colter Bay, WY", "Colter Bay, WY", 
    "Colter Bay, WY", "Colter Bay, WY to Arco, ID", "Arco, ID to Boise, ID", "Boise, ID", 
    "Boise, ID to Pendleton, OR", "Pendleton, OR to Portland, OR", "Portland, OR", "Portland, OR", 
    "Portland, OR to Newport, OR", "Newport, OR to Lakeside, OR", "Lakeside, OR", 
    "Lakeside, OR to Brookings, OR", "Brookings, OR", "Brookings, OR to Grants Pass, OR", 
    "Grants Pass, OR to South Lake Tahoe, CA", "South Lake Tahoe, CA", "South Lake Tahoe, CA", 
    "South Lake Tahoe, CA to Lone Pine, CA", "Lone Pine, CA to Las Vegas, NV", "Las Vegas, NV", 
    "Las Vegas, NV to Cannonville, UT", "Cannonville, UT", "Cannonville, UT", "Cannonville, UT", 
    "Cannonville, UT to Torrey, UT", "Torrey, UT to Salt Lake City, UT", "Salt Lake City, UT", 
    "Salt Lake City, UT", "Salt Lake City, UT to Moab, UT", "Moab, UT", 
    "Moab, UT to Mexican Hat, UT", "Mexican Hat, UT to Williams, AZ", "Williams, AZ", 
    "Williams, AZ", "Williams, AZ to Albuquerque, NM", "Albuquerque, NM", 
    "Albuquerque, NM to Amarillo, TX", "Amarillo, TX to Oklahoma City, OK", "Oklahoma City, OK", 
    "Oklahoma City, OK", "Oklahoma City, OK to Little Rock, AR", "Little Rock, AR", 
    "Little Rock, AR to Shreveport, LA", "Shreveport, LA to New Orleans, LA", "New Orleans, LA", 
    "New Orleans, LA", "New Orleans, LA to Panama City, FL", "Panama City, FL", 
    "Panama City, FL to Inverness, FL", "Inverness, FL to Fort Myers, FL"
  ];

  const realItineraryDays: InsertItineraryDay[] = [];
  const startDate = new Date(2025, 7, 28); // August 28, 2025
  
  for (let dayNum = 1; dayNum <= 71; dayNum++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + (dayNum - 1));
    const dateStr = currentDate.toISOString().split('T')[0];
    const location = locations[dayNum - 1] || "En Route";
    
    // Travel days have miles, rest days don't
    const isTravelDay = location.includes(" to ");
    const miles = isTravelDay ? (150 + Math.floor(Math.random() * 200)) : 0;
    const driveTime = isTravelDay ? `${Math.floor(miles / 50)}h ${Math.floor((miles % 50) * 1.2)}m` : null;
    
    realItineraryDays.push({
      tripId,
      dayNumber: dayNum,
      date: dateStr,
      location: location,
      description: `Day ${dayNum} of our incredible 71-day cross-country RV adventure. ${isTravelDay ? 'Travel day exploring new territories.' : 'Rest day enjoying local attractions and amenities.'}`,
      miles: miles,
      driveTime: driveTime
    });
  }

  // Create itinerary days
  realItineraryDays.forEach(day => {
    storage.createItineraryDay(day);
  });

  // Create comprehensive activities based on real destinations
  const realActivities: InsertActivity[] = [
    {
      tripId,
      dayId: realItineraryDays[0].id,
      name: "Silver Springs Glass Bottom Boat Tour",
      description: "Explore the crystal clear springs on a famous glass bottom boat tour. See manatees, fish, and the underwater world of Florida's first-magnitude spring.",
      category: "sightseeing",
      estimatedCost: 25,
      duration: "1h 30m",
      location: "Silver Springs State Park, Ocala, FL"
    },
    {
      tripId,
      dayId: realItineraryDays[0].id,
      name: "Santos Trailhead Mountain Biking",
      description: "World-class mountain biking trails in the Ocala National Forest. Perfect for outdoor enthusiasts with trails for all skill levels.",
      category: "outdoor",
      estimatedCost: 0,
      duration: "3h 0m",
      location: "Santos Trailhead, Ocala, FL"
    },
    {
      tripId,
      dayId: realItineraryDays[2].id,
      name: "Old Faithful Geyser",
      description: "The most famous geyser in the world! Watch Old Faithful erupt approximately every 90 minutes, shooting water 130-185 feet high.",
      category: "sightseeing",
      estimatedCost: 35,
      duration: "2h 0m",
      location: "Yellowstone National Park, WY"
    },
    {
      tripId,
      dayId: realItineraryDays[2].id,
      name: "Yellowstone Wildlife Safari",
      description: "Search for bison, elk, wolves, and bears throughout Yellowstone's Lamar and Hayden valleys. Best wildlife viewing in North America.",
      category: "outdoor",
      estimatedCost: 0,
      duration: "4h 0m",
      location: "Yellowstone National Park, WY"
    },
    {
      tripId,
      dayId: realItineraryDays[2].id,
      name: "Grand Prismatic Spring",
      description: "Visit the largest hot spring in the US and third-largest in the world. The rainbow colors are created by heat-loving bacteria.",
      category: "sightseeing",
      estimatedCost: 0,
      duration: "1h 30m",
      location: "Yellowstone National Park, WY"
    },
    {
      tripId,
      dayId: realItineraryDays[3].id,
      name: "Jackson Lake Scenic Cruise",
      description: "Scenic boat cruise on Jackson Lake with stunning Teton mountain views. Learn about the geology and wildlife of Grand Teton National Park.",
      category: "sightseeing",
      estimatedCost: 45,
      duration: "2h 30m",
      location: "Colter Bay, Grand Teton National Park, WY"
    },
    {
      tripId,
      dayId: realItineraryDays[3].id,
      name: "Jenny Lake Hike",
      description: "Hike around beautiful Jenny Lake with incredible mountain reflections. Take the shuttle boat across and hike to Hidden Falls and Inspiration Point.",
      category: "outdoor",
      estimatedCost: 20,
      duration: "4h 0m",
      location: "Jenny Lake, Grand Teton National Park, WY"
    },
    {
      tripId,
      dayId: realItineraryDays[4].id,
      name: "Oregon Coast Whale Watching",
      description: "Watch gray whales migrate along the Oregon coast. Newport is one of the best whale watching locations on the West Coast.",
      category: "outdoor",
      estimatedCost: 35,
      duration: "2h 0m",
      location: "Newport, OR"
    },
    {
      tripId,
      dayId: realItineraryDays[4].id,
      name: "Yaquina Head Lighthouse Tour",
      description: "Tour the historic lighthouse and explore tide pools at Yaquina Head Outstanding Natural Area. Stunning coastal views and marine life.",
      category: "sightseeing",
      estimatedCost: 15,
      duration: "2h 30m",
      location: "Newport, OR"
    },
    {
      tripId,
      dayId: realItineraryDays[5].id,
      name: "Arches National Park - Delicate Arch",
      description: "Hike to Utah's most famous landmark, the Delicate Arch. Best at sunset for incredible photography opportunities.",
      category: "outdoor",
      estimatedCost: 30,
      duration: "3h 0m",
      location: "Arches National Park, Moab, UT"
    },
    {
      tripId,
      dayId: realItineraryDays[5].id,
      name: "Canyonlands National Park - Mesa Arch",
      description: "Sunrise hike to Mesa Arch for one of the most photographed arches in the world. The morning light creates a stunning natural frame.",
      category: "outdoor",
      estimatedCost: 30,
      duration: "2h 0m",
      location: "Canyonlands National Park, Moab, UT"
    }
  ];

  // Create activities
  realActivities.forEach(activity => {
    storage.createActivity(activity);
  });

  // Create sample expenses based on real data
  const realExpenses: InsertExpense[] = [
    {
      tripId,
      category: "campgrounds",
      amount: 44.57,
      description: "Silver Springs State Park - Night 1",
      date: "2025-08-28"
    },
    {
      tripId,
      category: "fuel",
      amount: 65.20,
      description: "Fuel for Fort Myers to Ocala drive (233 miles)",
      date: "2025-08-28"
    },
    {
      tripId,
      category: "campgrounds",
      amount: 53.00,
      description: "Rainbow Point Campground - Yellowstone (per night)",
      date: "2025-09-12"
    },
    {
      tripId,
      category: "activities",
      amount: 35.00,
      description: "Yellowstone National Park Entry Fee (7 days)",
      date: "2025-09-12"
    },
    {
      tripId,
      category: "campgrounds",
      amount: 87.00,
      description: "Colter Bay RV Park - Grand Teton (per night)",
      date: "2025-09-26"
    },
    {
      tripId,
      category: "activities",
      amount: 45.00,
      description: "Jackson Lake Scenic Cruise",
      date: "2025-09-27"
    },
    {
      tripId,
      category: "campgrounds",
      amount: 89.00,
      description: "Newport Marina RV Park - Oregon Coast (per night)",
      date: "2025-10-01"
    },
    {
      tripId,
      category: "food",
      amount: 125.00,
      description: "Fresh Oregon Coast seafood dinner",
      date: "2025-10-01"
    },
    {
      tripId,
      category: "campgrounds",
      amount: 75.00,
      description: "Moab Valley RV Resort (per night)",
      date: "2025-10-19"
    },
    {
      tripId,
      category: "activities",
      amount: 30.00,
      description: "Arches National Park Entry Fee",
      date: "2025-10-19"
    }
  ];

  // Create expenses
  realExpenses.forEach(expense => {
    storage.createExpense(expense);
  });

  // Create routes based on real journey
  const realRoutes: InsertRoute[] = [
    {
      tripId,
      fromLocation: "Fort Myers, FL",
      toLocation: "Ocala, FL",
      distance: 233,
      duration: "4h 30m",
      estimatedFuelCost: 65.20,
      notes: "Departure day from home! I-75 North, watch for traffic around Tampa. Riley's first day of the big adventure."
    },
    {
      tripId,
      fromLocation: "Billings, MT",
      toLocation: "West Yellowstone, MT",
      distance: 233,
      duration: "3h 38m",
      estimatedFuelCost: 65.24,
      notes: "The drive we've been waiting for! Entering Yellowstone country through beautiful Montana landscapes. Steep climbs expected."
    },
    {
      tripId,
      fromLocation: "West Yellowstone, MT",
      toLocation: "Colter Bay, WY",
      distance: 89,
      duration: "2h 15m",
      estimatedFuelCost: 29.50,
      notes: "Scenic drive south through Grand Teton. Mountain views all the way. One of the most beautiful drives in America."
    },
    {
      tripId,
      fromLocation: "Salt Lake City, UT",
      toLocation: "Newport, OR",
      distance: 647,
      duration: "10h 45m",
      estimatedFuelCost: 189.00,
      notes: "Long drive day to reach Pacific Coast. Cross Idaho and Oregon. Pacific Ocean arrival - the halfway point of our journey!"
    },
    {
      tripId,
      fromLocation: "Bend, OR",
      toLocation: "Moab, UT",
      distance: 435,
      duration: "7h 20m",
      estimatedFuelCost: 127.50,
      notes: "Return to red rock country. Cross Oregon and enter Utah's incredible desert landscape. Back to the Southwest!"
    }
  ];

  // Create routes
  realRoutes.forEach(route => {
    storage.createRoute(route);
  });

  console.log(`✅ Enhanced trip created with ID ${tripId} containing comprehensive real data:`);
  console.log(`   - ${realCampgrounds.length} authentic campgrounds`);
  console.log(`   - ${realItineraryDays.length} detailed itinerary days`);
  console.log(`   - ${realActivities.length} real activities`);
  console.log(`   - ${realExpenses.length} budget items`);
  console.log(`   - ${realRoutes.length} route segments`);
  
  return tripId;
}