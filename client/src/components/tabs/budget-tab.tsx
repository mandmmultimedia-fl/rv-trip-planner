import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { 
  Plus, 
  Fuel, 
  MapPin, 
  Utensils, 
  Mountain, 
  PiggyBank, 
  DollarSign, 
  Calculator,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Target,
  Calendar,
  Settings,
  Download,
  Upload,
  PieChart,
  BarChart3,
  Zap,
  Home,
  Car,
  Wrench,
  ShoppingCart,
  FileText,
  CreditCard,
  Smartphone
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Expense, Trip } from "@shared/schema";

interface BudgetTabProps {
  tripId: number;
}

interface BudgetCategory {
  name: string;
  key: string;
  icon: React.ReactNode;
  budgeted: number;
  spent: number;
  color: string;
  description?: string;
  recommendations?: string[];
}

interface BudgetAlert {
  type: 'warning' | 'danger' | 'info';
  category: string;
  message: string;
  action?: string;
}

interface BudgetScenario {
  id: string;
  name: string;
  description: string;
  multiplier: number;
  categories: { [key: string]: number };
}

export default function BudgetTab({ tripId }: BudgetTabProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState("planner");
  const [budgetMode, setBudgetMode] = useState<'conservative' | 'moderate' | 'luxury'>('moderate');
  const [dailyBudget, setDailyBudget] = useState([150]);
  const [enableAlerts, setEnableAlerts] = useState(true);
  const [budgetCategories, setBudgetCategories] = useState<{ [key: string]: number }>({
    fuel: 800,
    campgrounds: 1400,
    food: 600,
    activities: 350,
    maintenance: 200,
    emergency: 300
  });
  
  const [newExpense, setNewExpense] = useState({
    amount: "",
    category: "fuel",
    description: "",
    date: new Date().toISOString().split('T')[0],
    location: ""
  });

  const { data: trip } = useQuery<Trip>({
    queryKey: [`/api/trips/${tripId}`],
    enabled: !!tripId,
  });

  const { data: expenses = [], isLoading } = useQuery<Expense[]>({
    queryKey: [`/api/trips/${tripId}/expenses`],
    enabled: !!tripId,
  });

  const addExpenseMutation = useMutation({
    mutationFn: async (expenseData: Partial<Expense>) => {
      return await apiRequest('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expenseData)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/expenses`] });
      setNewExpense({
        amount: "",
        category: "fuel",
        description: "",
        date: new Date().toISOString().split('T')[0],
        location: ""
      });
      toast({
        title: "Expense Added",
        description: "Your expense has been successfully recorded.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add expense. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Enhanced budget scenarios
  const budgetScenarios: BudgetScenario[] = [
    {
      id: 'conservative',
      name: 'Conservative Budget',
      description: 'Budget-friendly with basic amenities',
      multiplier: 0.8,
      categories: {
        fuel: 700,
        campgrounds: 1000,
        food: 400,
        activities: 200,
        maintenance: 150,
        emergency: 250
      }
    },
    {
      id: 'moderate',
      name: 'Moderate Budget',
      description: 'Balanced comfort and cost',
      multiplier: 1.0,
      categories: {
        fuel: 800,
        campgrounds: 1400,
        food: 600,
        activities: 350,
        maintenance: 200,
        emergency: 300
      }
    },
    {
      id: 'luxury',
      name: 'Luxury Budget',
      description: 'Premium experiences and amenities',
      multiplier: 1.5,
      categories: {
        fuel: 900,
        campgrounds: 2100,
        food: 900,
        activities: 600,
        maintenance: 300,
        emergency: 400
      }
    }
  ];

  // Calculate comprehensive budget metrics
  const calculateCategoryTotals = () => {
    const totals: { [key: string]: number } = {
      fuel: 0,
      campgrounds: 0,
      food: 0,
      activities: 0,
      maintenance: 0,
      emergency: 0
    };

    expenses.forEach(expense => {
      if (totals.hasOwnProperty(expense.category)) {
        totals[expense.category] += expense.amount;
      }
    });

    return totals;
  };

  const categoryTotals = calculateCategoryTotals();
  const totalBudget = Object.values(budgetCategories).reduce((sum, amount) => sum + amount, 0);
  const totalSpent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const remainingBudget = totalBudget - totalSpent;
  const spentPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
  const tripDays = trip ? Math.ceil((new Date(trip.endDate).getTime() - new Date(trip.startDate).getTime()) / (1000 * 60 * 60 * 24)) : 71;
  const dailySpendRate = totalSpent / Math.max(1, Math.floor((Date.now() - new Date(trip?.startDate || Date.now()).getTime()) / (1000 * 60 * 60 * 24)));
  const projectedTotal = dailySpendRate * tripDays;

  // Generate budget alerts
  const generateBudgetAlerts = (): BudgetAlert[] => {
    const alerts: BudgetAlert[] = [];

    // Check category overspending
    Object.entries(categoryTotals).forEach(([category, spent]) => {
      const budgeted = budgetCategories[category] || 0;
      const percentage = budgeted > 0 ? (spent / budgeted) * 100 : 0;

      if (percentage > 90) {
        alerts.push({
          type: 'danger',
          category,
          message: `${category} spending at ${percentage.toFixed(0)}% of budget`,
          action: 'Consider reducing expenses or increasing budget'
        });
      } else if (percentage > 75) {
        alerts.push({
          type: 'warning',
          category,
          message: `${category} approaching budget limit (${percentage.toFixed(0)}%)`,
          action: 'Monitor spending closely'
        });
      }
    });

    // Check overall spending rate
    if (projectedTotal > totalBudget * 1.1) {
      alerts.push({
        type: 'danger',
        category: 'overall',
        message: `Projected spending exceeds budget by ${((projectedTotal - totalBudget) / totalBudget * 100).toFixed(0)}%`,
        action: 'Adjust spending habits or increase budget'
      });
    }

    return alerts;
  };

  const budgetAlerts = generateBudgetAlerts();

  // Apply budget scenario
  const applyBudgetScenario = (scenario: BudgetScenario) => {
    setBudgetCategories(scenario.categories);
    setBudgetMode(scenario.id as 'conservative' | 'moderate' | 'luxury');
    toast({
      title: "Budget Scenario Applied",
      description: `${scenario.name} has been applied to your trip.`,
    });
  };

  // Enhanced category data with RV-specific information
  const enhancedCategories: BudgetCategory[] = [
    {
      name: "Fuel & Diesel",
      key: "fuel",
      icon: <Fuel className="w-5 h-5" />,
      budgeted: budgetCategories.fuel,
      spent: categoryTotals.fuel,
      color: "bg-red-500",
      description: "Diesel fuel, gas stations, and fuel additives",
      recommendations: ["Use GasBuddy app", "Plan fuel stops", "Consider fuel rewards cards"]
    },
    {
      name: "Campgrounds",
      key: "campgrounds",
      icon: <Home className="w-5 h-5" />,
      budgeted: budgetCategories.campgrounds,
      spent: categoryTotals.campgrounds,
      color: "bg-green-500",
      description: "RV parks, state parks, and overnight stays",
      recommendations: ["Book early for discounts", "Consider longer stays", "Use membership discounts"]
    },
    {
      name: "Food & Dining",
      key: "food",
      icon: <Utensils className="w-5 h-5" />,
      budgeted: budgetCategories.food,
      spent: categoryTotals.food,
      color: "bg-blue-500",
      description: "Groceries, restaurants, and dining out",
      recommendations: ["Cook in RV kitchen", "Shop at local markets", "Use restaurant apps"]
    },
    {
      name: "Activities",
      key: "activities",
      icon: <Mountain className="w-5 h-5" />,
      budgeted: budgetCategories.activities,
      spent: categoryTotals.activities,
      color: "bg-purple-500",
      description: "Tours, attractions, and entertainment",
      recommendations: ["Look for free activities", "Use senior discounts", "Buy attraction passes"]
    },
    {
      name: "Maintenance",
      key: "maintenance",
      icon: <Wrench className="w-5 h-5" />,
      budgeted: budgetCategories.maintenance,
      spent: categoryTotals.maintenance,
      color: "bg-orange-500",
      description: "RV repairs, oil changes, and upkeep",
      recommendations: ["Regular maintenance checks", "Learn basic repairs", "Keep emergency fund"]
    },
    {
      name: "Emergency Fund",
      key: "emergency",
      icon: <AlertTriangle className="w-5 h-5" />,
      budgeted: budgetCategories.emergency,
      spent: categoryTotals.emergency,
      color: "bg-yellow-500",
      description: "Unexpected expenses and emergencies",
      recommendations: ["Keep 10% of budget", "Emergency roadside assistance", "Emergency fund access"]
    }
  ];

  const handleAddExpense = () => {
    if (!newExpense.amount || !newExpense.description) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    addExpenseMutation.mutate({
      tripId,
      category: newExpense.category,
      amount: parseFloat(newExpense.amount),
      description: newExpense.description,
      date: newExpense.date,
      location: newExpense.location || undefined,
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString + 'T00:00:00').toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  const getCategoryDisplayName = (category: string) => {
    const categoryMap: { [key: string]: string } = {
      fuel: "Fuel",
      campgrounds: "Campgrounds", 
      food: "Food & Dining",
      activities: "Activities",
      maintenance: "Maintenance",
      emergency: "Emergency"
    };
    return categoryMap[category] || category;
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return "bg-red-500";
    if (percentage >= 75) return "bg-yellow-500";
    return "bg-green-500";
  };

  if (isLoading) {
    return (
      <div className="unified-tab-content">
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-forest-600 mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading budget data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="unified-tab-content">
      <div className="unified-tab-header">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-forest-600" />
          <h2 className="unified-text-h2">Interactive Budget Planner</h2>
        </div>
        <p className="unified-text-muted">
          Smart budget tracking with cost estimation, spending analysis, and financial planning tools for your RV adventure
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 gap-1 h-auto min-h-[80px] lg:min-h-[40px] p-1">
          <TabsTrigger value="planner" className="text-xs sm:text-sm px-2 py-2 h-auto min-h-[36px]">Budget Planner</TabsTrigger>
          <TabsTrigger value="tracking" className="text-xs sm:text-sm px-2 py-2 h-auto min-h-[36px]">Expense Tracking</TabsTrigger>
          <TabsTrigger value="analytics" className="text-xs sm:text-sm px-2 py-2 h-auto min-h-[36px]">Analytics</TabsTrigger>
          <TabsTrigger value="scenarios" className="text-xs sm:text-sm px-2 py-2 h-auto min-h-[36px]">Scenarios</TabsTrigger>
        </TabsList>

        <TabsContent value="planner" className="space-y-6">
          {/* Budget Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Budget</p>
                    <p className="text-2xl font-bold">${totalBudget.toLocaleString()}</p>
                  </div>
                  <Target className="h-8 w-8 text-forest-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Spent</p>
                    <p className="text-2xl font-bold">${totalSpent.toLocaleString()}</p>
                  </div>
                  <CreditCard className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Remaining</p>
                    <p className={`text-2xl font-bold ${remainingBudget >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ${remainingBudget.toLocaleString()}
                    </p>
                  </div>
                  {remainingBudget >= 0 ? 
                    <TrendingUp className="h-8 w-8 text-green-600" /> : 
                    <TrendingDown className="h-8 w-8 text-red-600" />
                  }
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Daily Rate</p>
                    <p className="text-2xl font-bold">${dailySpendRate.toFixed(0)}</p>
                  </div>
                  <Calendar className="h-8 w-8 text-purple-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Budget Progress */}
          <Card>
            <CardHeader>
              <CardTitle>Budget Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Overall Progress</span>
                  <span className="text-sm text-muted-foreground">{spentPercentage.toFixed(1)}%</span>
                </div>
                <Progress value={spentPercentage} className="w-full" />
                {spentPercentage > 100 && (
                  <p className="text-sm text-red-600">⚠️ Budget exceeded by ${(totalSpent - totalBudget).toLocaleString()}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Budget Alerts */}
          {budgetAlerts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-600" />
                  Budget Alerts
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {budgetAlerts.map((alert, index) => (
                    <div key={index} className={`p-4 rounded-lg border-l-4 ${
                      alert.type === 'danger' ? 'border-red-500 bg-red-50' :
                      alert.type === 'warning' ? 'border-yellow-500 bg-yellow-50' :
                      'border-blue-500 bg-blue-50'
                    }`}>
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium">{alert.message}</p>
                          {alert.action && (
                            <p className="text-sm text-muted-foreground mt-1">{alert.action}</p>
                          )}
                        </div>
                        <Badge variant={alert.type === 'danger' ? 'destructive' : 'secondary'}>
                          {alert.type}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Category Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Category Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {enhancedCategories.map((category) => {
                  const percentage = category.budgeted > 0 ? (category.spent / category.budgeted) * 100 : 0;
                  return (
                    <div key={category.key} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {category.icon}
                          <span className="font-medium">{category.name}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">
                            ${category.spent.toLocaleString()} / ${category.budgeted.toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground">{percentage.toFixed(1)}%</p>
                        </div>
                      </div>
                      <Progress 
                        value={Math.min(percentage, 100)} 
                        className={`w-full ${getProgressColor(percentage)}`}
                      />
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tracking" className="space-y-6">
          {/* Add New Expense */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Add New Expense
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="amount">Amount ($)</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={newExpense.amount}
                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={newExpense.category}
                    onValueChange={(value) => setNewExpense({ ...newExpense, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fuel">Fuel & Diesel</SelectItem>
                      <SelectItem value="campgrounds">Campgrounds</SelectItem>
                      <SelectItem value="food">Food & Dining</SelectItem>
                      <SelectItem value="activities">Activities</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                      <SelectItem value="emergency">Emergency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div>
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  placeholder="What was this expense for?"
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={newExpense.date}
                    onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="location">Location (Optional)</Label>
                  <Input
                    id="location"
                    placeholder="e.g., Yellowstone, Salt Lake City"
                    value={newExpense.location}
                    onChange={(e) => setNewExpense({ ...newExpense, location: e.target.value })}
                  />
                </div>
              </div>
              
              <Button 
                onClick={handleAddExpense}
                disabled={addExpenseMutation.isPending}
                className="w-full"
              >
                {addExpenseMutation.isPending ? 'Adding...' : 'Add Expense'}
              </Button>
            </CardContent>
          </Card>

          {/* Recent Expenses */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              {expenses.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No expenses recorded yet.</p>
                  <p className="text-sm text-muted-foreground">Start tracking your RV trip expenses above.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {expenses.slice(0, 10).map((expense) => (
                    <div key={expense.id} className="flex items-center justify-between p-3 rounded-lg border">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-full bg-muted">
                          {expense.category === 'fuel' && <Fuel className="w-4 h-4" />}
                          {expense.category === 'campgrounds' && <Home className="w-4 h-4" />}
                          {expense.category === 'food' && <Utensils className="w-4 h-4" />}
                          {expense.category === 'activities' && <Mountain className="w-4 h-4" />}
                          {expense.category === 'maintenance' && <Wrench className="w-4 h-4" />}
                          {expense.category === 'emergency' && <AlertTriangle className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="font-medium">{expense.description}</p>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>{getCategoryDisplayName(expense.category)}</span>
                            <span>•</span>
                            <span>{formatDate(expense.date)}</span>
                            {expense.location && (
                              <>
                                <span>•</span>
                                <span>{expense.location}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">${expense.amount.toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                  {expenses.length > 10 && (
                    <p className="text-center text-sm text-muted-foreground pt-4">
                      Showing 10 of {expenses.length} expenses
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Spending Trend */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Spending Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span>Daily Average</span>
                    <span className="font-bold">${dailySpendRate.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Projected Total</span>
                    <span className="font-bold">${projectedTotal.toFixed(0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Budget Variance</span>
                    <span className={`font-bold ${(projectedTotal - totalBudget) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {(projectedTotal - totalBudget) > 0 ? '+' : ''}${(projectedTotal - totalBudget).toFixed(0)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Category Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="w-5 h-5" />
                  Category Distribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {enhancedCategories.map((category) => {
                    const categoryPercentage = totalSpent > 0 ? (category.spent / totalSpent) * 100 : 0;
                    return (
                      <div key={category.key} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {category.icon}
                          <span className="text-sm">{category.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{categoryPercentage.toFixed(1)}%</span>
                          <div className={`w-3 h-3 rounded ${category.color}`}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Budget Efficiency */}
          <Card>
            <CardHeader>
              <CardTitle>Budget Efficiency Tips</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {enhancedCategories.map((category) => (
                  <div key={category.key} className="p-4 rounded-lg border">
                    <div className="flex items-center gap-2 mb-2">
                      {category.icon}
                      <h4 className="font-medium">{category.name}</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{category.description}</p>
                    <div className="space-y-1">
                      {category.recommendations?.map((tip, index) => (
                        <p key={index} className="text-sm text-muted-foreground">• {tip}</p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scenarios" className="space-y-6">
          {/* Budget Scenarios */}
          <Card>
            <CardHeader>
              <CardTitle>Budget Scenarios</CardTitle>
              <p className="text-sm text-muted-foreground">
                Choose a budget scenario that matches your travel style and preferences
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {budgetScenarios.map((scenario) => (
                  <Card key={scenario.id} className={`cursor-pointer transition-colors ${
                    budgetMode === scenario.id ? 'ring-2 ring-forest-600' : 'hover:bg-muted/50'
                  }`}>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <h3 className="font-semibold mb-2">{scenario.name}</h3>
                        <p className="text-sm text-muted-foreground mb-4">{scenario.description}</p>
                        <p className="text-2xl font-bold mb-4">
                          ${Object.values(scenario.categories).reduce((sum, amount) => sum + amount, 0).toLocaleString()}
                        </p>
                        <Button
                          onClick={() => applyBudgetScenario(scenario)}
                          variant={budgetMode === scenario.id ? "default" : "outline"}
                          className="w-full"
                        >
                          {budgetMode === scenario.id ? 'Active' : 'Apply Scenario'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Custom Budget Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Custom Budget Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <Label>Daily Budget Target</Label>
                  <span className="font-bold">${dailyBudget[0]}</span>
                </div>
                <Slider
                  value={dailyBudget}
                  onValueChange={setDailyBudget}
                  max={300}
                  min={50}
                  step={10}
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-muted-foreground mt-2">
                  <span>$50/day</span>
                  <span>$300/day</span>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <Label>Category Budget Allocation</Label>
                {enhancedCategories.map((category) => (
                  <div key={category.key} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {category.icon}
                        <span className="text-sm font-medium">{category.name}</span>
                      </div>
                      <span className="text-sm font-bold">${budgetCategories[category.key]}</span>
                    </div>
                    <Slider
                      value={[budgetCategories[category.key]]}
                      onValueChange={(value) => setBudgetCategories(prev => ({ ...prev, [category.key]: value[0] }))}
                      max={2000}
                      min={0}
                      step={50}
                      className="w-full"
                    />
                  </div>
                ))}
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div>
                  <Label>Budget Alerts</Label>
                  <p className="text-sm text-muted-foreground">Get notified when spending approaches limits</p>
                </div>
                <Switch
                  checked={enableAlerts}
                  onCheckedChange={setEnableAlerts}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}