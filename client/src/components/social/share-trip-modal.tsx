import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Copy, Share2, Link2, Users, Eye, Edit, MessageSquare, ThumbsUp, Calendar } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Trip } from "@shared/schema";

interface ShareTripModalProps {
  trip: Trip;
  children: React.ReactNode;
}

export default function ShareTripModal({ trip, children }: ShareTripModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [shareType, setShareType] = useState<"view" | "collaborate" | "fork">("view");
  const [isPublic, setIsPublic] = useState(false);
  const [allowComments, setAllowComments] = useState(true);
  const [allowSuggestions, setAllowSuggestions] = useState(true);
  const [expiresIn, setExpiresIn] = useState<string>("never");
  const [shareCode, setShareCode] = useState<string>("");
  const [shareUrl, setShareUrl] = useState<string>("");

  const createShareMutation = useMutation({
    mutationFn: async () => {
      let expiresAt = null;
      if (expiresIn !== "never") {
        const days = parseInt(expiresIn);
        expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
      }

      const shareData = {
        tripId: trip.id,
        shareType,
        isPublic,
        allowComments,
        allowSuggestions,
        expiresAt,
        createdBy: "current-user", // This would come from auth context
      };

      const response = await apiRequest('POST', '/api/trips/share', shareData);
      return await response.json();
    },
    onSuccess: (data) => {
      setShareCode(data.shareCode);
      setShareUrl(`${window.location.origin}/shared/${data.shareCode}`);
      toast({
        title: "Trip Shared Successfully",
        description: "Your trip share link has been created.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create share link. Please try again.",
        variant: "destructive",
      });
    },
  });

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: "Share link copied to clipboard.",
      });
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard.",
        variant: "destructive",
      });
    }
  };

  const getShareTypeIcon = (type: string) => {
    switch (type) {
      case "view": return <Eye className="w-4 h-4" />;
      case "collaborate": return <Edit className="w-4 h-4" />;
      case "fork": return <Users className="w-4 h-4" />;
      default: return <Eye className="w-4 h-4" />;
    }
  };

  const getShareTypeDescription = (type: string) => {
    switch (type) {
      case "view": return "Others can view your trip details but cannot make changes";
      case "collaborate": return "Others can view and suggest changes to your trip";
      case "fork": return "Others can copy your trip and create their own version";
      default: return "";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Share Trip: {trip.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Share Type Selection */}
          <div>
            <Label className="text-sm font-medium">Share Type</Label>
            <div className="grid grid-cols-1 gap-2 mt-2">
              {[
                { value: "view", label: "View Only", icon: Eye },
                { value: "collaborate", label: "Collaborate", icon: Edit },
                { value: "fork", label: "Fork Trip", icon: Users },
              ].map((option) => (
                <button
                  key={option.value}
                  onClick={() => setShareType(option.value as any)}
                  className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-colors ${
                    shareType === option.value
                      ? "border-forest bg-forest/5 text-forest"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <option.icon className="w-4 h-4" />
                  <div>
                    <div className="font-medium">{option.label}</div>
                    <div className="text-xs text-gray-500">
                      {getShareTypeDescription(option.value)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <Separator />

          {/* Privacy Settings */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">Public Trip</Label>
                <p className="text-xs text-gray-500">Make this trip discoverable in the community</p>
              </div>
              <Switch checked={isPublic} onCheckedChange={setIsPublic} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">Allow Comments</Label>
                <p className="text-xs text-gray-500">Let others comment on your trip</p>
              </div>
              <Switch checked={allowComments} onCheckedChange={setAllowComments} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">Allow Suggestions</Label>
                <p className="text-xs text-gray-500">Let others suggest improvements</p>
              </div>
              <Switch checked={allowSuggestions} onCheckedChange={setAllowSuggestions} />
            </div>
          </div>

          <Separator />

          {/* Expiration */}
          <div>
            <Label className="text-sm font-medium">Link Expires</Label>
            <Select value={expiresIn} onValueChange={setExpiresIn}>
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="never">Never</SelectItem>
                <SelectItem value="7">7 days</SelectItem>
                <SelectItem value="30">30 days</SelectItem>
                <SelectItem value="90">90 days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Share URL Display */}
          {shareUrl && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">Share Link</Label>
              <div className="flex gap-2">
                <Input value={shareUrl} readOnly className="flex-1" />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(shareUrl)}
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Link2 className="w-3 h-3" />
                Share Code: {shareCode}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            {!shareUrl ? (
              <Button
                onClick={() => createShareMutation.mutate()}
                disabled={createShareMutation.isPending}
                className="flex-1 bg-forest hover:bg-forest/90 text-white"
              >
                {createShareMutation.isPending ? "Creating..." : "Create Share Link"}
              </Button>
            ) : (
              <Button
                onClick={() => copyToClipboard(shareUrl)}
                className="flex-1 bg-forest hover:bg-forest/90 text-white"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy Link
              </Button>
            )}
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Done
            </Button>
          </div>

          {/* Trip Preview */}
          <Alert>
            <Calendar className="h-4 w-4" />
            <AlertDescription>
              <div className="text-sm">
                <div className="font-medium">{trip.name}</div>
                <div className="text-gray-500">
                  {new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}
                </div>
                {trip.description && (
                  <div className="text-gray-600 mt-1">{trip.description}</div>
                )}
              </div>
            </AlertDescription>
          </Alert>
        </div>
      </DialogContent>
    </Dialog>
  );
}