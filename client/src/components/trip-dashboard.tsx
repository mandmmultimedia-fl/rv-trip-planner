import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  DollarSign, 
  MapPin, 
  Truck, 
  Mountain, 
  AlertCircle, 
  CheckCircle,
  Clock,
  TrendingUp,
  Fuel,
  Wrench
} from "lucide-react";

interface TripDashboardProps {
  tripId: number;
}

export default function TripDashboard({ tripId }: TripDashboardProps) {
  const { data: trip } = useQuery({
    queryKey: [`/api/trips/${tripId}`],
    enabled: !!tripId,
  });

  const { data: expenses } = useQuery({
    queryKey: [`/api/trips/${tripId}/expenses`],
    enabled: !!tripId,
  });

  const { data: campgrounds } = useQuery({
    queryKey: [`/api/trips/${tripId}/campgrounds`],
    enabled: !!tripId,
  });

  const { data: activities } = useQuery({
    queryKey: [`/api/trips/${tripId}/activities`],
    enabled: !!tripId,
  });

  const { data: routes } = useQuery({
    queryKey: [`/api/trips/${tripId}/routes`],
    enabled: !!tripId,
  });

  const { data: vehicles } = useQuery({
    queryKey: [`/api/trips/${tripId}/vehicles`],
    enabled: !!tripId,
  });

  const { data: maintenanceItems } = useQuery({
    queryKey: [`/api/trips/${tripId}/maintenance/due`],
    enabled: !!tripId,
  });

  if (!trip) return null;

  // Calculate trip progress
  const startDate = new Date((trip as any).startDate);
  const endDate = new Date((trip as any).endDate);
  const currentDate = new Date();
  const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const daysElapsed = Math.max(0, Math.ceil((currentDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
  const daysRemaining = Math.max(0, totalDays - daysElapsed);
  const progressPercentage = Math.min(100, Math.max(0, (daysElapsed / totalDays) * 100));

  // Budget calculations
  const totalExpenses = (expenses as any[])?.reduce((sum: number, expense: any) => sum + expense.amount, 0) || 0;
  const tripBudget = (trip as any).budget || 0;
  const budgetUsed = tripBudget > 0 ? (totalExpenses / tripBudget) * 100 : 0;
  const budgetRemaining = Math.max(0, tripBudget - totalExpenses);
  const dailyBudget = tripBudget / totalDays;
  const dailySpent = daysElapsed > 0 ? totalExpenses / daysElapsed : 0;

  // Trip stats
  const totalMiles = (routes as any[])?.reduce((sum: number, route: any) => sum + (route.distance || 0), 0) || 0;
  const totalCampgrounds = (campgrounds as any[])?.length || 0;
  const totalActivities = (activities as any[])?.length || 0;
  const fuelExpenses = (expenses as any[])?.filter((e: any) => e.category === 'fuel').reduce((sum: number, e: any) => sum + e.amount, 0) || 0;
  const maintenanceDue = (maintenanceItems as any[])?.length || 0;

  // Get expense categories
  const expenseCategories = (expenses as any[])?.reduce((acc: Record<string, number>, expense: any) => {
    acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
    return acc;
  }, {} as Record<string, number>) || {};

  const getProgressColor = (percentage: number) => {
    if (percentage < 30) return "bg-green-500";
    if (percentage < 70) return "bg-yellow-500";
    return "bg-red-500";
  };

  const getBudgetStatus = () => {
    if (budgetUsed < 50) return { color: "text-green-600", status: "On Track" };
    if (budgetUsed < 80) return { color: "text-yellow-600", status: "Watch Spending" };
    return { color: "text-red-600", status: "Over Budget" };
  };

  const budgetStatus = getBudgetStatus();

  return (
    <div className="space-y-6">
      {/* Trip Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Trip Progress</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(progressPercentage)}%</div>
            <Progress value={progressPercentage} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">
              {daysRemaining} days remaining
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Budget Status</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalExpenses.toFixed(0)}</div>
            <Progress value={budgetUsed} className={`mt-2 ${getProgressColor(budgetUsed)}`} />
            <p className={`text-xs mt-2 ${budgetStatus.color}`}>
              {budgetStatus.status} • ${budgetRemaining.toFixed(0)} remaining
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Miles</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMiles.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-2">
              {totalCampgrounds} campgrounds • {totalActivities} activities
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Maintenance</CardTitle>
            <Wrench className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{maintenanceDue}</div>
            <p className="text-xs text-muted-foreground mt-2">
              {maintenanceDue === 0 ? "All caught up!" : "items due"}
            </p>
            {maintenanceDue > 0 && (
              <Badge variant="destructive" className="mt-2">
                Action Required
              </Badge>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Budget Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Budget Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Daily Budget</span>
              <span className="font-medium">${dailyBudget.toFixed(0)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Daily Spent (Avg)</span>
              <span className="font-medium">${dailySpent.toFixed(0)}</span>
            </div>
            <div className="space-y-2">
              {Object.entries(expenseCategories).map(([category, amount]) => (
                <div key={category} className="flex justify-between items-center">
                  <span className="text-sm capitalize">{category}</span>
                  <span className="font-medium">${amount.toFixed(0)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Trip Statistics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mountain className="h-5 w-5" />
              Trip Statistics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{totalCampgrounds}</div>
                <div className="text-sm text-muted-foreground">Campgrounds</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{totalActivities}</div>
                <div className="text-sm text-muted-foreground">Activities</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{totalMiles.toLocaleString()}</div>
                <div className="text-sm text-muted-foreground">Miles</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">${fuelExpenses.toFixed(0)}</div>
                <div className="text-sm text-muted-foreground">Fuel Costs</div>
              </div>
            </div>
            {vehicles && (vehicles as any[]).length > 0 && (
              <div className="pt-4 border-t">
                <div className="flex items-center gap-2 mb-2">
                  <Truck className="h-4 w-4" />
                  <span className="font-medium">Vehicles</span>
                </div>
                <div className="space-y-1">
                  {(vehicles as any[]).map((vehicle: any) => (
                    <div key={vehicle.id} className="text-sm">
                      {vehicle.make} {vehicle.model} ({vehicle.year})
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Trip Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {budgetUsed > 80 && (
              <div className="flex items-center gap-2 p-3 bg-red-50 rounded-lg">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <span className="text-sm text-red-700">
                  Budget exceeded! ${(totalExpenses - tripBudget).toFixed(0)} over budget
                </span>
              </div>
            )}
            {maintenanceDue > 0 && (
              <div className="flex items-center gap-2 p-3 bg-yellow-50 rounded-lg">
                <Wrench className="h-4 w-4 text-yellow-600" />
                <span className="text-sm text-yellow-700">
                  {maintenanceDue} maintenance items due
                </span>
              </div>
            )}
            {daysRemaining < 7 && daysRemaining > 0 && (
              <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
                <Clock className="h-4 w-4 text-blue-600" />
                <span className="text-sm text-blue-700">
                  Trip ending soon! {daysRemaining} days remaining
                </span>
              </div>
            )}
            {budgetUsed < 50 && maintenanceDue === 0 && daysRemaining >= 7 && (
              <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-sm text-green-700">
                  Everything looks great! Trip is on track
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Quick Stats
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Trip Duration</span>
              <span className="font-medium">{totalDays} days</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Miles per Day</span>
              <span className="font-medium">{(totalMiles / totalDays).toFixed(0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Cost per Mile</span>
              <span className="font-medium">${totalMiles > 0 ? (totalExpenses / totalMiles).toFixed(2) : '0.00'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Cost per Day</span>
              <span className="font-medium">${dailySpent.toFixed(0)}</span>
            </div>
            {fuelExpenses > 0 && (
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Fuel per Mile</span>
                <span className="font-medium">${(fuelExpenses / totalMiles).toFixed(2)}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}