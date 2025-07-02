import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Plus, Wrench, Calendar, AlertTriangle, CheckCircle, Clock, DollarSign, Car, Settings } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertMaintenanceItemSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import type { MaintenanceItem, Vehicle } from "@shared/schema";

interface MaintenanceTabProps {
  tripId: number;
}

export default function MaintenanceTab({ tripId }: MaintenanceTabProps) {
  const queryClient = useQueryClient();
  const [showAddDialog, setShowAddDialog] = useState(false);

  const { data: maintenanceItems = [], isLoading } = useQuery<MaintenanceItem[]>({
    queryKey: [`/api/trips/${tripId}/maintenance`]
  });

  const { data: dueItems = [] } = useQuery<MaintenanceItem[]>({
    queryKey: [`/api/trips/${tripId}/maintenance/due`]
  });

  const { data: vehicles = [] } = useQuery<Vehicle[]>({
    queryKey: [`/api/trips/${tripId}/vehicles`]
  });

  const addMaintenanceMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', '/api/maintenance', data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/maintenance`] });
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/maintenance/due`] });
      setShowAddDialog(false);
    },
  });

  const updateMaintenanceMutation = useMutation({
    mutationFn: async ({ id, ...data }: any) => {
      const response = await apiRequest('PATCH', `/api/maintenance/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/maintenance`] });
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/maintenance/due`] });
    },
  });

  const form = useForm({
    resolver: zodResolver(insertMaintenanceItemSchema.extend({
      estimatedCost: insertMaintenanceItemSchema.shape.estimatedCost.optional()
    })),
    defaultValues: {
      tripId,
      vehicleId: vehicles[0]?.id || 1,
      type: "",
      name: "",
      category: "engine",
      intervalType: "both",
      intervalMiles: undefined,
      intervalMonths: undefined,
      lastServiceDate: "",
      lastServiceMileage: undefined,
      nextServiceDate: "",
      nextServiceMileage: undefined,
      status: "upcoming",
      priority: "medium",
      estimatedCost: undefined,
      notes: "",
      isRecurring: true
    }
  });

  const onSubmit = (data: any) => {
    const maintenanceData = {
      ...data,
      estimatedCost: data.estimatedCost ? Math.round(data.estimatedCost * 100) : null
    };
    addMaintenanceMutation.mutate(maintenanceData);
  };

  const markAsCompleted = (item: MaintenanceItem) => {
    updateMaintenanceMutation.mutate({
      id: item.id,
      status: 'completed',
      lastServiceDate: new Date().toISOString().split('T')[0],
      lastServiceMileage: item.nextServiceMileage
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'due': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'overdue': return 'bg-red-100 text-red-800 border-red-200';
      case 'upcoming': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'engine': return <Car className="h-4 w-4" />;
      case 'tires': return <Settings className="h-4 w-4" />;
      case 'brakes': return <AlertTriangle className="h-4 w-4" />;
      case 'electrical': return <Wrench className="h-4 w-4" />;
      default: return <Wrench className="h-4 w-4" />;
    }
  };

  const formatCurrency = (cents: number | null) => {
    if (!cents) return 'N/A';
    return `$${(cents / 100).toFixed(2)}`;
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading maintenance items...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header with due items alert */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">RV Maintenance</h2>
          <p className="text-gray-600">Track and schedule vehicle maintenance</p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button className="bg-forest hover:bg-forest/90 text-white">
              <Plus className="mr-2 h-4 w-4" />
              Add Maintenance Item
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Maintenance Item</DialogTitle>
              <DialogDescription>
                Schedule a new maintenance task for your RV
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Service Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Oil Change, Tire Rotation, etc." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="engine">Engine</SelectItem>
                          <SelectItem value="tires">Tires</SelectItem>
                          <SelectItem value="brakes">Brakes</SelectItem>
                          <SelectItem value="electrical">Electrical</SelectItem>
                          <SelectItem value="plumbing">Plumbing</SelectItem>
                          <SelectItem value="hvac">HVAC</SelectItem>
                          <SelectItem value="exterior">Exterior</SelectItem>
                          <SelectItem value="safety">Safety</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Priority</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="intervalMiles"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Interval (Miles)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="5000"
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="intervalMonths"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Interval (Months)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="6"
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="estimatedCost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Estimated Cost ($)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="150.00"
                          value={field.value || ""}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : null)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Special instructions or reminders..."
                          className="resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={addMaintenanceMutation.isPending}>
                    {addMaintenanceMutation.isPending ? 'Adding...' : 'Add Item'}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Due items alert */}
      {dueItems.length > 0 && (
        <Alert className="border-yellow-200 bg-yellow-50">
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800">
            You have {dueItems.length} maintenance item{dueItems.length > 1 ? 's' : ''} due or overdue. 
            Review and complete these items before your trip.
          </AlertDescription>
        </Alert>
      )}

      {/* Maintenance items */}
      <div className="grid gap-4">
        {maintenanceItems.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Wrench className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No maintenance items</h3>
              <p className="text-gray-600 mb-4">Add maintenance reminders to track your RV's service schedule</p>
              <Button onClick={() => setShowAddDialog(true)} variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Add First Item
              </Button>
            </CardContent>
          </Card>
        ) : (
          maintenanceItems.map((item: MaintenanceItem) => (
            <Card key={item.id} className={`${item.status === 'overdue' ? 'border-red-200' : item.status === 'due' ? 'border-yellow-200' : ''}`}>
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-gray-100">
                      {getCategoryIcon(item.category)}
                    </div>
                    <div>
                      <CardTitle className="text-lg">{item.name}</CardTitle>
                      <CardDescription className="capitalize">{item.category} • {item.type.replace('_', ' ')}</CardDescription>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Badge className={getPriorityColor(item.priority)}>{item.priority}</Badge>
                    <Badge className={getStatusColor(item.status)}>{item.status}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">Next Service:</span>
                    <span className="font-medium">{item.nextServiceDate || 'TBD'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Car className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">Mileage:</span>
                    <span className="font-medium">{item.nextServiceMileage?.toLocaleString() || 'N/A'} mi</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <DollarSign className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">Est. Cost:</span>
                    <span className="font-medium">{formatCurrency(item.estimatedCost)}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">Interval:</span>
                    <span className="font-medium">
                      {item.intervalMiles && item.intervalMonths 
                        ? `${item.intervalMiles?.toLocaleString()} mi / ${item.intervalMonths} mo`
                        : item.intervalMiles 
                        ? `${item.intervalMiles?.toLocaleString()} mi`
                        : item.intervalMonths
                        ? `${item.intervalMonths} mo`
                        : 'N/A'}
                    </span>
                  </div>
                </div>

                {item.notes && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-700">{item.notes}</p>
                  </div>
                )}

                {(item.status === 'due' || item.status === 'overdue') && (
                  <div className="flex justify-end">
                    <Button 
                      size="sm" 
                      onClick={() => markAsCompleted(item)}
                      disabled={updateMaintenanceMutation.isPending}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Mark Complete
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}