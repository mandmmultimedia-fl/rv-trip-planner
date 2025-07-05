import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Plus, Fuel, MapPin, Utensils, Mountain, PiggyBank, DollarSign } from "lucide-react";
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
}

export default function BudgetTab({ tripId }: BudgetTabProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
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
      const response = await apiRequest("POST", "/api/expenses", expenseData);
      return response.json();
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

  const calculateCategoryTotals = () => {
    const totals: { [key: string]: number } = {
      fuel: 0,
      campgrounds: 0,
      food: 0,
      activities: 0,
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
  const totalBudget = trip?.estimatedBudget || 3250;
  const totalSpent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const remainingBudget = totalBudget - totalSpent;
  const spentPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  const budgetCategories: BudgetCategory[] = [
    {
      name: "Fuel",
      key: "fuel",
      icon: <Fuel className="w-4 h-4" />,
      budgeted: 1290,
      spent: categoryTotals.fuel,
      color: "bg-red-100 text-red-600"
    },
    {
      name: "Campgrounds",
      key: "campgrounds",
      icon: <MapPin className="w-4 h-4" />,
      budgeted: 400,
      spent: categoryTotals.campgrounds,
      color: "bg-green-100 text-green-600"
    },
    {
      name: "Food & Dining",
      key: "food",
      icon: <Utensils className="w-4 h-4" />,
      budgeted: 700,
      spent: categoryTotals.food,
      color: "bg-orange-100 text-orange-600"
    },
    {
      name: "Activities",
      key: "activities",
      icon: <Mountain className="w-4 h-4" />,
      budgeted: 500,
      spent: categoryTotals.activities,
      color: "bg-purple-100 text-purple-600"
    },
    {
      name: "Emergency Fund",
      key: "emergency",
      icon: <PiggyBank className="w-4 h-4" />,
      budgeted: 360,
      spent: categoryTotals.emergency,
      color: "bg-gray-100 text-gray-600"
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
      campgrounds: "Campground", 
      food: "Food",
      activities: "Activities",
      emergency: "Emergency"
    };
    return categoryMap[category] || category;
  };

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="bg-gray-200 animate-pulse rounded-lg h-32"></div>
          <div className="bg-gray-200 animate-pulse rounded-lg h-64"></div>
        </div>
        <div className="space-y-4">
          <div className="bg-gray-200 animate-pulse rounded-lg h-48"></div>
          <div className="bg-gray-200 animate-pulse rounded-lg h-48"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="unified-tab-content">
      <div className="unified-grid-2">
        {/* Budget Overview */}
        <div className="unified-section">
          <h3 className="unified-section-title mb-4">Budget Overview</h3>
        
        {/* Total Budget Card */}
        <Card className="bg-gradient-to-r from-forest to-sky text-white mb-6">
          <CardContent className="p-6">
            <h4 className="text-lg font-semibold mb-2">Total Trip Budget</h4>
            <div className="text-3xl font-bold mb-2">${totalBudget.toLocaleString()}</div>
            <div className="flex items-center justify-between text-sm mb-3">
              <span>Spent: ${totalSpent.toLocaleString()}</span>
              <span>Remaining: ${remainingBudget.toLocaleString()}</span>
            </div>
            <Progress value={spentPercentage} className="h-2" />
          </CardContent>
        </Card>

        {/* Budget Categories */}
        <Card>
          <CardHeader>
            <CardTitle>Budget Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {budgetCategories.map((category) => {
                const usedPercentage = category.budgeted > 0 ? (category.spent / category.budgeted) * 100 : 0;
                
                return (
                  <div key={category.key} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`rounded-lg p-2 ${category.color}`}>
                        {category.icon}
                      </div>
                      <div>
                        <div className="font-medium">{category.name}</div>
                        <div className="text-sm text-gray-600">
                          ${category.budgeted.toLocaleString()} budgeted
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">${category.spent.toLocaleString()}</div>
                      <div className="text-sm text-gray-600">
                        {Math.round(usedPercentage)}% used
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Expense Tracking */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-gray-900">Expense Tracking</h3>
          <Button 
            onClick={handleAddExpense}
            disabled={addExpenseMutation.isPending}
            className="bg-forest hover:bg-forest/90 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Expense
          </Button>
        </div>

        {/* Recent Expenses */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Recent Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {expenses.slice(0, 5).map((expense) => (
                <div key={expense.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
                  <div>
                    <div className="font-medium">{expense.description}</div>
                    <div className="text-sm text-gray-600">
                      {expense.location && `${expense.location} • `}
                      {formatDate(expense.date)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">${expense.amount.toFixed(2)}</div>
                    <div className="text-xs text-gray-500">
                      {getCategoryDisplayName(expense.category)}
                    </div>
                  </div>
                </div>
              ))}
              
              {expenses.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <DollarSign className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No expenses recorded yet</p>
                  <p className="text-sm">Start tracking your trip expenses</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Add Expense Form */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Add Expense</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="amount">Amount</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-gray-500">$</span>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      className="pl-8"
                      value={newExpense.amount}
                      onChange={(e) => setNewExpense(prev => ({ ...prev, amount: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select 
                    value={newExpense.category} 
                    onValueChange={(value) => setNewExpense(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fuel">Fuel</SelectItem>
                      <SelectItem value="campgrounds">Campgrounds</SelectItem>
                      <SelectItem value="food">Food & Dining</SelectItem>
                      <SelectItem value="activities">Activities</SelectItem>
                      <SelectItem value="emergency">Emergency Fund</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  placeholder="What did you spend money on?"
                  value={newExpense.description}
                  onChange={(e) => setNewExpense(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={newExpense.date}
                    onChange={(e) => setNewExpense(prev => ({ ...prev, date: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="location">Location (optional)</Label>
                  <Input
                    id="location"
                    placeholder="Where was this expense?"
                    value={newExpense.location}
                    onChange={(e) => setNewExpense(prev => ({ ...prev, location: e.target.value }))}
                  />
                </div>
              </div>

              <Button 
                onClick={handleAddExpense}
                disabled={addExpenseMutation.isPending}
                className="w-full bg-forest hover:bg-forest/90 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                {addExpenseMutation.isPending ? "Adding..." : "Add Expense"}
              </Button>
            </div>
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  );
}
