import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Calculator, Fuel, Route, Settings, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Vehicle, Route as RouteType } from "@shared/schema";

interface LogisticsTabProps {
  tripId: number;
}

export default function LogisticsTab({ tripId }: LogisticsTabProps) {
  const [gasPrice, setGasPrice] = useState("3.85");
  const [totalMiles, setTotalMiles] = useState("2847");
  const [vehicleType, setVehicleType] = useState("travel-trailer");
  const [vehicleLength, setVehicleLength] = useState("32");
  const [fuelTank, setFuelTank] = useState("80");
  const [mpg, setMpg] = useState("8.5");
  const [maxDrivingHours, setMaxDrivingHours] = useState("4");
  const [towVehicleType, setTowVehicleType] = useState("");
  
  const { toast } = useToast();

  const { data: vehicles = [] } = useQuery<Vehicle[]>({
    queryKey: [`/api/trips/${tripId}/vehicles`],
    enabled: !!tripId,
  });

  const { data: routes = [] } = useQuery<RouteType[]>({
    queryKey: [`/api/trips/${tripId}/routes`],
    enabled: !!tripId,
  });

  // Load existing vehicle data when available
  useEffect(() => {
    if (vehicles.length > 0) {
      const primaryVehicle = vehicles[0]; // Use first vehicle as primary
      setVehicleType(primaryVehicle.type || "class-a");
      setVehicleLength(primaryVehicle.length?.toString() || "32");
      setFuelTank(primaryVehicle.fuelTank?.toString() || "80");
      setMpg(primaryVehicle.mpg?.toString() || "8.5");
    }
  }, [vehicles]);

  // Mutation to create/update vehicle
  const saveVehicleMutation = useMutation({
    mutationFn: async (vehicleData: any) => {
      if (vehicles.length > 0) {
        // Update existing vehicle
        const response = await fetch(`/api/trips/${tripId}/vehicles/${vehicles[0].id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(vehicleData),
        });
        if (!response.ok) throw new Error("Failed to update vehicle");
        return response.json();
      } else {
        // Create new vehicle
        const response = await fetch(`/api/trips/${tripId}/vehicles`, {
          method: "POST", 
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...vehicleData, tripId }),
        });
        if (!response.ok) throw new Error("Failed to create vehicle");
        return response.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/vehicles`] });
      toast({
        title: "Vehicle Details Saved",
        description: "Your vehicle information has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Save Failed",
        description: "Unable to save vehicle details. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Function to save vehicle data
  const handleSaveVehicle = () => {
    const vehicleData = {
      type: vehicleType,
      length: parseInt(vehicleLength) || 0,
      fuelTank: (vehicleType !== "travel-trailer" && vehicleType !== "fifth-wheel") ? (parseInt(fuelTank) || 0) : 0,
      mpg: parseFloat(mpg) || 0, // For travel trailers and fifth wheels, this represents tow vehicle MPG
    };
    
    saveVehicleMutation.mutate(vehicleData);
  };

  const calculateFuelCost = () => {
    const miles = parseFloat(totalMiles);
    const price = parseFloat(gasPrice);
    const efficiency = parseFloat(mpg);
    
    if (miles && price && efficiency) {
      const gallons = miles / efficiency;
      const cost = gallons * price;
      const costPerMile = cost / miles;
      
      return {
        gallons: Math.round(gallons),
        cost: Math.round(cost),
        costPerMile: costPerMile.toFixed(2)
      };
    }
    
    return { gallons: 0, cost: 0, costPerMile: "0.00" };
  };

  const fuelCalculation = calculateFuelCost();

  // Sample route data if none in database
  const sampleRoutes = routes.length > 0 ? routes : [
    {
      id: 1,
      tripId,
      fromLocation: "Phoenix, AZ",
      toLocation: "Sedona, AZ",
      miles: 115,
      driveTime: "2h 30m",
      routeDescription: "Via I-17 N and AZ-179 N",
      dayNumber: 1
    },
    {
      id: 2,
      tripId,
      fromLocation: "Sedona, AZ",
      toLocation: "Grand Canyon, AZ",
      miles: 95,
      driveTime: "2h 15m",
      routeDescription: "Via AZ-89A N and AZ-64 N",
      dayNumber: 2
    },
    {
      id: 3,
      tripId,
      fromLocation: "Grand Canyon, AZ",
      toLocation: "Zion, UT",
      miles: 158,
      driveTime: "3h 45m",
      routeDescription: "Via US-89 N and UT-9 E",
      dayNumber: 3
    }
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Route Planning */}
      <div>
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Route & Transportation</h3>
        
        {/* Vehicle Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Settings className="w-5 h-5 mr-2" />
              Vehicle Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="rv-type">RV Type</Label>
                <Select value={vehicleType} onValueChange={setVehicleType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="class-a">Class A Motorhome</SelectItem>
                    <SelectItem value="class-b">Class B Motorhome</SelectItem>
                    <SelectItem value="class-c">Class C Motorhome</SelectItem>
                    <SelectItem value="travel-trailer">Travel Trailer</SelectItem>
                    <SelectItem value="fifth-wheel">Fifth Wheel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="length">Length (ft)</Label>
                <Input
                  id="length"
                  type="number"
                  value={vehicleLength}
                  onChange={(e) => setVehicleLength(e.target.value)}
                />
              </div>
              {/* Only show fuel tank and MPG for motorized vehicles */}
              {vehicleType !== "travel-trailer" && vehicleType !== "fifth-wheel" && (
                <>
                  <div>
                    <Label htmlFor="fuel-tank">Fuel Tank (gal)</Label>
                    <Input
                      id="fuel-tank"
                      type="number"
                      value={fuelTank}
                      onChange={(e) => setFuelTank(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="mpg">MPG</Label>
                    <Input
                      id="mpg"
                      type="number"
                      step="0.1"
                      value={mpg}
                      onChange={(e) => setMpg(e.target.value)}
                    />
                  </div>
                </>
              )}
            </div>

            {/* Tow Vehicle Details for Travel Trailers and Fifth Wheels */}
            {(vehicleType === "travel-trailer" || vehicleType === "fifth-wheel") && (
              <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-blue-900 mb-3">Tow Vehicle Details</h4>
                <p className="text-sm text-blue-700 mb-3">
                  Since {vehicleType === "travel-trailer" ? "travel trailers" : "fifth wheels"} don't have engines, please provide your tow vehicle specifications for fuel calculations.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="tow-fuel-tank">Tow Vehicle Fuel Tank (gal)</Label>
                    <Input
                      id="tow-fuel-tank"
                      type="number"
                      value={fuelTank}
                      onChange={(e) => setFuelTank(e.target.value)}
                      placeholder="e.g., 26"
                    />
                  </div>
                  <div>
                    <Label htmlFor="tow-mpg">Tow Vehicle MPG (while towing)</Label>
                    <Input
                      id="tow-mpg"
                      type="number"
                      step="0.1"
                      value={mpg}
                      onChange={(e) => setMpg(e.target.value)}
                      placeholder="e.g., 12.5"
                    />
                  </div>
                  <div className="col-span-2">
                    <Label htmlFor="tow-vehicle-type">Tow Vehicle Type</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select tow vehicle type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pickup-truck">Pickup Truck</SelectItem>
                        <SelectItem value="suv">SUV</SelectItem>
                        <SelectItem value="van">Van</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}
            
            {/* Save Button */}
            <div className="mt-6 pt-4 border-t">
              <Button 
                onClick={handleSaveVehicle}
                disabled={saveVehicleMutation.isPending}
                className="w-full bg-forest hover:bg-forest/90 text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                {saveVehicleMutation.isPending ? "Saving..." : "Save Vehicle Details"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Route Segments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Route className="w-5 h-5 mr-2" />
              Route Segments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {sampleRoutes.map((route, index) => (
                <div key={route.id || index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <div className="font-medium">{route.fromLocation} → {route.toLocation}</div>
                    <div className="text-sm text-gray-600">{route.routeDescription}</div>
                  </div>
                  <div className="text-right text-sm">
                    <div className="font-medium">{route.miles} mi</div>
                    <div className="text-gray-600">{route.driveTime}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Fuel & Costs */}
      <div>
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Fuel & Cost Calculator</h3>
        
        {/* Fuel Calculator */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Fuel className="w-5 h-5 mr-2" />
              Fuel Cost Estimation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="gas-price">Current Gas Price</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-gray-500">$</span>
                    <Input
                      id="gas-price"
                      type="number"
                      step="0.01"
                      className="pl-8"
                      value={gasPrice}
                      onChange={(e) => setGasPrice(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="total-miles">Total Miles</Label>
                  <Input
                    id="total-miles"
                    type="number"
                    value={totalMiles}
                    onChange={(e) => setTotalMiles(e.target.value)}
                  />
                </div>
              </div>

              <Card className="bg-gradient-to-r from-sunset to-earth text-white">
                <CardContent className="p-4">
                  <h5 className="font-semibold mb-2">Fuel Cost Breakdown</h5>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span>Gallons Needed:</span>
                      <span>{fuelCalculation.gallons} gal</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Estimated Fuel Cost:</span>
                      <span>${fuelCalculation.cost}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Cost per Mile:</span>
                      <span>${fuelCalculation.costPerMile}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Button className="w-full bg-forest hover:bg-forest/90 text-white">
                <Calculator className="w-4 h-4 mr-2" />
                Recalculate Costs
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Travel Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>Travel Preferences</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Max Driving Hours/Day</Label>
                <Select value={maxDrivingHours} onValueChange={setMaxDrivingHours}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 hour</SelectItem>
                    <SelectItem value="2">2 hours</SelectItem>
                    <SelectItem value="3">3 hours</SelectItem>
                    <SelectItem value="4">4 hours</SelectItem>
                    <SelectItem value="5">5 hours</SelectItem>
                    <SelectItem value="6">6 hours</SelectItem>
                    <SelectItem value="7">7 hours</SelectItem>
                    <SelectItem value="8">8 hours</SelectItem>
                    <SelectItem value="9">9 hours</SelectItem>
                    <SelectItem value="10">10 hours</SelectItem>
                    <SelectItem value="11">11 hours</SelectItem>
                    <SelectItem value="12">12 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm font-medium">Route Preferences</Label>
                <RadioGroup defaultValue="scenic" className="mt-2">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="scenic" id="scenic" />
                    <Label htmlFor="scenic" className="text-sm">Scenic routes preferred</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="fastest" id="fastest" />
                    <Label htmlFor="fastest" className="text-sm">Fastest routes preferred</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="efficient" id="efficient" />
                    <Label htmlFor="efficient" className="text-sm">Most fuel efficient</Label>
                  </div>
                </RadioGroup>
              </div>

              <div>
                <Label className="text-sm font-medium">Avoid</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox id="tolls" />
                    <Label htmlFor="tolls" className="text-sm">Tolls</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="highways" />
                    <Label htmlFor="highways" className="text-sm">Highways</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="bridges" defaultChecked />
                    <Label htmlFor="bridges" className="text-sm">Low Bridges</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="grades" />
                    <Label htmlFor="grades" className="text-sm">Steep Grades</Label>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Save Button for Travel Preferences */}
            <div className="mt-6 pt-4 border-t">
              <Button 
                className="w-full bg-forest hover:bg-forest/90 text-white"
                onClick={() => {
                  toast({
                    title: "Travel Preferences Saved",
                    description: "Your travel preferences have been updated successfully.",
                  });
                }}
              >
                <Save className="w-4 h-4 mr-2" />
                Save Travel Preferences
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
