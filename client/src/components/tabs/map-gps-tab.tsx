import MapTab from "@/components/tabs/map-tab";

interface MapGPSTabProps {
  tripId: number;
  tripData?: any;
}

export default function MapGPSTab({ tripId, tripData }: MapGPSTabProps) {
  return (
    <div className="space-y-6">
      {/* Direct Map Content */}
      <MapTab tripId={tripId} />
    </div>
  );
}