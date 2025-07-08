import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Plus, CheckCircle2, Circle, Package, Sparkles, Calendar, MapPin, 
  Thermometer, Sun, Car, Trash2, Edit, Check, X, ArrowRight 
} from "lucide-react";
import type { PackingList, PackingItem } from "@shared/schema";

interface PackingListWithItems extends PackingList {
  items: PackingItem[];
}

const CATEGORIES = [
  { id: "clothing", name: "Clothing", icon: "👕" },
  { id: "personal", name: "Personal Care", icon: "🧴" },
  { id: "electronics", name: "Electronics", icon: "🔌" },
  { id: "kitchen", name: "Kitchen", icon: "🍳" },
  { id: "outdoor", name: "Outdoor Gear", icon: "🏕️" },
  { id: "safety", name: "Safety", icon: "🚨" },
  { id: "tools", name: "Tools", icon: "🔧" },
];

const CLIMATE_ZONES = [
  { id: "desert", name: "Desert/Arid", description: "Hot days, cool nights, low humidity" },
  { id: "tropical", name: "Tropical/Humid", description: "Hot and humid year-round" },
  { id: "temperate", name: "Temperate", description: "Mild temperatures, seasonal variation" },
  { id: "mountain", name: "Mountain/Alpine", description: "Cool temperatures, potential snow" },
  { id: "coastal", name: "Coastal", description: "Moderate temps, ocean influence" },
  { id: "continental", name: "Continental", description: "Hot summers, cold winters" },
  { id: "northern", name: "Northern/Subarctic", description: "Cool summers, very cold winters" }
];

const RV_TYPES = ["motorhome", "travel-trailer", "fifth-wheel"];

export default function PackingListPage() {
  const [activeTab, setActiveTab] = useState("my-lists");
  const [showGenerator, setShowGenerator] = useState(false);
  const [showNewList, setShowNewList] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [generatorForm, setGeneratorForm] = useState({
    name: "",
    duration: 7,
    startDate: "",
    destinations: "",
    climateZones: [] as string[],
    tempRangeLow: 40,
    tempRangeHigh: 90,
    activities: "",
    rvType: "motorhome"
  });
  const [newListForm, setNewListForm] = useState({
    name: "",
    description: ""
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch packing lists
  const { data: packingLists = [], isLoading } = useQuery<PackingListWithItems[]>({
    queryKey: ["/api/packing-lists/demo-user"],
  });

  // Generate packing list mutation
  const generateListMutation = useMutation({
    mutationFn: async (params: any) => {
      const requestData = {
        ...params,
        userId: "demo-user",
        destinations: params.destinations.split(",").map((d: string) => d.trim()).filter(Boolean),
        activities: params.activities.split(",").map((a: string) => a.trim()).filter(Boolean),
      };
      const response = await apiRequest("POST", "/api/packing-lists/generate", requestData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/packing-lists/demo-user"] });
      setShowGenerator(false);
      setGeneratorForm({
        name: "",
        duration: 7,
        startDate: "",
        destinations: "",
        climateZones: [] as string[],
        tempRangeLow: 40,
        tempRangeHigh: 90,
        activities: "",
        rvType: "motorhome"
      });
      toast({
        title: "Packing List Generated!",
        description: "Your smart packing list has been created based on your trip details.",
      });
    },
    onError: (error: any) => {
      console.error("Packing list generation error:", error);
      toast({
        title: "Generation Failed",
        description: error?.message || "Failed to generate packing list. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Create manual list mutation
  const createListMutation = useMutation({
    mutationFn: async (listData: any) => {
      return apiRequest("/api/packing-lists", {
        method: "POST",
        body: {
          ...listData,
          userId: "demo-user",
          isGenerated: false,
          isTemplate: false,
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/packing-lists/demo-user"] });
      setShowNewList(false);
      setNewListForm({ name: "", description: "" });
      toast({
        title: "Packing List Created!",
        description: "Your new packing list has been created.",
      });
    },
    onError: () => {
      toast({
        title: "Creation Failed",
        description: "Failed to create packing list. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Toggle item packed status
  const toggleItemMutation = useMutation({
    mutationFn: async ({ itemId, packed }: { itemId: number; packed: boolean }) => {
      const response = await apiRequest("PATCH", `/api/packing-items/${itemId}`, { packed });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/packing-lists/demo-user"] });
    },
  });

  const handleGenerateList = () => {
    const destinations = generatorForm.destinations.split(",").map((d: string) => d.trim()).filter(Boolean);
    
    if (!generatorForm.name || !generatorForm.destinations.trim() || !generatorForm.duration || destinations.length === 0) {
      toast({
        title: "Missing Information",
        description: "Please provide a name, duration, and at least one destination.",
        variant: "destructive",
      });
      return;
    }
    generateListMutation.mutate(generatorForm);
  };

  const handleCreateManualList = () => {
    if (!newListForm.name) {
      toast({
        title: "Missing Information",
        description: "Please provide a name for your packing list.",
        variant: "destructive",
      });
      return;
    }
    createListMutation.mutate(newListForm);
  };

  const getFilteredItems = (items: PackingItem[]) => {
    if (selectedCategory === "all") return items;
    return items.filter(item => item.category === selectedCategory);
  };

  const getCompletionStats = (items: PackingItem[]) => {
    const packed = items.filter(item => item.packed).length;
    const total = items.length;
    const percentage = total > 0 ? Math.round((packed / total) * 100) : 0;
    return { packed, total, percentage };
  };

  if (isLoading) {
    return (
      <div className="unified-tab-content">
        <div className="container mx-auto p-6">
          <div className="text-center py-12">
            <Package className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <p className="text-gray-500">Loading packing lists...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="unified-tab-content">
      <div className="unified-tab-header">
        <h2 className="unified-tab-title">Smart Packing Lists</h2>
        <p className="unified-tab-description">
          AI-powered packing list generation based on your trip details, destinations, and activities
        </p>
      </div>
      
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          
          <div className="flex gap-3">
            <Dialog open={showNewList} onOpenChange={setShowNewList}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Manual List
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Manual Packing List</DialogTitle>
                  <DialogDescription>
                    Create a custom packing list that you can build from scratch.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">List Name</Label>
                    <Input
                      id="name"
                      value={newListForm.name}
                      onChange={(e) => setNewListForm(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., Weekend Getaway Essentials"
                    />
                  </div>
                  <div>
                    <Label htmlFor="description">Description (Optional)</Label>
                    <Textarea
                      id="description"
                      value={newListForm.description}
                      onChange={(e) => setNewListForm(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Brief description of this packing list..."
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowNewList(false)}>Cancel</Button>
                  <Button onClick={handleCreateManualList} disabled={createListMutation.isPending}>
                    {createListMutation.isPending ? "Creating..." : "Create List"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={showGenerator} onOpenChange={setShowGenerator}>
              <DialogTrigger asChild>
                <Button>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Smart List
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Generate Smart Packing List</DialogTitle>
                  <DialogDescription className="text-sm">
                    Perfect for extended RV trips! Tell us about your journey and we'll create a personalized packing list that accounts for multiple seasons, climate zones, and temperature ranges you'll encounter.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="col-span-full">
                    <Label htmlFor="gen-name">List Name</Label>
                    <Input
                      id="gen-name"
                      value={generatorForm.name}
                      onChange={(e) => setGeneratorForm(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., Yellowstone Summer Adventure"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="duration">Trip Duration (days)</Label>
                    <Input
                      id="duration"
                      type="number"
                      min="1"
                      max="365"
                      value={generatorForm.duration || ''}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === '') {
                          setGeneratorForm(prev => ({ ...prev, duration: 0 }));
                        } else {
                          const numValue = parseInt(value);
                          if (!isNaN(numValue) && numValue > 0) {
                            setGeneratorForm(prev => ({ ...prev, duration: numValue }));
                          }
                        }
                      }}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="rv-type">RV Type</Label>
                    <Select value={generatorForm.rvType} onValueChange={(value) => setGeneratorForm(prev => ({ ...prev, rvType: value }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {RV_TYPES.map(type => (
                          <SelectItem key={type} value={type}>
                            {type.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="start-date">Trip Start Date</Label>
                    <Input
                      id="start-date"
                      type="date"
                      value={generatorForm.startDate}
                      onChange={(e) => setGeneratorForm(prev => ({ ...prev, startDate: e.target.value }))}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="temp-range">Temperature Range (°F)</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="0"
                        max="120"
                        value={generatorForm.tempRangeLow}
                        onChange={(e) => setGeneratorForm(prev => ({ ...prev, tempRangeLow: parseInt(e.target.value) || 0 }))}
                        placeholder="Low"
                      />
                      <span className="text-muted-foreground">to</span>
                      <Input
                        type="number"
                        min="0"
                        max="120"
                        value={generatorForm.tempRangeHigh}
                        onChange={(e) => setGeneratorForm(prev => ({ ...prev, tempRangeHigh: parseInt(e.target.value) || 100 }))}
                        placeholder="High"
                      />
                    </div>
                  </div>
                  
                  <div className="col-span-full">
                    <Label htmlFor="climate-zones">Climate Zones You'll Travel Through</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                      {CLIMATE_ZONES.map((zone) => (
                        <label key={zone.id} className="flex items-center space-x-2 text-sm">
                          <Checkbox
                            checked={generatorForm.climateZones.includes(zone.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setGeneratorForm(prev => ({
                                  ...prev,
                                  climateZones: [...prev.climateZones, zone.id]
                                }));
                              } else {
                                setGeneratorForm(prev => ({
                                  ...prev,
                                  climateZones: prev.climateZones.filter(z => z !== zone.id)
                                }));
                              }
                            }}
                          />
                          <span>{zone.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  
                  <div className="col-span-full">
                    <Label htmlFor="destinations">Destinations (comma-separated)</Label>
                    <Input
                      id="destinations"
                      value={generatorForm.destinations}
                      onChange={(e) => setGeneratorForm(prev => ({ ...prev, destinations: e.target.value }))}
                      placeholder="e.g., Fort Myers FL, Yellowstone WY, Newport OR, Moab UT"
                    />
                  </div>
                  
                  <div className="col-span-full">
                    <Label htmlFor="activities">Planned Activities (comma-separated)</Label>
                    <Input
                      id="activities"
                      value={generatorForm.activities}
                      onChange={(e) => setGeneratorForm(prev => ({ ...prev, activities: e.target.value }))}
                      placeholder="e.g., hiking, fishing, photography, camping"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowGenerator(false)}>Cancel</Button>
                  <Button onClick={handleGenerateList} disabled={generateListMutation.isPending}>
                    {generateListMutation.isPending ? "Generating..." : "Generate List"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {packingLists.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Package className="mx-auto h-16 w-16 text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Packing Lists Yet</h3>
              <p className="text-muted-foreground mb-6">
                Create your first smart packing list using our AI-powered generator or start with a manual list.
              </p>
              <div className="flex justify-center gap-3">
                <Button onClick={() => setShowGenerator(true)}>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Smart List
                </Button>
                <Button variant="outline" onClick={() => setShowNewList(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Manual List
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {packingLists.map((list: PackingListWithItems) => {
              const stats = getCompletionStats(list.items || []);
              return (
                <Card key={list.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {list.name}
                          {list.isGenerated && (
                            <Badge variant="secondary" className="text-xs">
                              <Sparkles className="w-3 h-3 mr-1" />
                              AI Generated
                            </Badge>
                          )}
                        </CardTitle>
                        <CardDescription>{list.description}</CardDescription>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          {list.duration && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {list.duration} days
                            </span>
                          )}
                          {list.destinations && list.destinations.length > 0 && (
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {list.destinations.slice(0, 2).join(", ")}
                              {list.destinations.length > 2 && ` +${list.destinations.length - 2} more`}
                            </span>
                          )}
                          {list.climate && (
                            <span className="flex items-center gap-1">
                              <Thermometer className="w-4 h-4" />
                              {list.climate}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-green-600">{stats.percentage}%</div>
                        <div className="text-sm text-muted-foreground">
                          {stats.packed} of {stats.total} packed
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Button
                          size="sm"
                          variant={selectedCategory === "all" ? "default" : "outline"}
                          onClick={() => setSelectedCategory("all")}
                        >
                          All Items ({list.items?.length || 0})
                        </Button>
                        {CATEGORIES.map(category => {
                          const count = list.items?.filter(item => item.category === category.id).length || 0;
                          if (count === 0) return null;
                          return (
                            <Button
                              key={category.id}
                              size="sm"
                              variant={selectedCategory === category.id ? "default" : "outline"}
                              onClick={() => setSelectedCategory(category.id)}
                            >
                              {category.icon} {category.name} ({count})
                            </Button>
                          );
                        })}
                      </div>
                      
                      <Separator />
                      
                      <div className="grid gap-2">
                        {getFilteredItems(list.items || []).map((item: PackingItem) => (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between p-3 rounded-lg border ${
                              item.packed ? "bg-green-50 border-green-200" : "bg-white"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => toggleItemMutation.mutate({ itemId: item.id, packed: !item.packed })}
                                className="flex-shrink-0"
                              >
                                {item.packed ? (
                                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                                ) : (
                                  <Circle className="w-5 h-5 text-gray-400" />
                                )}
                              </button>
                              <div>
                                <div className={`font-medium ${item.packed ? "line-through text-gray-500" : ""}`}>
                                  {item.item}
                                  {item.quantity > 1 && (
                                    <span className="ml-2 text-sm text-muted-foreground">
                                      x{item.quantity}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                  {item.essential && (
                                    <Badge variant="destructive" className="text-xs">Essential</Badge>
                                  )}
                                  {item.weatherDependent && (
                                    <Badge variant="outline" className="text-xs">
                                      <Sun className="w-3 h-3 mr-1" />
                                      Weather
                                    </Badge>
                                  )}
                                  {item.activitySpecific && (
                                    <Badge variant="outline" className="text-xs">
                                      {item.activitySpecific}
                                    </Badge>
                                  )}
                                  {item.priority === 1 && (
                                    <Badge variant="secondary" className="text-xs">High Priority</Badge>
                                  )}
                                </div>
                                {item.notes && (
                                  <p className="text-xs text-muted-foreground mt-1">{item.notes}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}