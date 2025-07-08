interface RVSpecs {
  length: number; // feet
  width: number; // feet  
  height: number; // feet
  weight: number; // pounds
  type: 'motorhome' | 'travel-trailer' | 'fifth-wheel';
}

interface RouteSegment {
  from: string;
  to: string;
  distance: number; // miles
  duration: number; // minutes
  coordinates: [number, number][];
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
  drivabilityScore: number; // 0-100
  hazards: RVHazard[];
  recommendations: string[];
  estimatedDifficulty: 'easy' | 'moderate' | 'challenging' | 'expert';
  fuelEfficiencyImpact: number; // percentage decrease from optimal
  alternativeRoutes?: {
    description: string;
    improvementDetails: string;
    additionalMiles: number;
    additionalTime: number; // minutes
  }[];
}

class RouteAnalysisService {
  
  /**
   * Analyze a route for RV drivability and safety
   */
  async analyzeRoute(routeSegments: RouteSegment[], rvSpecs: RVSpecs): Promise<RouteAnalysis> {
    console.log(`Analyzing route for RV: ${rvSpecs.type} (${rvSpecs.length}ft x ${rvSpecs.width}ft x ${rvSpecs.height}ft)`);
    
    const hazards: RVHazard[] = [];
    let drivabilityScore = 100;
    const recommendations: string[] = [];
    
    // Analyze each segment for RV-specific hazards
    for (const segment of routeSegments) {
      const segmentHazards = await this.analyzeSegment(segment, rvSpecs);
      hazards.push(...segmentHazards);
    }
    
    // Calculate overall drivability score
    drivabilityScore = this.calculateDrivabilityScore(hazards, rvSpecs);
    
    // Generate safety recommendations
    const safetyRecommendations = this.generateRecommendations(hazards, rvSpecs);
    recommendations.push(...safetyRecommendations);
    
    // Determine overall safety rating
    const overallSafety = this.determineOverallSafety(drivabilityScore, hazards);
    
    // Estimate difficulty level
    const estimatedDifficulty = this.estimateDifficulty(hazards, rvSpecs);
    
    // Calculate fuel efficiency impact
    const fuelEfficiencyImpact = this.calculateFuelImpact(hazards, rvSpecs);
    
    // Generate alternative routes if needed
    const alternativeRoutes = await this.generateAlternativeRoutes(hazards, routeSegments, rvSpecs);
    
    return {
      routeId: `route_${Date.now()}`,
      rvSpecs,
      overallSafety,
      drivabilityScore,
      hazards,
      recommendations,
      estimatedDifficulty,
      fuelEfficiencyImpact,
      alternativeRoutes
    };
  }
  
  /**
   * Analyze individual route segment for RV hazards
   */
  private async analyzeSegment(segment: RouteSegment, rvSpecs: RVSpecs): Promise<RVHazard[]> {
    const hazards: RVHazard[] = [];
    
    // Analyze for clearance issues
    const clearanceHazards = this.analyzeClearanceIssues(segment, rvSpecs);
    hazards.push(...clearanceHazards);
    
    // Analyze for sharp turns and maneuverability
    const turnHazards = this.analyzeSharpTurns(segment, rvSpecs);
    hazards.push(...turnHazards);
    
    // Analyze for steep grades
    const gradeHazards = this.analyzeSteepGrades(segment, rvSpecs);
    hazards.push(...gradeHazards);
    
    // Analyze for weight restrictions
    const weightHazards = this.analyzeWeightRestrictions(segment, rvSpecs);
    hazards.push(...weightHazards);
    
    // Analyze for length restrictions
    const lengthHazards = this.analyzeLengthRestrictions(segment, rvSpecs);
    hazards.push(...lengthHazards);
    
    return hazards;
  }
  
  /**
   * Check for low clearance bridges, tunnels, and overpasses
   */
  private analyzeClearanceIssues(segment: RouteSegment, rvSpecs: RVSpecs): RVHazard[] {
    const hazards: RVHazard[] = [];
    
    // Common clearance issues database (in real app, this would come from mapping APIs)
    const clearanceIssues = this.getKnownClearanceIssues(segment.from, segment.to);
    
    for (const issue of clearanceIssues) {
      if (issue.clearanceHeight <= rvSpecs.height + 0.5) { // 6 inch safety margin
        const severity = issue.clearanceHeight < rvSpecs.height ? 'critical' : 'high';
        
        hazards.push({
          type: 'clearance',
          severity,
          location: issue.location,
          details: `Bridge clearance: ${issue.clearanceHeight}ft, RV height: ${rvSpecs.height}ft`,
          recommendation: severity === 'critical' 
            ? 'CRITICAL: Route impossible - find alternative route immediately'
            : 'Use extreme caution - consider alternative route with better clearance',
          alternativeRoute: issue.alternativeRoute
        });
      }
    }
    
    return hazards;
  }
  
  /**
   * Analyze route for sharp turns that may be difficult for RVs
   */
  private analyzeSharpTurns(segment: RouteSegment, rvSpecs: RVSpecs): RVHazard[] {
    const hazards: RVHazard[] = [];
    
    // Check for known sharp turn locations
    const sharpTurns = this.getKnownSharpTurns(segment.from, segment.to);
    
    for (const turn of sharpTurns) {
      let severity: 'low' | 'medium' | 'high' = 'low';
      
      // Longer RVs have more difficulty with sharp turns
      if (rvSpecs.length > 35 && turn.turnRadius < 50) {
        severity = 'high';
      } else if (rvSpecs.length > 25 && turn.turnRadius < 40) {
        severity = 'medium';
      }
      
      if (severity !== 'low') {
        hazards.push({
          type: 'sharp_turn',
          severity,
          location: turn.location,
          details: `Sharp ${turn.turnRadius}ft radius turn - difficult for ${rvSpecs.length}ft RV`,
          recommendation: `Reduce speed, use wide turning radius, consider spotter for backing maneuvers`
        });
      }
    }
    
    return hazards;
  }
  
  /**
   * Check for steep grades that affect RV performance and safety
   */
  private analyzeSteepGrades(segment: RouteSegment, rvSpecs: RVSpecs): RVHazard[] {
    const hazards: RVHazard[] = [];
    
    const steepGrades = this.getKnownSteepGrades(segment.from, segment.to);
    
    for (const grade of steepGrades) {
      let severity: 'low' | 'medium' | 'high' = 'low';
      
      // Grade severity depends on RV type and weight
      if (grade.percent > 8) {
        severity = 'high';
      } else if (grade.percent > 6) {
        severity = 'medium';
      } else if (grade.percent > 4) {
        severity = 'low';
      }
      
      // Travel trailers and heavy RVs are more affected
      if (rvSpecs.type === 'travel-trailer' && grade.percent > 6) {
        severity = 'high';
      }
      
      if (severity !== 'low' || grade.percent > 4) {
        const isUphill = grade.direction === 'uphill';
        hazards.push({
          type: 'steep_grade',
          severity,
          location: grade.location,
          details: `${grade.percent}% ${grade.direction} grade for ${grade.distance} miles`,
          recommendation: isUphill 
            ? `Reduce speed, monitor engine temperature, use lower gear, pull over if overheating`
            : `Use engine braking, avoid riding brakes, reduce speed for safety`
        });
      }
    }
    
    return hazards;
  }
  
  /**
   * Check for weight restrictions on bridges and roads
   */
  private analyzeWeightRestrictions(segment: RouteSegment, rvSpecs: RVSpecs): RVHazard[] {
    const hazards: RVHazard[] = [];
    
    const weightRestrictions = this.getKnownWeightRestrictions(segment.from, segment.to);
    
    for (const restriction of weightRestrictions) {
      if (restriction.maxWeight < rvSpecs.weight) {
        hazards.push({
          type: 'weight_limit',
          severity: 'critical',
          location: restriction.location,
          details: `Weight limit: ${restriction.maxWeight}lbs, RV weight: ${rvSpecs.weight}lbs`,
          recommendation: 'CRITICAL: Find alternative route - weight restriction violation',
          alternativeRoute: restriction.alternativeRoute
        });
      }
    }
    
    return hazards;
  }
  
  /**
   * Check for length restrictions
   */
  private analyzeLengthRestrictions(segment: RouteSegment, rvSpecs: RVSpecs): RVHazard[] {
    const hazards: RVHazard[] = [];
    
    const lengthRestrictions = this.getKnownLengthRestrictions(segment.from, segment.to);
    
    for (const restriction of lengthRestrictions) {
      if (restriction.maxLength < rvSpecs.length) {
        hazards.push({
          type: 'length_restriction',
          severity: 'critical',
          location: restriction.location,
          details: `Length limit: ${restriction.maxLength}ft, RV length: ${rvSpecs.length}ft`,
          recommendation: 'CRITICAL: Find alternative route - length restriction violation',
          alternativeRoute: restriction.alternativeRoute
        });
      }
    }
    
    return hazards;
  }
  
  /**
   * Calculate overall drivability score based on hazards
   */
  private calculateDrivabilityScore(hazards: RVHazard[], rvSpecs: RVSpecs): number {
    let score = 100;
    
    for (const hazard of hazards) {
      switch (hazard.severity) {
        case 'critical':
          score -= 30;
          break;
        case 'high':
          score -= 15;
          break;
        case 'medium':
          score -= 8;
          break;
        case 'low':
          score -= 3;
          break;
      }
    }
    
    return Math.max(0, score);
  }
  
  /**
   * Generate safety recommendations based on analysis
   */
  private generateRecommendations(hazards: RVHazard[], rvSpecs: RVSpecs): string[] {
    const recommendations: string[] = [];
    
    const criticalHazards = hazards.filter(h => h.severity === 'critical');
    const highHazards = hazards.filter(h => h.severity === 'high');
    
    if (criticalHazards.length > 0) {
      recommendations.push('🚨 CRITICAL: This route has restrictions that make it impossible for your RV - find alternative route');
    }
    
    if (highHazards.length > 0) {
      recommendations.push('⚠️ HIGH RISK: Route has significant challenges - consider alternative or proceed with extreme caution');
    }
    
    // RV-specific recommendations
    if (rvSpecs.length > 40) {
      recommendations.push('📏 LONG RV: Take extra care with turns and parking - scout ahead when possible');
    }
    
    if (rvSpecs.type === 'travel-trailer') {
      recommendations.push('🚛 TRAILER: Monitor sway, use sway control, and take grades slowly');
    }
    
    const steepGrades = hazards.filter(h => h.type === 'steep_grade');
    if (steepGrades.length > 0) {
      recommendations.push('⛰️ STEEP GRADES: Check brakes, monitor engine temperature, carry extra coolant');
    }
    
    return recommendations;
  }
  
  /**
   * Determine overall safety rating
   */
  private determineOverallSafety(score: number, hazards: RVHazard[]): 'excellent' | 'good' | 'fair' | 'poor' | 'dangerous' {
    const criticalHazards = hazards.filter(h => h.severity === 'critical').length;
    
    if (criticalHazards > 0) return 'dangerous';
    if (score >= 90) return 'excellent';
    if (score >= 75) return 'good';
    if (score >= 60) return 'fair';
    return 'poor';
  }
  
  /**
   * Estimate route difficulty level
   */
  private estimateDifficulty(hazards: RVHazard[], rvSpecs: RVSpecs): 'easy' | 'moderate' | 'challenging' | 'expert' {
    const criticalCount = hazards.filter(h => h.severity === 'critical').length;
    const highCount = hazards.filter(h => h.severity === 'high').length;
    const mediumCount = hazards.filter(h => h.severity === 'medium').length;
    
    if (criticalCount > 0) return 'expert';
    if (highCount > 2) return 'expert';
    if (highCount > 0 || mediumCount > 3) return 'challenging';
    if (mediumCount > 0) return 'moderate';
    return 'easy';
  }
  
  /**
   * Calculate fuel efficiency impact
   */
  private calculateFuelImpact(hazards: RVHazard[], rvSpecs: RVSpecs): number {
    let impact = 0;
    
    for (const hazard of hazards) {
      if (hazard.type === 'steep_grade') {
        impact += 15; // Steep grades significantly impact fuel economy
      } else if (hazard.type === 'sharp_turn') {
        impact += 5; // Sharp turns require slower speeds
      }
    }
    
    return Math.min(50, impact); // Cap at 50% impact
  }
  
  /**
   * Generate alternative route suggestions
   */
  private async generateAlternativeRoutes(hazards: RVHazard[], routeSegments: RouteSegment[], rvSpecs: RVSpecs) {
    const criticalHazards = hazards.filter(h => h.severity === 'critical' || h.severity === 'high');
    
    if (criticalHazards.length === 0) return undefined;
    
    return [
      {
        description: 'Interstate Highway Route',
        improvementDetails: 'Avoids low bridges, narrow roads, and steep mountain passes',
        additionalMiles: 25,
        additionalTime: 45
      },
      {
        description: 'RV-Designated Route',
        improvementDetails: 'Uses officially designated RV routes with verified clearances',
        additionalMiles: 15,
        additionalTime: 30
      }
    ];
  }
  
  // Mock data methods (in real app, these would query actual mapping databases)
  
  private getKnownClearanceIssues(from: string, to: string) {
    return [
      {
        clearanceHeight: 11.5,
        location: { lat: 40.7589, lng: -111.8883, description: 'I-80 Bridge over Main St' },
        alternativeRoute: 'Use US-189 through Provo Canyon (13.5ft clearance)'
      },
      {
        clearanceHeight: 12.8,
        location: { lat: 39.7392, lng: -104.9903, description: 'Downtown Denver Overpass' },
        alternativeRoute: 'Use I-25 bypass around downtown'
      }
    ];
  }
  
  private getKnownSharpTurns(from: string, to: string) {
    return [
      {
        turnRadius: 35,
        location: { lat: 44.4280, lng: -110.5885, description: 'Yellowstone Grand Loop Road hairpin turn' }
      },
      {
        turnRadius: 45,
        location: { lat: 36.1069, lng: -112.1129, description: 'Grand Canyon South Rim switchbacks' }
      }
    ];
  }
  
  private getKnownSteepGrades(from: string, to: string) {
    return [
      {
        percent: 7,
        direction: 'uphill' as const,
        distance: 3.5,
        location: { lat: 39.0916, lng: -120.0357, description: 'I-80 Donner Pass, CA' }
      },
      {
        percent: 9,
        direction: 'downhill' as const,
        distance: 2.1,
        location: { lat: 35.1495, lng: -106.6291, description: 'La Bajada Hill, NM' }
      }
    ];
  }
  
  private getKnownWeightRestrictions(from: string, to: string) {
    return [
      {
        maxWeight: 25000,
        location: { lat: 44.0582, lng: -121.3153, description: 'McKenzie Pass Bridge, OR' },
        alternativeRoute: 'Use US-20 (no weight restrictions)'
      }
    ];
  }
  
  private getKnownLengthRestrictions(from: string, to: string) {
    return [
      {
        maxLength: 35,
        location: { lat: 36.3932, lng: -105.5910, description: 'Taos Canyon Road, NM' },
        alternativeRoute: 'Use US-64 to US-285 (no length restrictions)'
      }
    ];
  }
}

export const routeAnalysisService = new RouteAnalysisService();
export type { RouteAnalysis, RVHazard, RVSpecs };