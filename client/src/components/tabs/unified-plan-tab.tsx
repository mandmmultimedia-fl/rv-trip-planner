import PlanningTab from "./planning-tab";

interface UnifiedPlanTabProps {
  tripId: number;
}

export function UnifiedPlanTab({ tripId }: UnifiedPlanTabProps) {
  return (
    <div className="unified-tab-content">
      <div className="unified-tab-header">
        <h2 className="unified-tab-title">Trip Planning</h2>
        <p className="unified-tab-description">
          Use our comprehensive multi-step wizard to design your trip, optimize routes, manage stops, and schedule campground stays
        </p>
      </div>

      <PlanningTab 
        tripId={tripId}
        onWizardComplete={(tripData) => {
          // Handle trip creation completion
          window.location.href = `/trip/${tripData.trip.id}`;
        }}
        onTabChange={() => {}}
      />
    </div>
  );
}