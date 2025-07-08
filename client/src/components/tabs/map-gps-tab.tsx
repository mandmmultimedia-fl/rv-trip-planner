import MapTab from "@/components/tabs/map-tab";

interface MapGPSTabProps {
  tripId: number;
  tripData?: any;
}

export default function MapGPSTab({ tripId, tripData }: MapGPSTabProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-gray-900">Interactive Map</h2>
        <p className="text-gray-600">
          Interactive maps and route visualization for your RV journey
        </p>
      </div>

      {/* Direct Map Content */}
      <MapTab tripId={tripId} />
    </div>
  );
}