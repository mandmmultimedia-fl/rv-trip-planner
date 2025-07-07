import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, MapPin, Edit2, Trash2, Star, Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import SharedHeader from "@/components/shared-header";
import type { SavedPlace, InsertSavedPlace } from "@shared/schema";

const PLACE_CATEGORIES = [
  "Campground",
  "RV Park",
  "National Park",
  "State Park",
  "Attraction",
  "Restaurant",
  "Gas Station",
  "Dump Station",
  "Repair Shop",
  "Store",
  "Other"
];

export default function SavedPlacesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingPlace, setEditingPlace] = useState<SavedPlace | null>(null);
  const [newPlace, setNewPlace] = useState<Partial<InsertSavedPlace>>({
    name: "",
    address: "",
    category: "Campground",
    notes: "",
    latitude: 0,
    longitude: 0,
    userId: "demo-user"
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: savedPlaces, isLoading } = useQuery({
    queryKey: ["/api/saved-places/demo-user", { category: selectedCategory === "all" ? undefined : selectedCategory }],
    enabled: true
  });

  const createMutation = useMutation({
    mutationFn: (placeData: InsertSavedPlace) => apiRequest("/api/saved-places", {
      method: "POST",
      body: placeData
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-places/demo-user"] });
      setIsAddDialogOpen(false);
      setNewPlace({
        name: "",
        address: "",
        category: "Campground",
        notes: "",
        latitude: 0,
        longitude: 0,
        userId: "demo-user"
      });
      toast({
        title: "Place saved successfully",
        description: "Your place has been added to your saved places."
      });
    },
    onError: () => {
      toast({
        title: "Error saving place",
        description: "Please try again.",
        variant: "destructive"
      });
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: number } & Partial<InsertSavedPlace>) => 
      apiRequest(`/api/saved-places/${id}`, {
        method: "PATCH",
        body: data
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-places/demo-user"] });
      setEditingPlace(null);
      toast({
        title: "Place updated successfully",
        description: "Your changes have been saved."
      });
    },
    onError: () => {
      toast({
        title: "Error updating place",
        description: "Please try again.",
        variant: "destructive"
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/saved-places/${id}`, {
      method: "DELETE"
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-places/demo-user"] });
      toast({
        title: "Place deleted",
        description: "The place has been removed from your saved places."
      });
    },
    onError: () => {
      toast({
        title: "Error deleting place",
        description: "Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleSavePlace = () => {
    if (!newPlace.name || !newPlace.address) {
      toast({
        title: "Missing information",
        description: "Please fill in the name and address.",
        variant: "destructive"
      });
      return;
    }

    createMutation.mutate(newPlace as InsertSavedPlace);
  };

  const handleUpdatePlace = () => {
    if (!editingPlace) return;
    
    updateMutation.mutate({
      id: editingPlace.id,
      ...editingPlace
    });
  };

  const handleDeletePlace = (id: number) => {
    if (confirm("Are you sure you want to delete this saved place?")) {
      deleteMutation.mutate(id);
    }
  };

  const filteredPlaces = savedPlaces?.filter((place: SavedPlace) => {
    const matchesSearch = place.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         place.address.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || place.category === selectedCategory;
    return matchesSearch && matchesCategory;
  }) || [];

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      "Campground": "bg-green-100 text-green-800",
      "RV Park": "bg-blue-100 text-blue-800",
      "National Park": "bg-emerald-100 text-emerald-800",
      "State Park": "bg-teal-100 text-teal-800",
      "Attraction": "bg-purple-100 text-purple-800",
      "Restaurant": "bg-orange-100 text-orange-800",
      "Gas Station": "bg-yellow-100 text-yellow-800",
      "Dump Station": "bg-gray-100 text-gray-800",
      "Repair Shop": "bg-red-100 text-red-800",
      "Store": "bg-pink-100 text-pink-800",
      "Other": "bg-slate-100 text-slate-800"
    };
    return colors[category] || "bg-slate-100 text-slate-800";
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <SharedHeader />
      <div className="container mx-auto p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Saved Places</h1>
          <p className="text-muted-foreground">Manage your favorite RV destinations and important locations</p>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Place
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add New Place</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={newPlace.name}
                  onChange={(e) => setNewPlace({...newPlace, name: e.target.value})}
                  placeholder="Enter place name"
                />
              </div>
              <div>
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={newPlace.address}
                  onChange={(e) => setNewPlace({...newPlace, address: e.target.value})}
                  placeholder="Enter address"
                />
              </div>
              <div>
                <Label htmlFor="category">Category</Label>
                <Select
                  value={newPlace.category}
                  onValueChange={(value) => setNewPlace({...newPlace, category: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PLACE_CATEGORIES.map(category => (
                      <SelectItem key={category} value={category}>{category}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={newPlace.notes}
                  onChange={(e) => setNewPlace({...newPlace, notes: e.target.value})}
                  placeholder="Add any notes or special information"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="latitude">Latitude</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="any"
                    value={newPlace.latitude}
                    onChange={(e) => setNewPlace({...newPlace, latitude: parseFloat(e.target.value)})}
                    placeholder="0.0"
                  />
                </div>
                <div>
                  <Label htmlFor="longitude">Longitude</Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="any"
                    value={newPlace.longitude}
                    onChange={(e) => setNewPlace({...newPlace, longitude: parseFloat(e.target.value)})}
                    placeholder="0.0"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSavePlace} disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Saving..." : "Save Place"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search places..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Filter by category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {PLACE_CATEGORIES.map(category => (
              <SelectItem key={category} value={category}>{category}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Places Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-3 bg-gray-200 rounded w-full mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredPlaces.length === 0 ? (
        <div className="text-center py-12">
          <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No saved places found</h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm || selectedCategory !== "all" 
              ? "Try adjusting your search or filter criteria" 
              : "Start by adding your first saved place"}
          </p>
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Your First Place
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlaces.map((place: SavedPlace) => (
            <Card key={place.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{place.name}</CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">{place.address}</span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingPlace(place)}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeletePlace(place.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Badge className={getCategoryColor(place.category)}>
                  {place.category}
                </Badge>
                {place.notes && (
                  <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                    {place.notes}
                  </p>
                )}
                <div className="text-xs text-muted-foreground mt-2">
                  {place.latitude}, {place.longitude}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Dialog */}
      {editingPlace && (
        <Dialog open={true} onOpenChange={() => setEditingPlace(null)}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Edit Place</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editingPlace.name}
                  onChange={(e) => setEditingPlace({...editingPlace, name: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="edit-address">Address</Label>
                <Input
                  id="edit-address"
                  value={editingPlace.address}
                  onChange={(e) => setEditingPlace({...editingPlace, address: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="edit-category">Category</Label>
                <Select
                  value={editingPlace.category}
                  onValueChange={(value) => setEditingPlace({...editingPlace, category: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PLACE_CATEGORIES.map(category => (
                      <SelectItem key={category} value={category}>{category}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea
                  id="edit-notes"
                  value={editingPlace.notes || ""}
                  onChange={(e) => setEditingPlace({...editingPlace, notes: e.target.value})}
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-latitude">Latitude</Label>
                  <Input
                    id="edit-latitude"
                    type="number"
                    step="any"
                    value={editingPlace.latitude}
                    onChange={(e) => setEditingPlace({...editingPlace, latitude: parseFloat(e.target.value)})}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-longitude">Longitude</Label>
                  <Input
                    id="edit-longitude"
                    type="number"
                    step="any"
                    value={editingPlace.longitude}
                    onChange={(e) => setEditingPlace({...editingPlace, longitude: parseFloat(e.target.value)})}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingPlace(null)}>
                  Cancel
                </Button>
                <Button onClick={handleUpdatePlace} disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? "Updating..." : "Update Place"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
      </div>
    </div>
  );
}