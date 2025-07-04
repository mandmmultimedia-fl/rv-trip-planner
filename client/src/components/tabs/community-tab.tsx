import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Users, 
  Share2, 
  MessageSquare, 
  ThumbsUp, 
  Eye, 
  Calendar, 
  MapPin, 
  Search,
  Filter,
  Plus,
  TrendingUp,
  Heart,
  BookOpen,
  HelpCircle,
  Star,
  Send,
  ExternalLink
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ShareTripModal from "@/components/social/share-trip-modal";
import type { Trip, CommunityPost, User } from "@shared/schema";

interface CommunityTabProps {
  tripId: number;
}

interface CommunityPostWithAuthor extends CommunityPost {
  author: User;
  isLiked: boolean;
}

export default function CommunityTab({ tripId }: CommunityTabProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeView, setActiveView] = useState<'feed' | 'my-shares' | 'discover'>('feed');
  const [postType, setPostType] = useState<'all' | 'trip_share' | 'question' | 'recommendation' | 'experience'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostType, setNewPostType] = useState<'question' | 'recommendation' | 'experience'>('question');
  const [newPostTitle, setNewPostTitle] = useState('');
  const [showNewPost, setShowNewPost] = useState(false);

  const { data: trip } = useQuery({
    queryKey: [`/api/trips/${tripId}`],
    enabled: !!tripId,
  });

  const { data: communityPosts, isLoading: postsLoading } = useQuery({
    queryKey: ['/api/community/posts', postType, searchQuery],
    queryFn: async () => {
      let url = '/api/community/posts';
      const params = new URLSearchParams();
      if (postType !== 'all') params.append('type', postType);
      if (searchQuery) params.append('search', searchQuery);
      if (params.toString()) url += `?${params.toString()}`;
      
      const response = await apiRequest('GET', url);
      return await response.json();
    },
  });

  const { data: myShares } = useQuery({
    queryKey: [`/api/trips/${tripId}/shares`],
    enabled: !!tripId && activeView === 'my-shares',
  });

  const { data: trendingPosts } = useQuery({
    queryKey: ['/api/community/trending'],
    enabled: activeView === 'discover',
  });

  const createPostMutation = useMutation({
    mutationFn: async (postData: any) => {
      const response = await apiRequest('POST', '/api/community/posts', postData);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      setShowNewPost(false);
      setNewPostTitle('');
      setNewPostContent('');
      toast({
        title: "Post Created",
        description: "Your post has been shared with the community.",
      });
    },
  });

  const likePostMutation = useMutation({
    mutationFn: async (postId: number) => {
      const response = await apiRequest('POST', `/api/community/posts/${postId}/like`);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
    },
  });

  const handleCreatePost = () => {
    if (!newPostTitle.trim() || !newPostContent.trim()) return;
    
    createPostMutation.mutate({
      title: newPostTitle,
      content: newPostContent,
      postType: newPostType,
      userId: 'current-user', // Would come from auth
      isPublic: true,
    });
  };

  const getPostTypeIcon = (type: string) => {
    switch (type) {
      case 'trip_share': return <Share2 className="w-4 h-4" />;
      case 'question': return <HelpCircle className="w-4 h-4" />;
      case 'recommendation': return <Star className="w-4 h-4" />;
      case 'experience': return <BookOpen className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  const getPostTypeBadge = (type: string) => {
    const colors = {
      trip_share: 'bg-blue-100 text-blue-800',
      question: 'bg-orange-100 text-orange-800',
      recommendation: 'bg-green-100 text-green-800',
      experience: 'bg-purple-100 text-purple-800',
    };
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  if (!trip) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p className="text-gray-500">Loading community features...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">RV Community</h2>
        <div className="flex gap-2">
          <Button 
            onClick={() => setShowNewPost(true)}
            className="bg-forest hover:bg-forest/90 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Post
          </Button>
          <ShareTripModal trip={trip}>
            <Button variant="outline">
              <Share2 className="w-4 h-4 mr-2" />
              Share Trip
            </Button>
          </ShareTripModal>
        </div>
      </div>

      {/* Navigation Tabs */}
      <Tabs value={activeView} onValueChange={(value) => setActiveView(value as any)}>
        <div className="bg-gray-50 rounded-lg p-2">
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setActiveView('feed')}
              className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-colors ${
                activeView === 'feed'
                  ? 'bg-forest text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Community Feed
            </button>
            <button
              onClick={() => setActiveView('my-shares')}
              className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-colors ${
                activeView === 'my-shares'
                  ? 'bg-forest text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
            >
              <Share2 className="w-4 h-4" />
              My Shares
            </button>
            <button
              onClick={() => setActiveView('discover')}
              className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-colors ${
                activeView === 'discover'
                  ? 'bg-forest text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              Discover
            </button>
          </div>
        </div>

        {/* Community Feed */}
        <TabsContent value="feed" className="space-y-6">
          {/* Filters */}
          <div className="flex gap-4 items-center">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search posts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={postType} onValueChange={(value) => setPostType(value as any)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Posts</SelectItem>
                <SelectItem value="trip_share">Trip Shares</SelectItem>
                <SelectItem value="question">Questions</SelectItem>
                <SelectItem value="recommendation">Recommendations</SelectItem>
                <SelectItem value="experience">Experiences</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* New Post Form */}
          {showNewPost && (
            <Card>
              <CardHeader>
                <CardTitle>Share with the Community</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Post Type</Label>
                  <Select value={newPostType} onValueChange={(value) => setNewPostType(value as any)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="question">Ask a Question</SelectItem>
                      <SelectItem value="recommendation">Share a Recommendation</SelectItem>
                      <SelectItem value="experience">Share an Experience</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Title</Label>
                  <Input
                    value={newPostTitle}
                    onChange={(e) => setNewPostTitle(e.target.value)}
                    placeholder="What's your post about?"
                  />
                </div>
                <div>
                  <Label>Content</Label>
                  <Textarea
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    placeholder="Share your thoughts..."
                    rows={4}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleCreatePost}
                    disabled={createPostMutation.isPending || !newPostTitle.trim() || !newPostContent.trim()}
                    className="bg-forest hover:bg-forest/90 text-white"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    {createPostMutation.isPending ? 'Posting...' : 'Post'}
                  </Button>
                  <Button variant="outline" onClick={() => setShowNewPost(false)}>
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Posts List */}
          <div className="space-y-4">
            {postsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="animate-pulse">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-gray-300 rounded-full"></div>
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-gray-300 rounded w-1/4"></div>
                          <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                          <div className="h-20 bg-gray-300 rounded"></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : communityPosts?.length ? (
              communityPosts.map((post: CommunityPostWithAuthor) => (
                <Card key={post.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-3">
                      <Avatar>
                        <AvatarImage src={post.author?.profileImageUrl} />
                        <AvatarFallback>
                          {post.author?.firstName?.[0]}{post.author?.lastName?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="font-medium">{post.author?.firstName} {post.author?.lastName}</div>
                          <Badge className={getPostTypeBadge(post.postType)}>
                            {getPostTypeIcon(post.postType)}
                            <span className="ml-1 capitalize">{post.postType.replace('_', ' ')}</span>
                          </Badge>
                          <span className="text-sm text-gray-500">
                            {new Date(post.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="font-semibold text-lg mb-2">{post.title}</h3>
                        <p className="text-gray-700 mb-4">{post.content}</p>
                        
                        {post.location && (
                          <div className="flex items-center gap-1 text-sm text-gray-500 mb-3">
                            <MapPin className="w-3 h-3" />
                            {post.location}
                          </div>
                        )}

                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <button
                            onClick={() => likePostMutation.mutate(post.id)}
                            className={`flex items-center gap-1 hover:text-red-500 transition-colors ${
                              post.isLiked ? 'text-red-500' : ''
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${post.isLiked ? 'fill-current' : ''}`} />
                            {post.likesCount}
                          </button>
                          <div className="flex items-center gap-1">
                            <MessageSquare className="w-4 h-4" />
                            {post.commentsCount}
                          </div>
                          <div className="flex items-center gap-1">
                            <Eye className="w-4 h-4" />
                            {post.sharesCount}
                          </div>
                          {post.tripId && (
                            <Button variant="ghost" size="sm">
                              <ExternalLink className="w-3 h-3 mr-1" />
                              View Trip
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-12">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">No posts yet</h3>
                <p className="text-gray-500 mb-4">Be the first to share with the community!</p>
                <Button 
                  onClick={() => setShowNewPost(true)}
                  className="bg-forest hover:bg-forest/90 text-white"
                >
                  Create First Post
                </Button>
              </div>
            )}
          </div>
        </TabsContent>

        {/* My Shares */}
        <TabsContent value="my-shares" className="space-y-6">
          <div className="text-center py-12">
            <Share2 className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium mb-2">Your Shared Trips</h3>
            <p className="text-gray-500 mb-4">Manage your shared trips and collaborations</p>
            <ShareTripModal trip={trip}>
              <Button className="bg-forest hover:bg-forest/90 text-white">
                Share Your Trip
              </Button>
            </ShareTripModal>
          </div>
        </TabsContent>

        {/* Discover */}
        <TabsContent value="discover" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Trending This Week
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { title: "Best RV Parks in Utah", likes: 84, comments: 23 },
                    { title: "Solar Setup for Extended Boondocking", likes: 67, comments: 45 },
                    { title: "Must-See Hidden Gems in Arizona", likes: 52, comments: 18 },
                  ].map((trend, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <div className="font-medium">{trend.title}</div>
                        <div className="text-sm text-gray-500">
                          {trend.likes} likes • {trend.comments} comments
                        </div>
                      </div>
                      <Badge variant="secondary">{i + 1}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Active RVers
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { name: "Sarah & Mike", posts: 12, followers: 234 },
                    { name: "Adventure Couple", posts: 8, followers: 189 },
                    { name: "Solo RV Life", posts: 15, followers: 156 },
                  ].map((rver, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{rver.name[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="font-medium">{rver.name}</div>
                        <div className="text-sm text-gray-500">
                          {rver.posts} posts • {rver.followers} followers
                        </div>
                      </div>
                      <Button variant="outline" size="sm">Follow</Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}