import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { 
  MessageCircle, 
  Heart, 
  Share2, 
  Users, 
  MapPin, 
  Calendar,
  Search,
  Plus,
  TrendingUp,
  Filter
} from 'lucide-react';

interface CommunityPost {
  id: number;
  title: string;
  content: string;
  postType: 'recommendation' | 'question' | 'experience' | 'tip';
  userId: string;
  author: {
    id: string;
    firstName: string;
    lastName: string;
    profileImageUrl?: string;
    experienceLevel: 'beginner' | 'intermediate' | 'expert';
  };
  location?: string;
  tags: string[];
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  isLiked: boolean;
  createdAt: string;
  tripId?: number;
}

interface TripShare {
  id: number;
  tripId: number;
  shareCode: string;
  permissions: 'view' | 'edit' | 'admin';
  description: string;
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  trip: {
    id: number;
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    location: string;
  };
}

export default function CommunityTab() {
  const [activeTab, setActiveTab] = useState('feed');
  const [newPostType, setNewPostType] = useState<'recommendation' | 'question' | 'experience' | 'tip'>('recommendation');
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostLocation, setNewPostLocation] = useState('');
  const [newPostTags, setNewPostTags] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [shareDescription, setShareDescription] = useState('');
  const [sharePermissions, setSharePermissions] = useState<'view' | 'edit' | 'admin'>('view');
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch community posts
  const { data: communityPosts = [], isLoading: postsLoading } = useQuery({
    queryKey: ['/api/community/posts', filterType, searchQuery],
    queryFn: () => apiRequest(`/api/community/posts?type=${filterType}&search=${searchQuery}`),
  });

  // Fetch user's trip shares
  const { data: myShares = [], isLoading: sharesLoading } = useQuery({
    queryKey: ['/api/trip-shares/user', 'current-user'],
    queryFn: () => apiRequest('/api/trip-shares/user/current-user'),
  });

  // Fetch trending posts
  const { data: trendingPosts = [], isLoading: trendingLoading } = useQuery({
    queryKey: ['/api/community/trending'],
    queryFn: () => apiRequest('/api/community/trending'),
  });

  // Create post mutation
  const createPostMutation = useMutation({
    mutationFn: async (postData: any) => {
      return await apiRequest('/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(postData)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      setNewPostTitle('');
      setNewPostContent('');
      setNewPostLocation('');
      setNewPostTags('');
      toast({
        title: "Success",
        description: "Post created successfully!",
        variant: "default",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create post. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Create trip share mutation
  const createTripShareMutation = useMutation({
    mutationFn: async (shareData: any) => {
      return await apiRequest(`/api/trips/${shareData.tripId}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shareData)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trip-shares/user'] });
      setShareDescription('');
      setSharePermissions('view');
      toast({
        title: "Success",
        description: "Trip shared successfully!",
        variant: "default",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to share trip. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Like post mutation
  const likePostMutation = useMutation({
    mutationFn: async (postId: number) => {
      return await apiRequest(`/api/community/posts/${postId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 'current-user' })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
    }
  });

  const handleCreatePost = () => {
    if (!newPostTitle.trim() || !newPostContent.trim()) {
      toast({
        title: "Error",
        description: "Please fill in both title and content fields.",
        variant: "destructive",
      });
      return;
    }

    const postData = {
      title: newPostTitle,
      content: newPostContent,
      postType: newPostType,
      userId: 'current-user',
      author: {
        id: 'current-user',
        firstName: 'Current',
        lastName: 'User',
        profileImageUrl: null,
        experienceLevel: 'intermediate'
      },
      location: newPostLocation || undefined,
      tags: newPostTags.split(',').map(tag => tag.trim()).filter(tag => tag),
      isLiked: false
    };

    createPostMutation.mutate(postData);
  };

  const handleShareTrip = (tripId: number) => {
    const shareData = {
      tripId,
      createdBy: 'current-user',
      permissions: sharePermissions,
      description: shareDescription
    };

    createTripShareMutation.mutate(shareData);
  };

  const handleLikePost = (postId: number) => {
    likePostMutation.mutate(postId);
  };

  const getPostTypeColor = (type: string) => {
    switch (type) {
      case 'recommendation': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'question': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
      case 'experience': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'tip': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  const getExperienceColor = (level: string) => {
    switch (level) {
      case 'beginner': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'expert': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className="unified-tab-content">
      <div className="unified-tab-header">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-forest-600" />
          <h2 className="unified-text-h2">Community</h2>
        </div>
        <p className="unified-text-muted">
          Connect with fellow RV enthusiasts, share experiences, and discover new adventures
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="feed">Community Feed</TabsTrigger>
          <TabsTrigger value="my-shares">My Shares</TabsTrigger>
          <TabsTrigger value="discover">Discover</TabsTrigger>
        </TabsList>

        <TabsContent value="feed" className="space-y-6">
          {/* Create New Post */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Share with the Community
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Post Type</label>
                  <Select value={newPostType} onValueChange={(value: any) => setNewPostType(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recommendation">Recommendation</SelectItem>
                      <SelectItem value="question">Question</SelectItem>
                      <SelectItem value="experience">Experience</SelectItem>
                      <SelectItem value="tip">Tip</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium">Location (Optional)</label>
                  <Input
                    placeholder="e.g., Utah, Yellowstone, Southwest"
                    value={newPostLocation}
                    onChange={(e) => setNewPostLocation(e.target.value)}
                  />
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium">Title</label>
                <Input
                  placeholder="What's your post about?"
                  value={newPostTitle}
                  onChange={(e) => setNewPostTitle(e.target.value)}
                />
              </div>
              
              <div>
                <label className="text-sm font-medium">Content</label>
                <Textarea
                  placeholder="Share your thoughts, experiences, or questions..."
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  rows={4}
                />
              </div>
              
              <div>
                <label className="text-sm font-medium">Tags (Optional)</label>
                <Input
                  placeholder="e.g., boondocking, state-parks, solar"
                  value={newPostTags}
                  onChange={(e) => setNewPostTags(e.target.value)}
                />
              </div>
              
              <Button 
                onClick={handleCreatePost}
                disabled={createPostMutation.isPending}
                className="w-full"
              >
                {createPostMutation.isPending ? 'Publishing...' : 'Publish Post'}
              </Button>
            </CardContent>
          </Card>

          {/* Search and Filter */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search posts..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Filter by type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Posts</SelectItem>
                      <SelectItem value="recommendation">Recommendations</SelectItem>
                      <SelectItem value="question">Questions</SelectItem>
                      <SelectItem value="experience">Experiences</SelectItem>
                      <SelectItem value="tip">Tips</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Community Posts */}
          {postsLoading ? (
            <div className="text-center py-8">Loading community posts...</div>
          ) : (
            <div className="space-y-4">
              {communityPosts.map((post: CommunityPost) => (
                <Card key={post.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={post.author.profileImageUrl} />
                          <AvatarFallback>
                            {post.author.firstName[0]}{post.author.lastName[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">
                              {post.author.firstName} {post.author.lastName}
                            </span>
                            <Badge className={getExperienceColor(post.author.experienceLevel)}>
                              {post.author.experienceLevel}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-500">
                            <Calendar className="w-4 h-4" />
                            {formatDate(post.createdAt)}
                            {post.location && (
                              <>
                                <MapPin className="w-4 h-4 ml-2" />
                                {post.location}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <Badge className={getPostTypeColor(post.postType)}>
                        {post.postType}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <h3 className="font-semibold text-lg mb-2">{post.title}</h3>
                    <p className="text-gray-700 dark:text-gray-300 mb-4 whitespace-pre-wrap">
                      {post.content}
                    </p>
                    
                    {post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {post.tags.map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                    
                    <div className="flex items-center gap-4 pt-4 border-t">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleLikePost(post.id)}
                        className={post.isLiked ? 'text-red-600' : ''}
                      >
                        <Heart className={`w-4 h-4 mr-1 ${post.isLiked ? 'fill-current' : ''}`} />
                        {post.likesCount}
                      </Button>
                      <Button variant="ghost" size="sm">
                        <MessageCircle className="w-4 h-4 mr-1" />
                        {post.commentsCount}
                      </Button>
                      <Button variant="ghost" size="sm">
                        <Share2 className="w-4 h-4 mr-1" />
                        {post.sharesCount}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="my-shares" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Share Current Trip</CardTitle>
              <CardDescription>
                Share your current trip with the community or specific users
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Share Description</label>
                <Textarea
                  placeholder="Tell others about your trip..."
                  value={shareDescription}
                  onChange={(e) => setShareDescription(e.target.value)}
                  rows={3}
                />
              </div>
              
              <div>
                <label className="text-sm font-medium">Permissions</label>
                <Select value={sharePermissions} onValueChange={(value: any) => setSharePermissions(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="view">View Only</SelectItem>
                    <SelectItem value="edit">Can Edit</SelectItem>
                    <SelectItem value="admin">Full Access</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <Button 
                onClick={() => handleShareTrip(2)} // Using current trip ID
                disabled={createTripShareMutation.isPending}
                className="w-full"
              >
                {createTripShareMutation.isPending ? 'Sharing...' : 'Share Trip'}
              </Button>
            </CardContent>
          </Card>

          {/* My Shared Trips */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">My Shared Trips</h3>
            {sharesLoading ? (
              <div className="text-center py-8">Loading shared trips...</div>
            ) : myShares.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center">
                  <p className="text-gray-500">No shared trips yet.</p>
                </CardContent>
              </Card>
            ) : (
              myShares.map((share: TripShare) => (
                <Card key={share.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{share.trip?.title || 'Shared Trip'}</CardTitle>
                        <CardDescription>{share.description}</CardDescription>
                      </div>
                      <Badge variant={share.isActive ? 'default' : 'secondary'}>
                        {share.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm">
                        <span className="font-medium">Share Code:</span> {share.shareCode}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Permissions:</span> {share.permissions}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Created:</span> {formatDate(share.createdAt)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="discover" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Trending Posts
              </CardTitle>
              <CardDescription>
                Most popular posts in the RV community
              </CardDescription>
            </CardHeader>
            <CardContent>
              {trendingLoading ? (
                <div className="text-center py-8">Loading trending posts...</div>
              ) : (
                <div className="space-y-4">
                  {trendingPosts.map((post: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-4 rounded-lg border">
                      <div className="flex-1">
                        <h4 className="font-medium">{post.title}</h4>
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Heart className="w-4 h-4" />
                            {post.likes}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageCircle className="w-4 h-4" />
                            {post.comments}
                          </span>
                        </div>
                      </div>
                      <Badge variant="outline">#{index + 1}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Featured RV Communities</CardTitle>
              <CardDescription>
                Popular RV communities and groups to join
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border">
                  <h4 className="font-medium">Boondocking Enthusiasts</h4>
                  <p className="text-sm text-gray-500 mt-1">
                    Tips and tricks for off-grid RV living
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline">1,234 members</Badge>
                    <Button size="sm" variant="outline">Join</Button>
                  </div>
                </div>
                
                <div className="p-4 rounded-lg border">
                  <h4 className="font-medium">National Parks RVers</h4>
                  <p className="text-sm text-gray-500 mt-1">
                    Exploring America's national parks by RV
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline">856 members</Badge>
                    <Button size="sm" variant="outline">Join</Button>
                  </div>
                </div>
                
                <div className="p-4 rounded-lg border">
                  <h4 className="font-medium">RV Maintenance & Repair</h4>
                  <p className="text-sm text-gray-500 mt-1">
                    DIY tips and professional advice
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline">2,103 members</Badge>
                    <Button size="sm" variant="outline">Join</Button>
                  </div>
                </div>
                
                <div className="p-4 rounded-lg border">
                  <h4 className="font-medium">Solo RV Travelers</h4>
                  <p className="text-sm text-gray-500 mt-1">
                    Support and meetups for solo adventurers
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline">567 members</Badge>
                    <Button size="sm" variant="outline">Join</Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}