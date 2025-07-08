import { type InsertPackingItem } from "@shared/schema";

export interface PackingGeneratorParams {
  duration: number;
  startDate?: string;
  destinations: string[];
  climateZones: string[];
  tempRangeLow: number;
  tempRangeHigh: number;
  activities: string[];
  rvType: string;
}

export interface PackingTemplate {
  category: string;
  items: PackingTemplateItem[];
}

export interface PackingTemplateItem {
  item: string;
  quantity: number;
  essential: boolean;
  weatherDependent: boolean;
  activitySpecific?: string;
  priority: number;
  notes?: string;
}

export class PackingGeneratorService {
  private baseTemplates: PackingTemplate[] = [
    {
      category: "clothing",
      items: [
        { item: "Underwear", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Socks", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "T-shirts", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Pants/Jeans", quantity: 2, essential: true, weatherDependent: false, priority: 1 },
        { item: "Shorts", quantity: 2, essential: false, weatherDependent: true, priority: 2 },
        { item: "Jacket/Hoodie", quantity: 1, essential: true, weatherDependent: true, priority: 1 },
        { item: "Rain jacket", quantity: 1, essential: false, weatherDependent: true, priority: 2 },
        { item: "Warm hat", quantity: 1, essential: false, weatherDependent: true, priority: 2 },
        { item: "Sunglasses", quantity: 1, essential: false, weatherDependent: true, priority: 2 },
        { item: "Hiking boots", quantity: 1, essential: false, weatherDependent: false, priority: 2, activitySpecific: "hiking" },
        { item: "Swimwear", quantity: 1, essential: false, weatherDependent: true, priority: 2, activitySpecific: "swimming" },
      ]
    },
    {
      category: "personal",
      items: [
        { item: "Toothbrush", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Toothpaste", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Shampoo", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Soap", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Deodorant", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Medications", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Sunscreen", quantity: 1, essential: false, weatherDependent: true, priority: 2 },
        { item: "Insect repellent", quantity: 1, essential: false, weatherDependent: false, priority: 2 },
        { item: "First aid kit", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
      ]
    },
    {
      category: "electronics",
      items: [
        { item: "Phone charger", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Camera", quantity: 1, essential: false, weatherDependent: false, priority: 2 },
        { item: "Power bank", quantity: 1, essential: false, weatherDependent: false, priority: 2 },
        { item: "Laptop/Tablet", quantity: 1, essential: false, weatherDependent: false, priority: 3 },
        { item: "Headphones", quantity: 1, essential: false, weatherDependent: false, priority: 3 },
        { item: "GPS device", quantity: 1, essential: false, weatherDependent: false, priority: 2 },
      ]
    },
    {
      category: "kitchen",
      items: [
        { item: "Plates", quantity: 4, essential: true, weatherDependent: false, priority: 1 },
        { item: "Bowls", quantity: 4, essential: true, weatherDependent: false, priority: 1 },
        { item: "Cups", quantity: 4, essential: true, weatherDependent: false, priority: 1 },
        { item: "Utensils", quantity: 4, essential: true, weatherDependent: false, priority: 1 },
        { item: "Cooking pot", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Frying pan", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Coffee maker", quantity: 1, essential: false, weatherDependent: false, priority: 2 },
        { item: "Can opener", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Cutting board", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
      ]
    },
    {
      category: "outdoor",
      items: [
        { item: "Folding chairs", quantity: 2, essential: false, weatherDependent: false, priority: 2 },
        { item: "Outdoor table", quantity: 1, essential: false, weatherDependent: false, priority: 2 },
        { item: "Awning", quantity: 1, essential: false, weatherDependent: false, priority: 2 },
        { item: "Outdoor rug", quantity: 1, essential: false, weatherDependent: false, priority: 3 },
        { item: "Bike rack", quantity: 1, essential: false, weatherDependent: false, priority: 3, activitySpecific: "cycling" },
        { item: "Hiking backpack", quantity: 1, essential: false, weatherDependent: false, priority: 2, activitySpecific: "hiking" },
        { item: "Fishing gear", quantity: 1, essential: false, weatherDependent: false, priority: 3, activitySpecific: "fishing" },
      ]
    },
    {
      category: "safety",
      items: [
        { item: "Fire extinguisher", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Smoke detector", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Carbon monoxide detector", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Emergency flares", quantity: 2, essential: true, weatherDependent: false, priority: 1 },
        { item: "Reflective triangles", quantity: 3, essential: true, weatherDependent: false, priority: 1 },
        { item: "Emergency water", quantity: 5, essential: true, weatherDependent: false, priority: 1, notes: "1 gallon per person per day" },
        { item: "Emergency food", quantity: 3, essential: true, weatherDependent: false, priority: 1, notes: "3-day supply" },
      ]
    },
    {
      category: "tools",
      items: [
        { item: "Basic tool kit", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Duct tape", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Multimeter", quantity: 1, essential: false, weatherDependent: false, priority: 2 },
        { item: "Tire pressure gauge", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Jumper cables", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Water hose", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Electrical adapters", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
        { item: "Sewer hose", quantity: 1, essential: true, weatherDependent: false, priority: 1 },
      ]
    }
  ];

  generatePackingList(params: PackingGeneratorParams): InsertPackingItem[] {
    console.log("PackingGeneratorService: Starting generation with params", params);
    const items: InsertPackingItem[] = [];
    
    // Calculate quantity multipliers based on duration
    const durationMultiplier = Math.max(1, Math.ceil(params.duration / 7)); // Weekly multiplier
    const peopleMultiplier = this.estimatePeopleCount(params.rvType);
    console.log("Multipliers:", { durationMultiplier, peopleMultiplier });

    for (const template of this.baseTemplates) {
      for (const templateItem of template.items) {
        // Skip items that don't match the conditions
        if (!this.shouldIncludeItem(templateItem, params)) {
          continue;
        }

        // Calculate quantity based on duration and people
        let quantity = templateItem.quantity;
        if (template.category === "clothing" || template.category === "personal") {
          quantity *= durationMultiplier;
        }
        if (template.category === "kitchen") {
          quantity = Math.max(templateItem.quantity, peopleMultiplier);
        }

        const packingItem: InsertPackingItem = {
          category: template.category,
          item: templateItem.item,
          quantity,
          packed: false,
          essential: templateItem.essential,
          weatherDependent: templateItem.weatherDependent,
          activitySpecific: templateItem.activitySpecific || null,
          priority: templateItem.priority,
          notes: templateItem.notes || null,
        };

        items.push(packingItem);
      }
    }

    // Add climate-specific items for each zone
    for (const climateZone of params.climateZones) {
      items.push(...this.getClimateSpecificItems(climateZone, params.tempRangeLow, params.tempRangeHigh));
    }
    
    // Add activity-specific items
    items.push(...this.getActivitySpecificItems(params.activities));

    console.log(`PackingGeneratorService: Generated ${items.length} total items`);
    return items;
  }

  private shouldIncludeItem(item: PackingTemplateItem, params: PackingGeneratorParams): boolean {
    // Always include essential items
    if (item.essential) return true;

    // Check activity-specific items
    if (item.activitySpecific) {
      return params.activities.some(activity => 
        activity.toLowerCase().includes(item.activitySpecific!.toLowerCase())
      );
    }

    // Check weather-dependent items based on temperature range and climate zones
    if (item.weatherDependent) {
      return this.isWeatherAppropriate(item, params.climateZones, params.tempRangeLow, params.tempRangeHigh);
    }

    // Include non-essential items for longer trips
    if (params.duration > 7) return true;

    return false;
  }

  private isWeatherAppropriate(item: PackingTemplateItem, climateZones: string[], tempLow: number, tempHigh: number): boolean {
    const itemName = item.item.toLowerCase();
    
    // Hot weather items (above 80°F)
    if (tempHigh > 80) {
      if (itemName.includes("shorts") || itemName.includes("swim") || itemName.includes("sunscreen") || 
          itemName.includes("tank") || itemName.includes("sandals")) {
        return true;
      }
    }

    // Cold weather items (below 50°F)
    if (tempLow < 50) {
      if (itemName.includes("jacket") || itemName.includes("warm") || itemName.includes("hat") ||
          itemName.includes("gloves") || itemName.includes("thermal") || itemName.includes("boots")) {
        return true;
      }
    }

    // Mountain/alpine climate items
    if (climateZones.includes("mountain") || climateZones.includes("northern")) {
      if (itemName.includes("jacket") || itemName.includes("warm") || itemName.includes("layers")) {
        return true;
      }
    }

    // Desert climate items
    if (climateZones.includes("desert")) {
      if (itemName.includes("sun") || itemName.includes("hat") || itemName.includes("water")) {
        return true;
      }
    }

    // Coastal/tropical items
    if (climateZones.includes("coastal") || climateZones.includes("tropical")) {
      if (itemName.includes("rain") || itemName.includes("humid") || itemName.includes("swim")) {
        return true;
      }
    }

    return true; // Default to include
  }

  private getClimateSpecificItems(climateZone: string, tempLow: number, tempHigh: number): InsertPackingItem[] {
    const items: InsertPackingItem[] = [];

    switch (climateZone) {
      case "desert":
        items.push(
          { category: "clothing", item: "Wide-brim sun hat", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 2 },
          { category: "personal", item: "High SPF sunscreen", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 1 },
          { category: "outdoor", item: "Extra water bottles", quantity: 4, packed: false, essential: true, weatherDependent: true, priority: 1 },
          { category: "clothing", item: "Light long sleeves", quantity: 2, packed: false, essential: false, weatherDependent: true, priority: 2 }
        );
        break;
      case "tropical":
        items.push(
          { category: "clothing", item: "Quick-dry clothes", quantity: 3, packed: false, essential: false, weatherDependent: true, priority: 2 },
          { category: "personal", item: "Anti-humidity products", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 2 },
          { category: "outdoor", item: "Mosquito repellent", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 2 },
          { category: "outdoor", item: "Rain poncho", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 2 }
        );
        break;
      case "mountain":
        items.push(
          { category: "clothing", item: "Layering system", quantity: 3, packed: false, essential: false, weatherDependent: true, priority: 1 },
          { category: "clothing", item: "Warm insulated jacket", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 1 },
          { category: "outdoor", item: "Altitude sickness meds", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 2 },
          { category: "safety", item: "Emergency whistle", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 2 }
        );
        break;
      case "coastal":
        items.push(
          { category: "clothing", item: "Wind-resistant jacket", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 2 },
          { category: "outdoor", item: "Beach umbrella", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 3 },
          { category: "personal", item: "Salt-water soap", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 3 }
        );
        break;
      case "continental":
        items.push(
          { category: "clothing", item: "Multi-season wardrobe", quantity: 5, packed: false, essential: false, weatherDependent: true, priority: 1 },
          { category: "clothing", item: "Heavy winter gear", quantity: 2, packed: false, essential: false, weatherDependent: true, priority: 2 },
          { category: "clothing", item: "Summer cooling gear", quantity: 2, packed: false, essential: false, weatherDependent: true, priority: 2 }
        );
        break;
      case "northern":
        items.push(
          { category: "clothing", item: "Arctic-rated clothing", quantity: 3, packed: false, essential: false, weatherDependent: true, priority: 1 },
          { category: "tools", item: "Vehicle winterization kit", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 1 },
          { category: "safety", item: "Emergency cold weather gear", quantity: 1, packed: false, essential: true, weatherDependent: true, priority: 1 }
        );
        break;
    }

    // Add temperature-specific items
    if (tempHigh > 90) {
      items.push(
        { category: "outdoor", item: "Portable cooling towels", quantity: 3, packed: false, essential: false, weatherDependent: true, priority: 2 },
        { category: "electronics", item: "Extra fans", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 2 }
      );
    }

    if (tempLow < 40) {
      items.push(
        { category: "clothing", item: "Thermal base layers", quantity: 2, packed: false, essential: false, weatherDependent: true, priority: 1 },
        { category: "tools", item: "RV winterization supplies", quantity: 1, packed: false, essential: false, weatherDependent: true, priority: 1 }
      );
    }

    return items;
  }

  private getActivitySpecificItems(activities: string[]): InsertPackingItem[] {
    const items: InsertPackingItem[] = [];

    for (const activity of activities) {
      const activityLower = activity.toLowerCase();
      
      if (activityLower.includes("hiking")) {
        items.push(
          { category: "outdoor", item: "Hiking poles", quantity: 2, packed: false, essential: false, weatherDependent: false, activitySpecific: "hiking", priority: 2 },
          { category: "outdoor", item: "Trail snacks", quantity: 5, packed: false, essential: false, weatherDependent: false, activitySpecific: "hiking", priority: 2 }
        );
      }
      
      if (activityLower.includes("fishing")) {
        items.push(
          { category: "outdoor", item: "Fishing license", quantity: 1, packed: false, essential: true, weatherDependent: false, activitySpecific: "fishing", priority: 1 },
          { category: "outdoor", item: "Tackle box", quantity: 1, packed: false, essential: false, weatherDependent: false, activitySpecific: "fishing", priority: 2 }
        );
      }
      
      if (activityLower.includes("swimming") || activityLower.includes("beach")) {
        items.push(
          { category: "outdoor", item: "Beach towels", quantity: 2, packed: false, essential: false, weatherDependent: false, activitySpecific: "swimming", priority: 2 },
          { category: "outdoor", item: "Snorkeling gear", quantity: 1, packed: false, essential: false, weatherDependent: false, activitySpecific: "swimming", priority: 3 }
        );
      }
      
      if (activityLower.includes("cycling") || activityLower.includes("bike")) {
        items.push(
          { category: "outdoor", item: "Bike helmets", quantity: 2, packed: false, essential: true, weatherDependent: false, activitySpecific: "cycling", priority: 1 },
          { category: "outdoor", item: "Bike repair kit", quantity: 1, packed: false, essential: false, weatherDependent: false, activitySpecific: "cycling", priority: 2 }
        );
      }
    }

    return items;
  }

  private estimatePeopleCount(rvType: string): number {
    switch (rvType) {
      case "motorhome":
        return 4; // Assume family of 4
      case "travel-trailer":
        return 2; // Assume couple
      case "fifth-wheel":
        return 2; // Assume couple
      default:
        return 2;
    }
  }
}

export const packingGeneratorService = new PackingGeneratorService();