import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  Calendar, 
  DollarSign, 
  MessageCircle, 
  Route, 
  Tent, 
  Activity,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  Sparkles,
  Bot,
  Car,
  Navigation,
  CloudSun
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface WelcomeWizardProps {
  isOpen: boolean;
  onComplete: () => void;
  onClose: () => void;
}

interface WizardStep {
  id: string;
  title: string;
  description: string;
  content: React.ReactNode;
  icon: React.ReactNode;
}

export function WelcomeWizard({ isOpen, onComplete, onClose }: WelcomeWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  const steps: WizardStep[] = [
    {
      id: "welcome",
      title: "Welcome to Your RV Adventure!",
      description: "Meet RV Harvey, your AI-powered trip planning companion",
      icon: <Bot className="w-8 h-8 text-green-600" />,
      content: (
        <div className="space-y-6">
          <div className="text-center">
            <div className="w-24 h-24 mx-auto mb-4 bg-gradient-to-br from-green-500 to-green-700 rounded-full flex items-center justify-center shadow-lg">
              <Bot className="w-12 h-12 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Hi there! I'm RV Harvey!</h3>
            <p className="text-gray-600 leading-relaxed">
              I'm your enthusiastic AI assistant who's here to make your RV adventures absolutely amazing! 
              Think of me as your personal trip planning expert with Clark Griswold's excitement for road trips.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-green-200 bg-green-50">
              <CardContent className="p-4">
                <div className="flex items-start space-x-3">
                  <Sparkles className="w-5 h-5 text-green-600 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-green-900">Smart Planning</h4>
                    <p className="text-sm text-green-700">I'll help you plan routes, find campgrounds, and discover amazing activities</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-4">
                <div className="flex items-start space-x-3">
                  <MessageCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-blue-900">Always Available</h4>
                    <p className="text-sm text-blue-700">Chat with me anytime for instant trip advice and recommendations</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )
    },
    {
      id: "features",
      title: "Everything You Need for RV Travel",
      description: "Discover the comprehensive tools built for RV enthusiasts",
      icon: <Route className="w-8 h-8 text-blue-600" />,
      content: (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <FeatureCard 
              icon={<Calendar className="w-6 h-6" />}
              title="Trip Planning"
              description="Create detailed itineraries with campgrounds, activities, and routes"
              color="blue"
            />
            <FeatureCard 
              icon={<Tent className="w-6 h-6" />}
              title="Campground Booking"
              description="Find and automatically book the perfect campgrounds"
              color="green"
            />
            <FeatureCard 
              icon={<Navigation className="w-6 h-6" />}
              title="RV-Safe Routes"
              description="Get routes optimized for your RV's size and weight"
              color="purple"
            />
            <FeatureCard 
              icon={<DollarSign className="w-6 h-6" />}
              title="Budget Tracking"
              description="Monitor expenses and stay within your travel budget"
              color="yellow"
            />
            <FeatureCard 
              icon={<Activity className="w-6 h-6" />}
              title="Activity Discovery"
              description="Find amazing attractions and hidden gems along your route"
              color="red"
            />
            <FeatureCard 
              icon={<Car className="w-6 h-6" />}
              title="Vehicle Maintenance"
              description="Track RV maintenance and get service reminders"
              color="gray"
            />
          </div>
        </div>
      )
    },
    {
      id: "harvey-chat",
      title: "How to Chat with RV Harvey",
      description: "Learn the best ways to interact with your AI assistant",
      icon: <MessageCircle className="w-8 h-8 text-purple-600" />,
      content: (
        <div className="space-y-6">
          <div className="bg-gray-50 rounded-lg p-6">
            <h4 className="font-semibold text-gray-900 mb-4 flex items-center">
              <MessageCircle className="w-5 h-5 mr-2 text-purple-600" />
              Example Conversations with RV Harvey
            </h4>
            
            <div className="space-y-4">
              <ChatExample 
                userMessage="Help me plan a 2-week trip from Denver to Yellowstone"
                harveyResponse="Fantastic! I'll create an amazing 2-week adventure for you! Let me suggest the perfect route with RV-friendly stops, great campgrounds, and must-see attractions along the way."
              />
              
              <ChatExample 
                userMessage="Find me campgrounds near the Grand Canyon with full hookups"
                harveyResponse="You got it! I found 5 excellent RV parks near Grand Canyon with full hookups. Mather Campground has availability next week and Desert View is perfect for sunrise photos!"
              />
              
              <ChatExample 
                userMessage="What's the weather looking like for our trip next weekend?"
                harveyResponse="Good news! Sunny skies ahead with perfect RV travel weather! Though I see some wind on Saturday - might want to secure your awning. Want me to adjust your route to avoid the windiest areas?"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-green-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg text-green-800">Ask Me Anything About:</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-2 text-sm text-green-700">
                  <li>• Route planning and optimization</li>
                  <li>• Campground recommendations</li>
                  <li>• Weather and road conditions</li>
                  <li>• Local attractions and activities</li>
                  <li>• RV maintenance reminders</li>
                  <li>• Budget tracking and tips</li>
                </ul>
              </CardContent>
            </Card>
            
            <Card className="border-blue-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg text-blue-800">I Can Take Action:</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-2 text-sm text-blue-700">
                  <li>• Book campgrounds automatically</li>
                  <li>• Create custom trip soundtracks</li>
                  <li>• Optimize routes for fuel savings</li>
                  <li>• Add activities to your itinerary</li>
                  <li>• Set maintenance reminders</li>
                  <li>• Monitor trip budgets</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      )
    },
    {
      id: "smart-features",
      title: "RV Harvey's Smart Features",
      description: "Discover how I proactively help optimize your trips",
      icon: <Sparkles className="w-8 h-8 text-yellow-600" />,
      content: (
        <div className="space-y-6">
          <div className="text-center mb-6">
            <h3 className="text-xl font-bold text-gray-900 mb-2">I'm Always Working Behind the Scenes!</h3>
            <p className="text-gray-600">Every 15 minutes, I check your trips for opportunities to make them even better.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ProactiveFeature 
              icon={<DollarSign className="w-6 h-6 text-green-600" />}
              title="Fuel Savings Alert"
              description="I'll suggest more efficient routes when I detect expensive fuel costs for your trip"
              example="Your trip will cost $847 in fuel. I found a route that saves $124!"
            />
            
            <ProactiveFeature 
              icon={<CloudSun className="w-6 h-6 text-blue-600" />}
              title="Weather Warnings"
              description="Get alerts about severe weather that could affect your RV travel safety"
              example="High winds detected ahead! Consider delaying departure or taking Highway 84 instead."
            />
            
            <ProactiveFeature 
              icon={<Car className="w-6 h-6 text-red-600" />}
              title="Maintenance Reminders"
              description="I'll remind you about vehicle maintenance based on your trip mileage"
              example="Long trip ahead! Time to check oil and tire pressure before departure."
            />
            
            <ProactiveFeature 
              icon={<Tent className="w-6 h-6 text-purple-600" />}
              title="Booking Opportunities"
              description="Never miss great campground availability - I'll alert you to last-minute openings"
              example="Great news! A spot opened up at Glacier National Park for your dates!"
            />
          </div>
          
          <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-6 border border-green-200">
            <div className="flex items-start space-x-4">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                <Bot className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">The Best Part? It's All Automatic!</h4>
                <p className="text-gray-700 leading-relaxed">
                  You don't need to do anything special. Just plan your trips and I'll continuously work to make them better. 
                  When I find something important, I'll let you know through our chat interface with specific suggestions and actions you can take.
                </p>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: "getting-started",
      title: "Ready to Start Your Adventure?",
      description: "Here's how to create your first amazing RV trip",
      icon: <Route className="w-8 h-8 text-green-600" />,
      content: (
        <div className="space-y-6">
          <div className="text-center mb-6">
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Let's Plan Your First Trip Together!</h3>
            <p className="text-gray-600">Follow these simple steps to get started with your RV adventure planning.</p>
          </div>
          
          <div className="space-y-4">
            <StepCard 
              number={1}
              title="Create a New Trip"
              description="Click 'New Trip' and tell me your destinations and travel dates"
              icon={<Calendar className="w-5 h-5" />}
              action="I'll help you set up the perfect itinerary framework"
            />
            
            <StepCard 
              number={2}
              title="Chat with RV Harvey"
              description="Open the chat and tell me about your travel style and preferences"
              icon={<MessageCircle className="w-5 h-5" />}
              action="I'll personalize everything to match what you love most"
            />
            
            <StepCard 
              number={3}
              title="Let Me Build Your Plan"
              description="I'll suggest routes, campgrounds, and activities tailored to your trip"
              icon={<Route className="w-5 h-5" />}
              action="You can approve, modify, or ask for alternatives anytime"
            />
            
            <StepCard 
              number={4}
              title="Book and Go!"
              description="I can automatically book campgrounds and prepare your final itinerary"
              icon={<CheckCircle className="w-5 h-5" />}
              action="Then hit the road with confidence - I'll monitor your trip!"
            />
          </div>
          
          <div className="bg-green-50 border border-green-200 rounded-lg p-6">
            <div className="flex items-center space-x-3 mb-3">
              <Bot className="w-6 h-6 text-green-600" />
              <h4 className="font-semibold text-green-800">RV Harvey's Promise to You</h4>
            </div>
            <p className="text-green-700 leading-relaxed">
              I'm here to make RV travel planning fun, easy, and stress-free. Whether you're a weekend warrior or planning 
              the adventure of a lifetime, I'll be your enthusiastic co-pilot every mile of the way. Let's make some amazing memories together!
            </p>
          </div>
        </div>
      )
    }
  ];

  const scrollToTop = () => {
    const scrollContainer = document.querySelector('[data-scroll-container]');
    if (scrollContainer) {
      scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const nextStep = () => {
    setCompletedSteps(prev => new Set([...Array.from(prev), currentStep]));
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
      setTimeout(scrollToTop, 100); // Reset scroll position after step change
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setTimeout(scrollToTop, 100); // Reset scroll position after step change
    }
  };

  const handleComplete = () => {
    setCompletedSteps(prev => new Set([...Array.from(prev), currentStep]));
    onComplete();
  };

  const progress = ((currentStep + 1) / steps.length) * 100;
  const currentStepData = steps[currentStep];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[85vh] max-h-[650px] min-h-[500px] sm:h-[85vh] sm:max-h-[600px] p-0 gap-0 flex flex-col">
        {/* Fixed Header */}
        <div className="flex-shrink-0 p-6 pb-4 border-b bg-white">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              {currentStepData.icon}
              <div>
                <DialogTitle className="text-xl">{currentStepData.title}</DialogTitle>
                <DialogDescription className="text-base">{currentStepData.description}</DialogDescription>
              </div>
            </div>
            <Badge variant="secondary" className="px-3 py-1">
              Step {currentStep + 1} of {steps.length}
            </Badge>
          </div>
          
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">Progress</span>
              <span className="text-sm font-semibold text-gray-900">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 relative min-h-0">
          <div 
            data-scroll-container
            className="absolute inset-0 overflow-y-auto overflow-x-hidden p-6 pb-0"
            style={{ 
              WebkitOverflowScrolling: 'touch',
              touchAction: 'pan-y',
              scrollBehavior: 'smooth',
              overscrollBehavior: 'contain',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              scrollPadding: '20px'
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="pb-6"
                style={{ minHeight: 'calc(100% + 1px)' }}
              >
                {currentStepData.content}
                {/* Extra space to prevent bottom scroll lock */}
                <div style={{ height: '80px' }} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="flex-shrink-0 p-4 sm:p-6 pt-4 border-t bg-white">
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 0}
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </Button>
            
            <div className="flex space-x-2">
              {steps.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    completedSteps.has(index)
                      ? 'bg-green-500'
                      : index === currentStep
                      ? 'bg-blue-500'
                      : 'bg-gray-300'
                  }`}
                />
              ))}
            </div>
            
            {currentStep === steps.length - 1 ? (
              <Button onClick={handleComplete} className="flex items-center space-x-2 bg-green-600 hover:bg-green-700">
                <CheckCircle className="w-4 h-4" />
                <span>Get Started!</span>
              </Button>
            ) : (
              <Button onClick={nextStep} className="flex items-center space-x-2">
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function FeatureCard({ icon, title, description, color }: {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
}) {
  const colorClasses = {
    blue: "border-blue-200 bg-blue-50 text-blue-900",
    green: "border-green-200 bg-green-50 text-green-900",
    purple: "border-purple-200 bg-purple-50 text-purple-900",
    yellow: "border-yellow-200 bg-yellow-50 text-yellow-900",
    red: "border-red-200 bg-red-50 text-red-900",
    gray: "border-gray-200 bg-gray-50 text-gray-900",
  };

  return (
    <Card className={colorClasses[color as keyof typeof colorClasses]}>
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          <div className="mt-0.5">{icon}</div>
          <div>
            <h4 className="font-semibold mb-1">{title}</h4>
            <p className="text-sm opacity-80">{description}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ChatExample({ userMessage, harveyResponse }: {
  userMessage: string;
  harveyResponse: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <div className="bg-blue-600 text-white rounded-lg px-4 py-2 max-w-sm">
          <p className="text-sm">{userMessage}</p>
        </div>
      </div>
      <div className="flex items-start space-x-3">
        <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center flex-shrink-0">
          <Bot className="w-4 h-4 text-white" />
        </div>
        <div className="bg-white border rounded-lg px-4 py-2 max-w-md">
          <p className="text-sm text-gray-800">{harveyResponse}</p>
        </div>
      </div>
    </div>
  );
}

function ProactiveFeature({ icon, title, description, example }: {
  icon: React.ReactNode;
  title: string;
  description: string;
  example: string;
}) {
  return (
    <div className="border rounded-lg p-4 bg-white">
      <div className="flex items-start space-x-3 mb-3">
        {icon}
        <div>
          <h4 className="font-semibold text-gray-900">{title}</h4>
          <p className="text-sm text-gray-600 mt-1">{description}</p>
        </div>
      </div>
      <div className="bg-gray-50 rounded-md p-3 border-l-4 border-blue-400">
        <p className="text-xs text-gray-700 italic">"{example}"</p>
      </div>
    </div>
  );
}

function StepCard({ number, title, description, icon, action }: {
  number: number;
  title: string;
  description: string;
  icon: React.ReactNode;
  action: string;
}) {
  return (
    <div className="flex items-start space-x-4 p-4 border rounded-lg bg-white">
      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 text-blue-600 font-bold">
        {number}
      </div>
      <div className="flex-1">
        <div className="flex items-center space-x-2 mb-2">
          {icon}
          <h4 className="font-semibold text-gray-900">{title}</h4>
        </div>
        <p className="text-sm text-gray-600 mb-2">{description}</p>
        <div className="flex items-start space-x-2">
          <ArrowRight className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-green-700 font-medium">{action}</p>
        </div>
      </div>
    </div>
  );
}