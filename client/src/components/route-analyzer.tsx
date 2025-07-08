import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { apiRequest } from "@/lib/queryClient";
import { 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Navigation, 
  Mountain, 
  Gauge, 
  Ruler, 
  Weight,
  TrendingDown,
  Route,
  MapPin,
  Clock,
  Fuel,
  Shield,
  Info
} from "lucide-react";

interface RVSpecs {
  length: number;
  width: number;
  height: number;
  weight: number;
  type: 'motorhome' | 'travel-trailer' | 'fifth-wheel';
}

interface RVHazard {
  type: 'clearance' | 'sharp_turn' | 'steep_grade' | 'weight_limit' | 'length_restriction' | 'narrow_road';
  severity: 'low' | 'medium' | 'high' | 'critical';
  location: {
    lat: number;
    lng: number;
    description: string;
  };
  details: string;
  recommendation: string;
  alternativeRoute?: string;
}

interface RouteAnalysis {
  routeId: string;
  rvSpecs: RVSpecs;
  overallSafety: 'excellent' | 'good' | 'fair' | 'poor' | 'dangerous';
  drivabilityScore: number;
  hazards: RVHazard[];
  recommendations: string[];
  estimatedDifficulty: 'easy' | 'moderate' | 'challenging' | 'expert';
  fuelEfficiencyImpact: number;
  alternativeRoutes?: {
    description: string;
    improvementDetails: string;
    additionalMiles: number;
    additionalTime: number;
  }[];
}

interface RouteAnalyzerProps {
  tripId: number;
}

export default function RouteAnalyzer({ tripId }: RouteAnalyzerProps) {
  const [selectedRouteId, setSelectedRouteId] = useState<number | null>(null);
  const [analysis, setAnalysis] = useState<RouteAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Fetch routes for the trip
  const { data: routes = [] } = useQuery({
    queryKey: [`/api/trips/${tripId}/routes`],
  });

  // Fetch vehicle specs for analysis
  const { data: vehicles = [] } = useQuery({
    queryKey: [`/api/trips/${tripId}/vehicles`],
  });

  const primaryVehicle = vehicles[0]; // Use first vehicle for analysis

  const analyzeRoute = async (routeId: number) => {
    if (!primaryVehicle) {
      alert("Please add vehicle specifications in the My Rig tab before analyzing routes.");
      return;
    }

    setIsAnalyzing(true);
    setSelectedRouteId(routeId);

    try {
      // Mock route analysis for demonstration
      const mockAnalysis: RouteAnalysis = {
        routeId: `route_${routeId}`,
        rvSpecs: {
          length: primaryVehicle.length || 30,
          width: primaryVehicle.width || 8,
          height: primaryVehicle.height || 12,
          weight: primaryVehicle.weight || 15000,
          type: primaryVehicle.rvType || 'travel-trailer'
        },
        overallSafety: 'good',
        drivabilityScore: 78,
        hazards: [
          {
            type: 'clearance',
            severity: 'high',
            location: {
              lat: 40.7589,
              lng: -111.8883,
              description: 'I-80 Bridge over Main St'
            },
            details: 'Bridge clearance: 12.5ft, RV height: 12.0ft',
            recommendation: 'Use extreme caution - only 6 inches of clearance',
            alternativeRoute: 'Use US-189 through Provo Canyon (13.5ft clearance)'
          },
          {
            type: 'steep_grade',
            severity: 'medium',
            location: {
              lat: 39.0916,
              lng: -120.0357,
              description: 'I-80 Donner Pass, CA'
            },
            details: '7% uphill grade for 3.5 miles',
            recommendation: 'Reduce speed, monitor engine temperature, use lower gear'
          },
          {
            type: 'sharp_turn',
            severity: 'low',
            location: {
              lat: 44.4280,
              lng: -110.5885,
              description: 'Yellowstone Grand Loop Road'
            },
            details: 'Sharp 35ft radius turn - moderate difficulty for 30ft RV',
            recommendation: 'Reduce speed, use wide turning radius'
          }
        ],
        recommendations: [
          '⚠️ HIGH RISK: Route has significant clearance challenges - consider alternative',
          '⛰️ STEEP GRADES: Check brakes, monitor engine temperature, carry extra coolant',
          '📏 LONG RV: Take extra care with turns and parking - scout ahead when possible'
        ],
        estimatedDifficulty: 'challenging',
        fuelEfficiencyImpact: 22,
        alternativeRoutes: [
          {
            description: 'Interstate Highway Route',
            improvementDetails: 'Avoids low bridges and steep mountain passes',
            additionalMiles: 25,
            additionalTime: 45
          },
          {
            description: 'RV-Designated Route',
            improvementDetails: 'Uses officially designated RV routes with verified clearances',
            additionalMiles: 15,
            additionalTime: 30
          }
        ]
      };

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setAnalysis(mockAnalysis);
    } catch (error) {
      console.error('Route analysis error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getSafetyBadge = (safety: string) => {
    const configs = {
      excellent: { color: 'bg-green-500', icon: CheckCircle },
      good: { color: 'bg-green-400', icon: CheckCircle },
      fair: { color: 'bg-yellow-500', icon: AlertTriangle },
      poor: { color: 'bg-orange-500', icon: AlertTriangle },
      dangerous: { color: 'bg-red-500', icon: XCircle }
    };
    
    const config = configs[safety as keyof typeof configs] || configs.fair;
    const Icon = config.icon;
    
    return (
      <Badge className={`${config.color} text-white`}>
        <Icon className="w-3 h-3 mr-1" />
        {safety.toUpperCase()}
      </Badge>
    );
  };

  const getDifficultyBadge = (difficulty: string) => {
    const configs = {
      easy: { color: 'bg-green-500', text: 'EASY' },
      moderate: { color: 'bg-yellow-500', text: 'MODERATE' },
      challenging: { color: 'bg-orange-500', text: 'CHALLENGING' },
      expert: { color: 'bg-red-500', text: 'EXPERT ONLY' }
    };
    
    const config = configs[difficulty as keyof typeof configs] || configs.moderate;
    
    return (
      <Badge className={`${config.color} text-white`}>
        {config.text}
      </Badge>
    );
  };

  const getHazardIcon = (type: string) => {
    const icons = {
      clearance: Ruler,
      sharp_turn: Navigation,
      steep_grade: Mountain,
      weight_limit: Weight,
      length_restriction: Ruler,
      narrow_road: Route
    };
    
    return icons[type as keyof typeof icons] || AlertTriangle;
  };

  const getHazardSeverityColor = (severity: string) => {
    const colors = {
      low: 'text-yellow-600 bg-yellow-50',
      medium: 'text-orange-600 bg-orange-50',
      high: 'text-red-600 bg-red-50',
      critical: 'text-red-800 bg-red-100'
    };
    
    return colors[severity as keyof typeof colors] || colors.medium;
  };

  if (routes.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            RV Route Safety Analysis
          </CardTitle>
          <CardDescription>
            Analyze your routes for RV drivability including clearance, grades, and turn restrictions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Route className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              No routes found. Add routes in the Routes tab to analyze them for RV safety.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            RV Route Safety Analysis
          </CardTitle>
          <CardDescription>
            Analyze your routes for RV drivability including clearance issues, steep grades, and turn restrictions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <h3 className="font-semibold">Select Route to Analyze:</h3>
            <div className="grid gap-3">
              {routes.map((route: any) => (
                <div
                  key={route.id}
                  className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <h4 className="font-medium">{route.fromLocation} → {route.toLocation}</h4>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Route className="w-3 h-3" />
                          {route.distance} miles
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {Math.round(route.duration / 60)} hours
                        </span>
                      </div>
                    </div>
                    <Button
                      onClick={() => analyzeRoute(route.id)}
                      disabled={isAnalyzing}
                      variant={selectedRouteId === route.id ? "default" : "outline"}
                    >
                      {isAnalyzing && selectedRouteId === route.id ? (
                        <>
                          <Gauge className="w-4 h-4 mr-2 animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Shield className="w-4 h-4 mr-2" />
                          Analyze Safety
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {analysis && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Route Analysis Results</span>
              <div className="flex items-center gap-2">
                {getSafetyBadge(analysis.overallSafety)}
                {getDifficultyBadge(analysis.estimatedDifficulty)}
              </div>
            </CardTitle>
            <CardDescription>
              Analysis for {analysis.rvSpecs.type} ({analysis.rvSpecs.length}ft × {analysis.rvSpecs.width}ft × {analysis.rvSpecs.height}ft)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Drivability Score */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Drivability Score</h3>
                <span className="text-2xl font-bold">{analysis.drivabilityScore}/100</span>
              </div>
              <Progress value={analysis.drivabilityScore} className="w-full" />
              <p className="text-sm text-muted-foreground">
                Based on RV specifications and route hazards
              </p>
            </div>

            <Separator />

            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center space-y-1">
                <Fuel className="w-6 h-6 mx-auto text-orange-500" />
                <div className="text-2xl font-bold text-orange-600">+{analysis.fuelEfficiencyImpact}%</div>
                <div className="text-sm text-muted-foreground">Fuel Impact</div>
              </div>
              <div className="text-center space-y-1">
                <AlertTriangle className="w-6 h-6 mx-auto text-red-500" />
                <div className="text-2xl font-bold text-red-600">{analysis.hazards.length}</div>
                <div className="text-sm text-muted-foreground">Hazards Found</div>
              </div>
              <div className="text-center space-y-1">
                <Route className="w-6 h-6 mx-auto text-blue-500" />
                <div className="text-2xl font-bold text-blue-600">{analysis.alternativeRoutes?.length || 0}</div>
                <div className="text-sm text-muted-foreground">Alternatives</div>
              </div>
            </div>

            <Separator />

            {/* Safety Recommendations */}
            {analysis.recommendations.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold">Safety Recommendations</h3>
                <div className="space-y-2">
                  {analysis.recommendations.map((rec, index) => (
                    <Alert key={index}>
                      <Info className="h-4 w-4" />
                      <AlertDescription>{rec}</AlertDescription>
                    </Alert>
                  ))}
                </div>
              </div>
            )}

            {/* Hazards Detail */}
            {analysis.hazards.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold">Route Hazards ({analysis.hazards.length})</h3>
                <div className="space-y-3">
                  {analysis.hazards.map((hazard, index) => {
                    const HazardIcon = getHazardIcon(hazard.type);
                    return (
                      <div
                        key={index}
                        className={`border rounded-lg p-4 ${getHazardSeverityColor(hazard.severity)}`}
                      >
                        <div className="flex items-start gap-3">
                          <HazardIcon className="w-5 h-5 mt-0.5" />
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center justify-between">
                              <h4 className="font-medium capitalize">
                                {hazard.type.replace('_', ' ')} - {hazard.severity.toUpperCase()}
                              </h4>
                              <Badge variant="outline" className="text-xs">
                                <MapPin className="w-3 h-3 mr-1" />
                                {hazard.location.description}
                              </Badge>
                            </div>
                            <p className="text-sm">{hazard.details}</p>
                            <p className="text-sm font-medium">
                              <strong>Recommendation:</strong> {hazard.recommendation}
                            </p>
                            {hazard.alternativeRoute && (
                              <p className="text-sm text-blue-600">
                                <strong>Alternative:</strong> {hazard.alternativeRoute}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Alternative Routes */}
            {analysis.alternativeRoutes && analysis.alternativeRoutes.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold">Recommended Alternative Routes</h3>
                <div className="space-y-3">
                  {analysis.alternativeRoutes.map((alt, index) => (
                    <div key={index} className="border rounded-lg p-4 bg-green-50">
                      <div className="space-y-2">
                        <h4 className="font-medium text-green-800">{alt.description}</h4>
                        <p className="text-sm text-green-700">{alt.improvementDetails}</p>
                        <div className="flex items-center gap-4 text-sm text-green-600">
                          <span>+{alt.additionalMiles} miles</span>
                          <span>+{alt.additionalTime} minutes</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}