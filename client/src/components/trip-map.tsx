import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import { useQuery } from "@tanstack/react-query";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix for default markers in React-Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

// Custom icons for different marker types
const createCustomIcon = (color: string, icon: string) => {
  return L.divIcon({
    html: `
      <div style="
        background-color: ${color};
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 14px;
        font-weight: bold;
      ">
        ${icon}
      </div>
    `,
    className: "custom-div-icon",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
};

const campgroundIcon = createCustomIcon("#2563eb", "⛺");
const activityIcon = createCustomIcon("#059669", "🎯");
const startIcon = createCustomIcon("#dc2626", "🚀");
const endIcon = createCustomIcon("#7c3aed", "🏁");

interface TripMapProps {
  tripId: number;
}

interface MapLocation {
  lat: number;
  lng: number;
  name: string;
  type: "campground" | "activity" | "waypoint";
  details?: string;
  availability?: string;
}

// Component to fit map bounds to all markers
function MapBounds({ locations }: { locations: MapLocation[] }) {
  const map = useMap();
  
  useEffect(() => {
    if (locations.length > 0) {
      const bounds = L.latLngBounds(locations.map(loc => [loc.lat, loc.lng]));
      map.fitBounds(bounds, { padding: [20, 20] });
    }
  }, [locations, map]);
  
  return null;
}

export default function TripMap({ tripId }: TripMapProps) {
  const mapRef = useRef<L.Map>(null);

  // Fetch trip data for map display
  const { data: trip } = useQuery({
    queryKey: [`/api/trips/${tripId}`],
    enabled: !!tripId,
  });

  const { data: campgrounds = [] } = useQuery<any[]>({
    queryKey: [`/api/trips/${tripId}/campgrounds`],
    enabled: !!tripId,
  });

  const { data: activities = [] } = useQuery<any[]>({
    queryKey: [`/api/trips/${tripId}/activities`],
    enabled: !!tripId,
  });

  const { data: routes = [] } = useQuery<any[]>({
    queryKey: [`/api/trips/${tripId}/routes`],
    enabled: !!tripId,
  });

  const { data: itinerary = [] } = useQuery<any[]>({
    queryKey: [`/api/trips/${tripId}/itinerary`],
    enabled: !!tripId,
  });

  // Convert data to map locations with geocoding
  const getLocationCoordinates = (locationName: string): { lat: number; lng: number } => {
    // Real coordinates for cross-country RV trip locations
    const locationMap: { [key: string]: { lat: number; lng: number } } = {
      // Florida
      "Fort Myers, FL": { lat: 26.6406, lng: -81.8723 },
      "Ocala, FL": { lat: 29.1872, lng: -82.1401 },
      
      // Montana & Wyoming
      "Billings, MT": { lat: 45.7833, lng: -108.5007 },
      "West Yellowstone, MT": { lat: 44.6596, lng: -111.1047 },
      "Colter Bay, WY": { lat: 43.9025, lng: -110.6342 },
      "Colter Bay, WY (Grand Teton)": { lat: 43.9025, lng: -110.6342 },
      
      // Oregon
      "Newport, OR": { lat: 44.6365, lng: -124.0533 },
      
      // Utah
      "Moab, UT": { lat: 38.5733, lng: -109.5498 },
      
      // Legacy Southwest locations (fallback)
      "Phoenix, AZ": { lat: 33.4484, lng: -112.0740 },
      "Sedona, AZ": { lat: 34.8697, lng: -111.7610 },
      "Flagstaff, AZ": { lat: 35.1983, lng: -111.6513 },
      "Grand Canyon, AZ": { lat: 36.1069, lng: -112.1129 },
      "Page, AZ": { lat: 36.9147, lng: -111.4558 },
      "Tucson, AZ": { lat: 32.2226, lng: -110.9747 },
      "Zion National Park, UT": { lat: 37.2982, lng: -113.0263 },
      "Bryce Canyon, UT": { lat: 37.5930, lng: -112.1871 },
      "Salt Lake City, UT": { lat: 40.7608, lng: -111.8910 },
      "Arches National Park, UT": { lat: 38.7331, lng: -109.5925 },
      "Las Vegas, NV": { lat: 36.1699, lng: -115.1398 },
      "Reno, NV": { lat: 39.5296, lng: -119.8138 },
      
      // Default coordinates (center of US for cross-country trips)
      "default": { lat: 39.8283, lng: -98.5795 }
    };

    // Try exact match first
    if (locationMap[locationName]) {
      return locationMap[locationName];
    }

    // Try partial matches
    for (const [key, coords] of Object.entries(locationMap)) {
      if (locationName.toLowerCase().includes(key.toLowerCase()) || 
          key.toLowerCase().includes(locationName.toLowerCase())) {
        return coords;
      }
    }

    return locationMap.default;
  };

  // Sort itinerary by day number for proper start/end identification
  const sortedItinerary = [...itinerary].sort((a: any, b: any) => a.dayNumber - b.dayNumber);
  
  // Create map locations from data
  const mapLocations: MapLocation[] = [
    // Campgrounds
    ...campgrounds.map((camp: any) => ({
      ...getLocationCoordinates(camp.location),
      name: camp.name,
      type: "campground" as const,
      details: `${camp.site_number || "Site TBD"} • $${camp.price_per_night}/night`,
      availability: camp.availability_status || "unknown"
    })),
    
    // Activities
    ...activities.map((activity: any) => ({
      ...getLocationCoordinates(activity.location),
      name: activity.name,
      type: "activity" as const,
      details: `${activity.category} • ${activity.duration || "Activity"}`
    })),
    
    // Waypoints from itinerary (sorted by day)
    ...sortedItinerary.map((day: any) => ({
      ...getLocationCoordinates(day.location),
      name: `Day ${day.dayNumber}: ${day.location}`,
      type: "waypoint" as const,
      details: day.notes || `Itinerary day ${day.dayNumber}`
    }))
  ];



  // Create route polyline from routes data
  const routeCoordinates = routes.map((route: any) => [
    getLocationCoordinates(route.fromLocation),
    getLocationCoordinates(route.toLocation)
  ]).flat().map((coord: any) => [coord.lat, coord.lng] as [number, number]);

  // Get waypoints only (for start/end identification)
  const waypointLocations = mapLocations.filter(loc => loc.type === "waypoint");
  
  // Get marker icon based on type
  const getMarkerIcon = (location: MapLocation, index: number) => {
    switch (location.type) {
      case "campground":
        return campgroundIcon;
      case "activity":
        return activityIcon;
      case "waypoint":
        const waypointIndex = waypointLocations.findIndex(wp => wp.name === location.name);
        if (waypointIndex === 0) return startIcon; // First waypoint
        if (waypointIndex === waypointLocations.length - 1) return endIcon; // Last waypoint
        return L.divIcon({
          html: `<div style="
            background-color: #6b7280;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: 2px solid white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 10px;
            font-weight: bold;
          ">${waypointIndex + 1}</div>`,
          className: "waypoint-icon",
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });
      default:
        return undefined;
    }
  };

  // Default center (Center of US for cross-country trips)
  const defaultCenter: [number, number] = [39.8283, -98.5795];
  const mapCenter = mapLocations.length > 0 
    ? [mapLocations[0].lat, mapLocations[0].lng] as [number, number]
    : defaultCenter;

  return (
    <div className="h-96 w-full rounded-lg overflow-hidden border border-gray-200 shadow-sm">
      <MapContainer
        center={mapCenter}
        zoom={6}
        className="h-full w-full"
        ref={mapRef}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Auto-fit bounds to show all locations */}
        <MapBounds locations={mapLocations} />
        
        {/* Route polyline */}
        {routeCoordinates.length > 1 && (
          <Polyline
            positions={routeCoordinates}
            color="#2563eb"
            weight={4}
            opacity={0.7}
            dashArray="10, 10"
          />
        )}
        
        {/* Waypoint markers (render first) */}
        {mapLocations.filter(loc => loc.type === "waypoint").map((location, index) => (
          <Marker
            key={`waypoint-${index}`}
            position={[location.lat, location.lng]}
            icon={getMarkerIcon(location, index)}
            zIndexOffset={100}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-semibold text-sm mb-1">{location.name}</h3>
                {location.details && (
                  <p className="text-xs text-gray-600 mb-1">{location.details}</p>
                )}
                <div className="mt-2 text-xs text-gray-500">
                  📍 {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
        
        {/* Campground markers */}
        {mapLocations.filter(loc => loc.type === "campground").map((location, index) => (
          <Marker
            key={`campground-${index}`}
            position={[location.lat, location.lng]}
            icon={getMarkerIcon(location, index)}
            zIndexOffset={200}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-semibold text-sm mb-1">{location.name}</h3>
                {location.details && (
                  <p className="text-xs text-gray-600 mb-1">{location.details}</p>
                )}
                {location.availability && (
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                    location.availability === 'available' ? 'bg-green-100 text-green-800' :
                    location.availability === 'limited' ? 'bg-yellow-100 text-yellow-800' :
                    location.availability === 'unavailable' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {location.availability.charAt(0).toUpperCase() + location.availability.slice(1)}
                  </span>
                )}
                <div className="mt-2 text-xs text-gray-500">
                  📍 {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
        
        {/* Activity markers (render last so they appear on top) */}
        {mapLocations.filter(loc => loc.type === "activity").map((location, index) => (
          <Marker
            key={`activity-${index}`}
            position={[location.lat, location.lng]}
            icon={getMarkerIcon(location, index)}
            zIndexOffset={300}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-semibold text-sm mb-1 text-green-700">{location.name}</h3>
                {location.details && (
                  <p className="text-xs text-gray-600 mb-1">{location.details}</p>
                )}
                <div className="mt-2 text-xs text-gray-500">
                  📍 {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}