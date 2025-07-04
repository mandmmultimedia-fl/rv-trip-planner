import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Truck, 
  Car, 
  Wrench, 
  Calendar, 
  AlertTriangle, 
  CheckCircle, 
  Settings,
  Fuel,
  Gauge,
  Weight,
  Ruler,
  Save,
  Plus,
  Clock,
  DollarSign
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Vehicle, MaintenanceItem } from "@shared/schema";

interface MyRigTabProps {
  tripId: number;
}

const vehicleFormSchema = z.object({
  type: z.enum(['motorhome_class_a', 'motorhome_class_b', 'motorhome_class_c', 'travel_trailer', 'fifth_wheel']),
  make: z.string().min(1, "Make is required"),
  model: z.string().min(1, "Model is required"),
  year: z.number().min(1900).max(2030),
  length: z.number().min(10).max(50),
  width: z.number().min(6).max(12),
  height: z.number().min(8).max(14),
  weight: z.number().min(1000).max(50000),
  fuelTankCapacity: z.number().optional(),
  mpg: z.number().optional(),
  licensePlate: z.string().optional(),
  vin: z.string().optional(),
  insuranceProvider: z.string().optional(),
  insurancePolicy: z.string().optional(),
  registrationExpiry: z.string().optional(),
  notes: z.string().optional(),
});

const towVehicleFormSchema = z.object({
  make: z.string().min(1, "Make is required"),
  model: z.string().min(1, "Model is required"),
  year: z.number().min(1900).max(2030),
  fuelTankCapacity: z.number().min(1),
  mpg: z.number().min(1),
  licensePlate: z.string().optional(),
  vin: z.string().optional(),
  insuranceProvider: z.string().optional(),
  insurancePolicy: z.string().optional(),
  registrationExpiry: z.string().optional(),
  notes: z.string().optional(),
});

const maintenanceFormSchema = z.object({
  type: z.string().min(1, "Maintenance type is required"),
  description: z.string().min(1, "Description is required"),
  dueDate: z.string().min(1, "Due date is required"),
  dueMileage: z.number().optional(),
  estimatedCost: z.number().optional(),
  notes: z.string().optional(),
});

type VehicleFormData = z.infer<typeof vehicleFormSchema>;
type TowVehicleFormData = z.infer<typeof towVehicleFormSchema>;
type MaintenanceFormData = z.infer<typeof maintenanceFormSchema>;

export default function MyRigTab({ tripId }: MyRigTabProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<'rv' | 'tow' | 'maintenance'>('rv');
  const [showAddMaintenance, setShowAddMaintenance] = useState(false);

  const { data: vehicles, isLoading: vehiclesLoading } = useQuery({
    queryKey: [`/api/trips/${tripId}/vehicles`],
    enabled: !!tripId,
  });

  const { data: maintenanceItems, isLoading: maintenanceLoading } = useQuery({
    queryKey: [`/api/trips/${tripId}/maintenance/due`],
    enabled: !!tripId,
  });

  const rvData = Array.isArray(vehicles) ? vehicles.find((v: Vehicle) => v.type !== 'tow-vehicle') : undefined;
  const towVehicleData = Array.isArray(vehicles) ? vehicles.find((v: Vehicle) => v.type === 'tow-vehicle') : undefined;

  const rvForm = useForm<VehicleFormData>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: {
      type: rvData?.type as any || 'travel_trailer',
      make: rvData?.make || '',
      model: rvData?.model || '',
      year: rvData?.year || 2020,
      length: rvData?.length || 30,
      width: rvData?.width || 8,
      height: rvData?.height || 11,
      weight: rvData?.weight || 8000,
      fuelTankCapacity: rvData?.fuelTankCapacity || undefined,
      mpg: rvData?.mpg || undefined,
      licensePlate: rvData?.licensePlate || '',
      vin: rvData?.vin || '',
      insuranceProvider: rvData?.insuranceProvider || '',
      insurancePolicy: rvData?.insurancePolicy || '',
      registrationExpiry: rvData?.registrationExpiry || '',
      notes: rvData?.notes || '',
    },
  });

  const towForm = useForm<TowVehicleFormData>({
    resolver: zodResolver(towVehicleFormSchema),
    defaultValues: {
      make: towVehicleData?.make || '',
      model: towVehicleData?.model || '',
      year: towVehicleData?.year || 2020,
      fuelTankCapacity: towVehicleData?.fuelTankCapacity || 20,
      mpg: towVehicleData?.mpg || 25,
      licensePlate: towVehicleData?.licensePlate || '',
      vin: towVehicleData?.vin || '',
      insuranceProvider: towVehicleData?.insuranceProvider || '',
      insurancePolicy: towVehicleData?.insurancePolicy || '',
      registrationExpiry: towVehicleData?.registrationExpiry || '',
      notes: towVehicleData?.notes || '',
    },
  });

  const maintenanceForm = useForm<MaintenanceFormData>({
    resolver: zodResolver(maintenanceFormSchema),
    defaultValues: {
      type: '',
      description: '',
      dueDate: '',
      dueMileage: undefined,
      estimatedCost: undefined,
      notes: '',
    },
  });

  const updateVehicleMutation = useMutation({
    mutationFn: async (data: VehicleFormData) => {
      const vehicleData = {
        ...data,
        tripId,
        type: data.type,
      };

      if (rvData?.id) {
        const response = await apiRequest('PATCH', `/api/trips/${tripId}/vehicles/${rvData.id}`, vehicleData);
        return await response.json();
      } else {
        const response = await apiRequest('POST', `/api/vehicles`, vehicleData);
        return await response.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/vehicles`] });
      toast({
        title: "RV Details Saved",
        description: "Your RV specifications have been updated successfully.",
      });
    },
  });

  const updateTowVehicleMutation = useMutation({
    mutationFn: async (data: TowVehicleFormData) => {
      const vehicleData = {
        ...data,
        tripId,
        type: 'tow-vehicle',
      };

      if (towVehicleData?.id) {
        const response = await apiRequest('PATCH', `/api/trips/${tripId}/vehicles/${towVehicleData.id}`, vehicleData);
        return await response.json();
      } else {
        const response = await apiRequest('POST', `/api/vehicles`, vehicleData);
        return await response.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/vehicles`] });
      toast({
        title: "Tow Vehicle Saved",
        description: "Your tow vehicle details have been updated successfully.",
      });
    },
  });

  const addMaintenanceMutation = useMutation({
    mutationFn: async (data: MaintenanceFormData) => {
      const maintenanceData = {
        ...data,
        tripId,
        vehicleId: rvData?.id || towVehicleData?.id || 1,
        status: 'pending' as const,
      };

      const response = await apiRequest('POST', `/api/maintenance`, maintenanceData);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/maintenance/due`] });
      setShowAddMaintenance(false);
      maintenanceForm.reset();
      toast({
        title: "Maintenance Added",
        description: "New maintenance item has been added to your schedule.",
      });
    },
  });

  const onSubmitRV = (data: VehicleFormData) => {
    updateVehicleMutation.mutate(data);
  };

  const onSubmitTowVehicle = (data: TowVehicleFormData) => {
    updateTowVehicleMutation.mutate(data);
  };

  const onSubmitMaintenance = (data: MaintenanceFormData) => {
    addMaintenanceMutation.mutate(data);
  };

  const getRVTypeLabel = (type: string) => {
    switch (type) {
      case 'motorhome_class_a': return 'Class A Motorhome';
      case 'motorhome_class_b': return 'Class B Motorhome';
      case 'motorhome_class_c': return 'Class C Motorhome';
      case 'travel_trailer': return 'Travel Trailer';
      case 'fifth_wheel': return 'Fifth Wheel';
      default: return type;
    }
  };

  const getMaintenanceStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>;
      case 'overdue':
        return <Badge className="bg-red-100 text-red-800"><AlertTriangle className="w-3 h-3 mr-1" />Overdue</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const isOverdue = (dueDate: string) => {
    return new Date(dueDate) < new Date();
  };

  if (vehiclesLoading || maintenanceLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border rounded-lg p-6 animate-pulse">
              <div className="h-6 bg-gray-300 rounded w-1/2 mb-4"></div>
              <div className="space-y-2">
                <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                <div className="h-4 bg-gray-300 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Section Navigation */}
      <div className="bg-muted rounded-lg p-2">
        <nav className="flex space-x-2">
          <button
            onClick={() => setActiveSection('rv')}
            className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center transition-colors ${
              activeSection === 'rv'
                ? 'bg-forest-500 text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-accent'
            }`}
          >
            <Truck className="w-4 h-4 mr-2" />
            RV Details
          </button>
          <button
            onClick={() => setActiveSection('tow')}
            className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center transition-colors ${
              activeSection === 'tow'
                ? 'bg-forest-500 text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-accent'
            }`}
          >
            <Car className="w-4 h-4 mr-2" />
            Tow Vehicle
          </button>
          <button
            onClick={() => setActiveSection('maintenance')}
            className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center transition-colors ${
              activeSection === 'maintenance'
                ? 'bg-forest-500 text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-accent'
            }`}
          >
            <Settings className="w-4 h-4 mr-2" />
            Maintenance
            {Array.isArray(maintenanceItems) && maintenanceItems.some((item: any) => item.dueDate && isOverdue(item.dueDate)) && (
              <Badge className="ml-2 bg-destructive text-destructive-foreground text-xs">
                {maintenanceItems.filter((item: any) => item.dueDate && isOverdue(item.dueDate)).length}
              </Badge>
            )}
          </button>
        </nav>
      </div>

      {/* RV Details Section */}
      {activeSection === 'rv' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Truck className="w-5 h-5 mr-2" />
                RV Specifications
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={rvForm.handleSubmit(onSubmitRV)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="rv-type">RV Type</Label>
                    <Select value={rvForm.watch('type')} onValueChange={(value) => rvForm.setValue('type', value as any)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select RV type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="motorhome_class_a">Class A Motorhome</SelectItem>
                        <SelectItem value="motorhome_class_b">Class B Motorhome</SelectItem>
                        <SelectItem value="motorhome_class_c">Class C Motorhome</SelectItem>
                        <SelectItem value="travel_trailer">Travel Trailer</SelectItem>
                        <SelectItem value="fifth_wheel">Fifth Wheel</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="rv-year">Year</Label>
                    <Input
                      id="rv-year"
                      type="number"
                      {...rvForm.register('year', { valueAsNumber: true })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="rv-make">Make</Label>
                    <Input id="rv-make" {...rvForm.register('make')} />
                  </div>
                  <div>
                    <Label htmlFor="rv-model">Model</Label>
                    <Input id="rv-model" {...rvForm.register('model')} />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="rv-length">Length (ft)</Label>
                    <Input
                      id="rv-length"
                      type="number"
                      {...rvForm.register('length', { valueAsNumber: true })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="rv-width">Width (ft)</Label>
                    <Input
                      id="rv-width"
                      type="number"
                      step="0.1"
                      {...rvForm.register('width', { valueAsNumber: true })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="rv-height">Height (ft)</Label>
                    <Input
                      id="rv-height"
                      type="number"
                      step="0.1"
                      {...rvForm.register('height', { valueAsNumber: true })}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="rv-weight">Weight (lbs)</Label>
                  <Input
                    id="rv-weight"
                    type="number"
                    {...rvForm.register('weight', { valueAsNumber: true })}
                  />
                </div>

                {['motorhome_class_a', 'motorhome_class_b', 'motorhome_class_c'].includes(rvForm.watch('type')) && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="rv-fuel">Fuel Tank (gal)</Label>
                      <Input
                        id="rv-fuel"
                        type="number"
                        {...rvForm.register('fuelTankCapacity', { valueAsNumber: true })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="rv-mpg">MPG</Label>
                      <Input
                        id="rv-mpg"
                        type="number"
                        step="0.1"
                        {...rvForm.register('mpg', { valueAsNumber: true })}
                      />
                    </div>
                  </div>
                )}

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="rv-license">License Plate</Label>
                    <Input id="rv-license" {...rvForm.register('licensePlate')} />
                  </div>
                  <div>
                    <Label htmlFor="rv-vin">VIN</Label>
                    <Input id="rv-vin" {...rvForm.register('vin')} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="rv-insurance">Insurance Provider</Label>
                    <Input id="rv-insurance" {...rvForm.register('insuranceProvider')} />
                  </div>
                  <div>
                    <Label htmlFor="rv-policy">Policy Number</Label>
                    <Input id="rv-policy" {...rvForm.register('insurancePolicy')} />
                  </div>
                </div>

                <div>
                  <Label htmlFor="rv-registration">Registration Expiry</Label>
                  <Input id="rv-registration" type="date" {...rvForm.register('registrationExpiry')} />
                </div>

                <div>
                  <Label htmlFor="rv-notes">Notes</Label>
                  <Textarea id="rv-notes" {...rvForm.register('notes')} />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-forest hover:bg-forest/90 text-white"
                  disabled={updateVehicleMutation.isPending}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {updateVehicleMutation.isPending ? 'Saving...' : 'Save RV Details'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* RV Summary Card */}
          <Card className="bg-gradient-to-br from-forest to-forest/80 text-white">
            <CardHeader>
              <CardTitle className="text-white">RV Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Truck className="w-4 h-4 mr-2" />
                    RV Type:
                  </span>
                  <span>{getRVTypeLabel(rvData?.type || 'travel_trailer')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Settings className="w-4 h-4 mr-2" />
                    Make/Model:
                  </span>
                  <span>{rvData?.make || 'Not set'} {rvData?.model || ''}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Calendar className="w-4 h-4 mr-2" />
                    Year:
                  </span>
                  <span>{rvData?.year || 'Not set'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Ruler className="w-4 h-4 mr-2" />
                    Dimensions:
                  </span>
                  <span>{rvData?.length || 0}' × {rvData?.width || 0}' × {rvData?.height || 0}'</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Weight className="w-4 h-4 mr-2" />
                    Weight:
                  </span>
                  <span>{rvData?.weight?.toLocaleString() || 0} lbs</span>
                </div>
                {rvData?.fuelTankCapacity && (
                  <div className="flex items-center justify-between">
                    <span className="flex items-center">
                      <Fuel className="w-4 h-4 mr-2" />
                      Fuel/MPG:
                    </span>
                    <span>{rvData.fuelTankCapacity} gal / {rvData.mpg} mpg</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tow Vehicle Section */}
      {activeSection === 'tow' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Car className="w-5 h-5 mr-2" />
                Tow Vehicle Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={towForm.handleSubmit(onSubmitTowVehicle)} className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="tow-year">Year</Label>
                    <Input
                      id="tow-year"
                      type="number"
                      {...towForm.register('year', { valueAsNumber: true })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="tow-make">Make</Label>
                    <Input id="tow-make" {...towForm.register('make')} />
                  </div>
                  <div>
                    <Label htmlFor="tow-model">Model</Label>
                    <Input id="tow-model" {...towForm.register('model')} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="tow-fuel">Fuel Tank (gal)</Label>
                    <Input
                      id="tow-fuel"
                      type="number"
                      {...towForm.register('fuelTankCapacity', { valueAsNumber: true })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="tow-mpg">MPG</Label>
                    <Input
                      id="tow-mpg"
                      type="number"
                      step="0.1"
                      {...towForm.register('mpg', { valueAsNumber: true })}
                    />
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="tow-license">License Plate</Label>
                    <Input id="tow-license" {...towForm.register('licensePlate')} />
                  </div>
                  <div>
                    <Label htmlFor="tow-vin">VIN</Label>
                    <Input id="tow-vin" {...towForm.register('vin')} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="tow-insurance">Insurance Provider</Label>
                    <Input id="tow-insurance" {...towForm.register('insuranceProvider')} />
                  </div>
                  <div>
                    <Label htmlFor="tow-policy">Policy Number</Label>
                    <Input id="tow-policy" {...towForm.register('insurancePolicy')} />
                  </div>
                </div>

                <div>
                  <Label htmlFor="tow-registration">Registration Expiry</Label>
                  <Input id="tow-registration" type="date" {...towForm.register('registrationExpiry')} />
                </div>

                <div>
                  <Label htmlFor="tow-notes">Notes</Label>
                  <Textarea id="tow-notes" {...towForm.register('notes')} />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-forest hover:bg-forest/90 text-white"
                  disabled={updateTowVehicleMutation.isPending}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {updateTowVehicleMutation.isPending ? 'Saving...' : 'Save Tow Vehicle Details'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Tow Vehicle Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Tow Vehicle Summary</CardTitle>
            </CardHeader>
            <CardContent>
              {towVehicleData ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center">
                      <Car className="w-4 h-4 mr-2" />
                      Vehicle:
                    </span>
                    <span>{towVehicleData.year} {towVehicleData.make} {towVehicleData.model}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center">
                      <Fuel className="w-4 h-4 mr-2" />
                      Fuel Capacity:
                    </span>
                    <span>{towVehicleData.fuelTankCapacity} gallons</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center">
                      <Gauge className="w-4 h-4 mr-2" />
                      Fuel Economy:
                    </span>
                    <span>{towVehicleData.mpg} MPG</span>
                  </div>
                  {towVehicleData.licensePlate && (
                    <div className="flex items-center justify-between">
                      <span>License Plate:</span>
                      <span>{towVehicleData.licensePlate}</span>
                    </div>
                  )}
                  {towVehicleData.registrationExpiry && (
                    <div className="flex items-center justify-between">
                      <span>Registration:</span>
                      <span>{new Date(towVehicleData.registrationExpiry).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  <Car className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No tow vehicle configured</p>
                  <p className="text-sm">Add your tow vehicle details to track fuel costs and maintenance</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Maintenance Section */}
      {activeSection === 'maintenance' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <div className="flex items-center justify-between mb-4 bg-forest-500 text-white p-4 rounded-lg">
              <h3 className="text-xl font-semibold text-white">Maintenance Schedule</h3>
              <Button
                onClick={() => setShowAddMaintenance(!showAddMaintenance)}
                className="bg-white text-forest-500 hover:bg-gray-100"
              >
                <Plus className="w-4 h-4 mr-2 text-forest-500" />
                Add Maintenance
              </Button>
            </div>

            {showAddMaintenance && (
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle>Add Maintenance Item</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={maintenanceForm.handleSubmit(onSubmitMaintenance)} className="space-y-4">
                    <div>
                      <Label htmlFor="maintenance-type">Maintenance Type</Label>
                      <Select onValueChange={(value) => maintenanceForm.setValue('type', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select maintenance type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="oil_change">Oil Change</SelectItem>
                          <SelectItem value="tire_rotation">Tire Rotation</SelectItem>
                          <SelectItem value="brake_inspection">Brake Inspection</SelectItem>
                          <SelectItem value="transmission_service">Transmission Service</SelectItem>
                          <SelectItem value="wheel_bearing_repack">Wheel Bearing Repack</SelectItem>
                          <SelectItem value="roof_inspection">Roof Inspection</SelectItem>
                          <SelectItem value="awning_service">Awning Service</SelectItem>
                          <SelectItem value="generator_service">Generator Service</SelectItem>
                          <SelectItem value="air_filter_change">Air Filter Change</SelectItem>
                          <SelectItem value="coolant_flush">Coolant Flush</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="maintenance-description">Description</Label>
                      <Input
                        id="maintenance-description"
                        {...maintenanceForm.register('description')}
                        placeholder="Brief description of maintenance needed"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="maintenance-date">Due Date</Label>
                        <Input
                          id="maintenance-date"
                          type="date"
                          {...maintenanceForm.register('dueDate')}
                        />
                      </div>
                      <div>
                        <Label htmlFor="maintenance-mileage">Due Mileage</Label>
                        <Input
                          id="maintenance-mileage"
                          type="number"
                          {...maintenanceForm.register('dueMileage', { valueAsNumber: true })}
                          placeholder="Optional"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="maintenance-cost">Estimated Cost</Label>
                      <Input
                        id="maintenance-cost"
                        type="number"
                        step="0.01"
                        {...maintenanceForm.register('estimatedCost', { valueAsNumber: true })}
                        placeholder="Optional"
                      />
                    </div>

                    <div>
                      <Label htmlFor="maintenance-notes">Notes</Label>
                      <Textarea
                        id="maintenance-notes"
                        {...maintenanceForm.register('notes')}
                        placeholder="Additional notes or reminders"
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        type="submit"
                        className="flex-1 bg-forest hover:bg-forest/90 text-white"
                        disabled={addMaintenanceMutation.isPending}
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {addMaintenanceMutation.isPending ? 'Adding...' : 'Add Maintenance'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowAddMaintenance(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            <div className="space-y-4">
              {Array.isArray(maintenanceItems) ? maintenanceItems.map((item: any) => (
                <Card key={item.id} className={`${item.dueDate && isOverdue(item.dueDate) ? 'border-red-200 bg-red-50' : ''}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h4 className="font-semibold">{item.type?.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) || 'Maintenance Item'}</h4>
                        <p className="text-sm text-gray-600">{item.description || item.name || 'No description'}</p>
                      </div>
                      {getMaintenanceStatusBadge(item.dueDate && isOverdue(item.dueDate) ? 'overdue' : item.status)}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        Due: {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : 'Not set'}
                      </div>
                      {item.estimatedCost && (
                        <div className="flex items-center">
                          <DollarSign className="w-4 h-4 mr-1" />
                          ~${item.estimatedCost.toFixed(2)}
                        </div>
                      )}
                    </div>
                    
                    {item.notes && (
                      <p className="text-sm text-gray-600 mt-2">{item.notes}</p>
                    )}
                  </CardContent>
                </Card>
              )) : (
                <div className="text-center text-gray-500 py-8">
                  <Wrench className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-medium mb-2">No maintenance scheduled</h3>
                  <p>Keep track of your RV and tow vehicle maintenance</p>
                </div>
              )}
            </div>
          </div>

          {/* Maintenance Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Maintenance Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span>Total Items:</span>
                  <span>{Array.isArray(maintenanceItems) ? maintenanceItems.length : 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Overdue:</span>
                  <span className="text-red-600">
                    {Array.isArray(maintenanceItems) 
                      ? maintenanceItems.filter((item: any) => item.dueDate && isOverdue(item.dueDate)).length 
                      : 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Total Estimated Cost:</span>
                  <span>
                    ${Array.isArray(maintenanceItems) 
                      ? maintenanceItems.reduce((sum: number, item: any) => sum + (item.estimatedCost || 0), 0).toFixed(2)
                      : '0.00'}
                  </span>
                </div>
              </div>
              
              {Array.isArray(maintenanceItems) && maintenanceItems.some((item: any) => item.dueDate && isOverdue(item.dueDate)) && (
                <Alert className="mt-4">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    You have {maintenanceItems.filter((item: any) => item.dueDate && isOverdue(item.dueDate)).length} overdue maintenance items that need attention.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}