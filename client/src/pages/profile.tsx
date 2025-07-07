import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { User, Edit2, Save, X, MapPin, Calendar, Truck, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import SharedHeader from "@/components/shared-header";
import type { UserProfile, InsertUserProfile } from "@shared/schema";

const RV_TYPES = [
  "Class A Motorhome",
  "Class B Motorhome", 
  "Class C Motorhome",
  "Travel Trailer",
  "Fifth Wheel",
  "Toy Hauler",
  "Pop-up Camper",
  "Truck Camper"
];

const EXPERIENCE_LEVELS = [
  "Beginner (0-1 years)",
  "Intermediate (2-5 years)",
  "Advanced (6-10 years)",
  "Expert (10+ years)"
];

const TRIP_STYLES = [
  "Adventure & Outdoor Activities",
  "Relaxation & Scenic Drives",
  "Historical & Cultural Sites",
  "Family-Friendly Activities",
  "Off-grid & Boondocking",
  "Luxury Resorts & Amenities"
];

export default function ProfilePage() {
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState<Partial<InsertUserProfile>>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ["/api/profile/demo-user"],
    enabled: true
  });

  const createMutation = useMutation({
    mutationFn: (data: InsertUserProfile) => apiRequest("/api/profile", {
      method: "POST",
      body: data
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile/demo-user"] });
      setIsEditing(false);
      toast({
        title: "Profile created successfully",
        description: "Your profile information has been saved."
      });
    },
    onError: () => {
      toast({
        title: "Error creating profile",
        description: "Please try again.",
        variant: "destructive"
      });
    }
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<InsertUserProfile>) => apiRequest("/api/profile/demo-user", {
      method: "PATCH",
      body: data
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile/demo-user"] });
      setIsEditing(false);
      toast({
        title: "Profile updated successfully",
        description: "Your changes have been saved."
      });
    },
    onError: () => {
      toast({
        title: "Error updating profile",
        description: "Please try again.",
        variant: "destructive"
      });
    }
  });

  useEffect(() => {
    if (profile && !isEditing) {
      setProfileData(profile);
    }
  }, [profile, isEditing]);

  const handleEdit = () => {
    setProfileData(profile || {
      userId: "demo-user",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      location: "",
      bio: "",
      rvType: "",
      experienceLevel: "",
      preferredTripStyle: "",
      maxTripLength: null,
      budgetRange: "",
      petFriendly: false,
      accessibilityNeeds: "",
      emergencyContact: "",
      emergencyPhone: "",
      newsletter: false
    });
    setIsEditing(true);
  };

  const handleSave = () => {
    if (!profile) {
      // Create new profile
      createMutation.mutate(profileData as InsertUserProfile);
    } else {
      // Update existing profile
      updateMutation.mutate(profileData);
    }
  };

  const handleCancel = () => {
    setProfileData(profile || {});
    setIsEditing(false);
  };

  const updateField = (field: keyof InsertUserProfile, value: any) => {
    setProfileData(prev => ({ ...prev, [field]: value }));
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
            <div className="lg:col-span-2">
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <SharedHeader />
      <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">My Profile</h1>
          <p className="text-muted-foreground">Manage your personal information and RV preferences</p>
        </div>
        
        {!isEditing ? (
          <Button onClick={handleEdit} className="flex items-center gap-2">
            <Edit2 className="h-4 w-4" />
            Edit Profile
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleCancel}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button 
              onClick={handleSave} 
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              <Save className="h-4 w-4 mr-2" />
              {createMutation.isPending || updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Summary Card */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader className="text-center">
              <Avatar className="h-24 w-24 mx-auto mb-4">
                <AvatarImage src={profile?.profileImageUrl || undefined} />
                <AvatarFallback className="text-2xl">
                  {profile?.firstName?.[0] || "U"}{profile?.lastName?.[0] || ""}
                </AvatarFallback>
              </Avatar>
              <CardTitle>
                {profile?.firstName || "User"} {profile?.lastName || ""}
              </CardTitle>
              <p className="text-muted-foreground">{profile?.email || "No email provided"}</p>
            </CardHeader>
            <CardContent className="space-y-4">
              {profile?.location && (
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  {profile.location}
                </div>
              )}
              {profile?.rvType && (
                <div className="flex items-center gap-2 text-sm">
                  <Truck className="h-4 w-4 text-muted-foreground" />
                  {profile.rvType}
                </div>
              )}
              {profile?.experienceLevel && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  {profile.experienceLevel}
                </div>
              )}
              {profile?.bio && (
                <div className="text-sm text-muted-foreground">
                  <p>"{profile.bio}"</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Profile Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  {isEditing ? (
                    <Input
                      id="firstName"
                      value={profileData.firstName || ""}
                      onChange={(e) => updateField("firstName", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{profile?.firstName || "Not provided"}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name</Label>
                  {isEditing ? (
                    <Input
                      id="lastName"
                      value={profileData.lastName || ""}
                      onChange={(e) => updateField("lastName", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{profile?.lastName || "Not provided"}</p>
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  {isEditing ? (
                    <Input
                      id="email"
                      type="email"
                      value={profileData.email || ""}
                      onChange={(e) => updateField("email", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{profile?.email || "Not provided"}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  {isEditing ? (
                    <Input
                      id="phone"
                      type="tel"
                      value={profileData.phone || ""}
                      onChange={(e) => updateField("phone", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{profile?.phone || "Not provided"}</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="location">Location</Label>
                {isEditing ? (
                  <Input
                    id="location"
                    value={profileData.location || ""}
                    onChange={(e) => updateField("location", e.target.value)}
                    placeholder="City, State"
                  />
                ) : (
                  <p className="text-sm py-2">{profile?.location || "Not provided"}</p>
                )}
              </div>

              <div>
                <Label htmlFor="bio">Bio</Label>
                {isEditing ? (
                  <Textarea
                    id="bio"
                    value={profileData.bio || ""}
                    onChange={(e) => updateField("bio", e.target.value)}
                    placeholder="Tell us about yourself and your RV adventures..."
                    rows={3}
                  />
                ) : (
                  <p className="text-sm py-2">{profile?.bio || "Not provided"}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* RV Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Home className="h-5 w-5" />
                RV Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="rvType">RV Type</Label>
                  {isEditing ? (
                    <Select
                      value={profileData.rvType || ""}
                      onValueChange={(value) => updateField("rvType", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select RV type" />
                      </SelectTrigger>
                      <SelectContent>
                        {RV_TYPES.map(type => (
                          <SelectItem key={type} value={type}>{type}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm py-2">{profile?.rvType || "Not specified"}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="experienceLevel">Experience Level</Label>
                  {isEditing ? (
                    <Select
                      value={profileData.experienceLevel || ""}
                      onValueChange={(value) => updateField("experienceLevel", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select experience level" />
                      </SelectTrigger>
                      <SelectContent>
                        {EXPERIENCE_LEVELS.map(level => (
                          <SelectItem key={level} value={level}>{level}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm py-2">{profile?.experienceLevel || "Not specified"}</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="preferredTripStyle">Preferred Trip Style</Label>
                {isEditing ? (
                  <Select
                    value={profileData.preferredTripStyle || ""}
                    onValueChange={(value) => updateField("preferredTripStyle", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select trip style" />
                    </SelectTrigger>
                    <SelectContent>
                      {TRIP_STYLES.map(style => (
                        <SelectItem key={style} value={style}>{style}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-sm py-2">{profile?.preferredTripStyle || "Not specified"}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="maxTripLength">Max Trip Length (days)</Label>
                  {isEditing ? (
                    <Input
                      id="maxTripLength"
                      type="number"
                      value={profileData.maxTripLength || ""}
                      onChange={(e) => updateField("maxTripLength", parseInt(e.target.value) || null)}
                    />
                  ) : (
                    <p className="text-sm py-2">{profile?.maxTripLength ? `${profile.maxTripLength} days` : "No limit"}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="budgetRange">Budget Range</Label>
                  {isEditing ? (
                    <Select
                      value={profileData.budgetRange || ""}
                      onValueChange={(value) => updateField("budgetRange", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select budget range" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="$0-$1000">$0 - $1,000</SelectItem>
                        <SelectItem value="$1000-$3000">$1,000 - $3,000</SelectItem>
                        <SelectItem value="$3000-$5000">$3,000 - $5,000</SelectItem>
                        <SelectItem value="$5000+">$5,000+</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm py-2">{profile?.budgetRange || "Not specified"}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {isEditing ? (
                  <Checkbox
                    id="petFriendly"
                    checked={profileData.petFriendly || false}
                    onCheckedChange={(checked) => updateField("petFriendly", checked)}
                  />
                ) : (
                  <div className="w-4 h-4 border rounded flex items-center justify-center">
                    {profile?.petFriendly && <div className="w-2 h-2 bg-primary rounded"></div>}
                  </div>
                )}
                <Label htmlFor="petFriendly">I travel with pets</Label>
              </div>
            </CardContent>
          </Card>

          {/* Emergency & Preferences */}
          <Card>
            <CardHeader>
              <CardTitle>Emergency Contact & Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="emergencyContact">Emergency Contact</Label>
                  {isEditing ? (
                    <Input
                      id="emergencyContact"
                      value={profileData.emergencyContact || ""}
                      onChange={(e) => updateField("emergencyContact", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{profile?.emergencyContact || "Not provided"}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="emergencyPhone">Emergency Phone</Label>
                  {isEditing ? (
                    <Input
                      id="emergencyPhone"
                      type="tel"
                      value={profileData.emergencyPhone || ""}
                      onChange={(e) => updateField("emergencyPhone", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{profile?.emergencyPhone || "Not provided"}</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="accessibilityNeeds">Accessibility Needs</Label>
                {isEditing ? (
                  <Textarea
                    id="accessibilityNeeds"
                    value={profileData.accessibilityNeeds || ""}
                    onChange={(e) => updateField("accessibilityNeeds", e.target.value)}
                    placeholder="Any special accessibility requirements..."
                    rows={2}
                  />
                ) : (
                  <p className="text-sm py-2">{profile?.accessibilityNeeds || "None specified"}</p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                {isEditing ? (
                  <Checkbox
                    id="newsletter"
                    checked={profileData.newsletter || false}
                    onCheckedChange={(checked) => updateField("newsletter", checked)}
                  />
                ) : (
                  <div className="w-4 h-4 border rounded flex items-center justify-center">
                    {profile?.newsletter && <div className="w-2 h-2 bg-primary rounded"></div>}
                  </div>
                )}
                <Label htmlFor="newsletter">Subscribe to newsletter and updates</Label>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
    </div>
  );
}