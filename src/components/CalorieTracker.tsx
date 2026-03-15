
import React, { useState, useMemo } from 'react';
import type { FoodItem, LogEntry, DailySummary } from '../types';
import { MealType} from '../types';
import { INITIAL_FOOD_DATABASE } from '../constants';

interface CalorieTrackerProps {
  currentDate: string;
  onUpdateSummary: (summary: DailySummary) => void;
  summary: DailySummary;
}

const CalorieTracker: React.FC<CalorieTrackerProps> = ({ currentDate, onUpdateSummary, summary }) => {
  const [selectedMeal, setSelectedMeal] = useState<MealType>(MealType.BREAKFAST);
  const sortedFoodDatabase = useMemo(() => {
    return [...INITIAL_FOOD_DATABASE].sort((a, b) => a.name.localeCompare(b.name));
  }, []);
  
  const [selectedFoodId, setSelectedFoodId] = useState<string>(sortedFoodDatabase[0].id);
  const [quantity, setQuantity] = useState<number>(1);
  const [burnInput, setBurnInput] = useState<string>(summary.caloriesBurned.toString());

  const addEntry = () => {
    if (quantity <= 0) return;
    
    const newLog: LogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      date: currentDate,
      mealType: selectedMeal,
      foodId: selectedFoodId,
      quantity: quantity
    };

    const updatedSummary = {
      ...summary,
      logs: [...summary.logs, newLog]
    };
    onUpdateSummary(updatedSummary);
    setQuantity(1);
  };

  const removeEntry = (id: string) => {
    const updatedSummary = {
      ...summary,
      logs: summary.logs.filter(l => l.id !== id)
    };
    onUpdateSummary(updatedSummary);
  };

  const handleBurnChange = (val: string) => {
    setBurnInput(val);
    const num = parseInt(val) || 0;
    onUpdateSummary({ ...summary, caloriesBurned: num });
  };

  const getMealTotal = (type: MealType) => {
    return summary.logs
      .filter(l => l.mealType === type)
      .reduce((acc, l) => {
        const food = INITIAL_FOOD_DATABASE.find(f => f.id === l.foodId);
        if (food) {
          acc.calories += food.calories * l.quantity;
          acc.protein += food.protein * l.quantity;
        }
        return acc;
      }, { calories: 0, protein: 0 });
  };

  const totalConsumed = summary.logs.reduce((acc, l) => {
    const food = INITIAL_FOOD_DATABASE.find(f => f.id === l.foodId);
    if (food) {
      acc.calories += food.calories * l.quantity;
      acc.protein += food.protein * l.quantity;
    }
    return acc;
  }, { calories: 0, protein: 0 });

  const netBalance = totalConsumed.calories - summary.caloriesBurned;
  const selectedFood = INITIAL_FOOD_DATABASE.find(f => f.id === selectedFoodId);

  return (
    <div className="space-y-6">
      {/* Input Section */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <span className="p-2 bg-orange-100 text-orange-600 rounded-lg">🍽️</span>
          Add Food Entry
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-3">
            <label className="block text-sm font-medium text-gray-600 mb-1">Select Meal</label>
            <select
              value={selectedMeal}
              onChange={(e) => setSelectedMeal(e.target.value as MealType)}
              className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50"
            >
              {Object.values(MealType).map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-4">
            <label className="block text-sm font-medium text-gray-600 mb-1">Food Item</label>
            <select
              value={selectedFoodId}
              onChange={(e) => setSelectedFoodId(e.target.value)}
              className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50"
            >
              {sortedFoodDatabase.map(food => (
                <option key={food.id} value={food.id}>{food.name}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-600 mb-1">Qty/Portion</label>
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={quantity}
              onChange={(e) => setQuantity(parseFloat(e.target.value))}
              className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50"
            />
          </div>
          <div className="md:col-span-3">
            <button
              onClick={addEntry}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 rounded-xl transition-all shadow-md active:scale-95"
            >
              Add to Log
            </button>
          </div>
        </div>
        {selectedFood && (
          <p className="mt-3 text-xs text-gray-400 font-medium ml-1">
            Entry value: <span className="text-orange-600">{(selectedFood.calories * quantity).toFixed(0)} kcal</span> | <span className="text-orange-600">{(selectedFood.protein * quantity).toFixed(1)}g Protein</span>
          </p>
        )}
      </div>

      {/* Burned Section */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <span className="p-2 bg-red-100 text-red-600 rounded-lg">🔥</span>
          Exercise / Cardio
        </h2>
        <div className="flex gap-4 items-center">
          <div className="flex-1">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Calories Burned Today</label>
            <input
              type="number"
              value={burnInput}
              onChange={(e) => handleBurnChange(e.target.value)}
              placeholder="e.g. 500"
              className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-red-500 bg-gray-50"
            />
          </div>
          <div className="text-sm text-gray-500 font-medium self-end mb-4">kcal</div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 text-center">
          <div className="text-sm text-gray-500 mb-1 font-medium uppercase tracking-tighter">Total Calories</div>
          <div className="text-3xl font-black text-gray-900">{totalConsumed.calories.toFixed(0)} <small className="text-sm font-normal text-gray-400">kcal</small></div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 text-center">
          <div className="text-sm text-gray-500 mb-1 font-medium uppercase tracking-tighter">Daily Protein</div>
          <div className="text-3xl font-black text-indigo-600">{totalConsumed.protein.toFixed(1)} <small className="text-sm font-normal text-gray-400">g</small></div>
        </div>
        <div className={`p-6 rounded-2xl shadow-sm border text-center transition-all duration-500 ${netBalance >= 0 ? 'bg-orange-50 border-orange-200' : 'bg-green-50 border-green-200'}`}>
          <div className="text-sm text-gray-600 mb-1 font-medium uppercase tracking-tighter">Net Balance</div>
          <div className={`text-3xl font-black ${netBalance >= 0 ? 'text-orange-700' : 'text-green-700'}`}>
            {Math.abs(Math.round(netBalance))} <small className="text-sm font-normal opacity-70">kcal</small>
          </div>
          <div className="text-[10px] font-black uppercase tracking-widest mt-1">
            {netBalance >= 0 ? 'Surplus (Lean Bulk)' : 'Deficit (Cutting)'}
          </div>
        </div>
      </div>

      {/* History List */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 bg-gray-50/50">
          <h3 className="font-black text-gray-800 tracking-tight text-lg underline decoration-orange-500 decoration-4 underline-offset-4">Today's Diary</h3>
        </div>
        <div className="divide-y divide-gray-100">
          {Object.values(MealType).map(meal => {
            const mealLogs = summary.logs.filter(l => l.mealType === meal);
            const mealTotals = getMealTotal(meal);
            if (mealLogs.length === 0) return null;

            return (
              <div key={meal} className="p-6 hover:bg-gray-50/30 transition-colors">
                <div className="flex justify-between items-center mb-5">
                  <h4 className="font-black text-indigo-600 uppercase text-xs tracking-[0.2em]">{meal}</h4>
                  <div className="flex gap-3 text-[10px] font-black">
                    <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded-md">{mealTotals.calories.toFixed(0)} KCAL</span>
                    <span className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded-md">{mealTotals.protein.toFixed(1)}G PROTEIN</span>
                  </div>
                </div>
                <div className="space-y-3">
                  {mealLogs.map(log => {
                    const food = INITIAL_FOOD_DATABASE.find(f => f.id === log.foodId);
                    return (
                      <div key={log.id} className="flex justify-between items-center bg-white border border-gray-100 p-4 rounded-2xl group hover:border-orange-200 hover:shadow-sm transition-all">
                        <div className="flex flex-col">
                          <span className="font-bold text-gray-800 text-sm">{food?.name}</span>
                          <span className="text-[10px] text-gray-400 font-black uppercase tracking-tighter">Qty: <span className="text-indigo-500">{log.quantity}</span></span>
                        </div>
                        <div className="flex items-center gap-5">
                          <div className="text-right">
                            <div className="font-black text-gray-900 text-sm">{((food?.calories || 0) * log.quantity).toFixed(0)} kcal</div>
                            <div className="text-[10px] text-gray-400 font-bold tracking-tight">{((food?.protein || 0) * log.quantity).toFixed(1)}g Pro</div>
                          </div>
                          <button
                            onClick={() => removeEntry(log.id)}
                            className="w-8 h-8 flex items-center justify-center rounded-full text-gray-300 hover:bg-red-50 hover:text-red-500 transition-all"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {summary.logs.length === 0 && (
            <div className="p-20 text-center">
              <div className="text-5xl mb-6 opacity-40">🥙</div>
              <p className="text-gray-400 font-bold text-lg">No entries yet.</p>
              <p className="text-xs text-gray-300 mt-2 font-medium uppercase tracking-widest">Select food items above to get started</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CalorieTracker;
