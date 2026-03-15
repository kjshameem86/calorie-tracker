
import React, { useState } from 'react';
import type { DailySummary, FoodItem } from '../types';
import { INITIAL_FOOD_DATABASE } from '../constants';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface StatsDashboardProps {
  history: DailySummary[];
}

const StatsDashboard: React.FC<StatsDashboardProps> = ({ history }) => {
  const [view, setView] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const calculateStats = (days: number) => {
    const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date)).slice(0, days);
    
    let totalCals = 0;
    let totalProtein = 0;
    let totalBurned = 0;

    sorted.forEach(day => {
      totalBurned += day.caloriesBurned;
      day.logs.forEach(log => {
        const food = INITIAL_FOOD_DATABASE.find(f => f.id === log.foodId);
        if (food) {
          totalCals += food.calories * log.quantity;
          totalProtein += food.protein * log.quantity;
        }
      });
    });

    const avgCals = sorted.length ? Math.round(totalCals / sorted.length) : 0;
    const avgProtein = sorted.length ? (totalProtein / sorted.length).toFixed(1) : '0';

    return { avgCals, avgProtein, totalCals, totalProtein, totalBurned, count: sorted.length };
  };

  const getDayCalories = (day: DailySummary) => {
    return day.logs.reduce((acc, log) => {
      const food = INITIAL_FOOD_DATABASE.find(f => f.id === log.foodId);
      return acc + (food ? food.calories * log.quantity : 0);
    }, 0);
  };

  const getDayProtein = (day: DailySummary) => {
    return day.logs.reduce((acc, log) => {
      const food = INITIAL_FOOD_DATABASE.find(f => f.id === log.foodId);
      return acc + (food ? food.protein * log.quantity : 0);
    }, 0);
  };

  const weekly = calculateStats(7);
  const monthly = calculateStats(30);

  const chartData = [...history]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7)
    .map(day => {
      const consumed = getDayCalories(day);
      return {
        date: day.date.split('-').slice(1).join('/'),
        consumed,
        burned: day.caloriesBurned
      };
    });

  // Detailed Breakdown Logic
  const dailyData = [...history].sort((a, b) => b.date.localeCompare(a.date));

  const weeklyData = history.reduce((acc: any[], day) => {
    const d = new Date(day.date);
    const dayOfWeek = d.getDay();
    const diff = d.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Monday start
    const monday = new Date(d.setDate(diff)).toISOString().split('T')[0];
    
    const existing = acc.find(w => w.weekStart === monday);
    const calories = getDayCalories(day);
    const protein = getDayProtein(day);

    if (existing) {
      existing.calories += calories;
      existing.protein += protein;
      existing.burned += day.caloriesBurned;
      existing.days += 1;
    } else {
      acc.push({ weekStart: monday, calories, protein, burned: day.caloriesBurned, days: 1 });
    }
    return acc;
  }, []).sort((a, b) => b.weekStart.localeCompare(a.weekStart));

  const monthlyData = history.reduce((acc: any[], day) => {
    const month = day.date.substring(0, 7); // YYYY-MM
    const existing = acc.find(m => m.month === month);
    const calories = getDayCalories(day);
    const protein = getDayProtein(day);

    if (existing) {
      existing.calories += calories;
      existing.protein += protein;
      existing.burned += day.caloriesBurned;
      existing.days += 1;
    } else {
      acc.push({ month, calories, protein, burned: day.caloriesBurned, days: 1 });
    }
    return acc;
  }, []).sort((a, b) => b.month.localeCompare(a.month));

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatMonth = (monthStr: string) => {
    const [year, month] = monthStr.split('-');
    const d = new Date(parseInt(year), parseInt(month) - 1);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Weekly Stats */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h3 className="text-gray-900 font-bold text-lg mb-4 flex items-center gap-2">
          <span className="w-2 h-6 bg-indigo-600 rounded-full"></span>
          Weekly Summary (Last 7 Days)
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-50 p-4 rounded-xl">
            <div className="text-xs text-gray-500 uppercase font-bold">Total Intake</div>
            <div className="text-xl font-black text-gray-900">{weekly.totalCals} <small className="text-xs font-normal">kcal</small></div>
          </div>
          <div className="bg-gray-50 p-4 rounded-xl">
            <div className="text-xs text-gray-500 uppercase font-bold">Total Protein</div>
            <div className="text-xl font-black text-gray-900">{weekly.totalProtein.toFixed(0)} <small className="text-xs font-normal">g</small></div>
          </div>
          <div className="bg-gray-50 p-4 rounded-xl">
            <div className="text-xs text-gray-500 uppercase font-bold">Total Burned</div>
            <div className="text-xl font-black text-gray-900">{weekly.totalBurned} <small className="text-xs font-normal">kcal</small></div>
          </div>
          <div className="bg-gray-50 p-4 rounded-xl">
            <div className="text-xs text-gray-500 uppercase font-bold">Avg Intake</div>
            <div className="text-xl font-black text-indigo-600">{weekly.avgCals} <small className="text-xs font-normal">kcal</small></div>
          </div>
        </div>
      </div>

      {/* Monthly Stats */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h3 className="text-gray-900 font-bold text-lg mb-4 flex items-center gap-2">
          <span className="w-2 h-6 bg-green-600 rounded-full"></span>
          Monthly Summary (Last 30 Days)
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="bg-green-50 p-4 rounded-xl border border-green-100 text-center">
            <div className="text-xs text-green-700 uppercase font-bold">Total Calories</div>
            <div className="text-2xl font-black text-green-900">{monthly.totalCals}</div>
          </div>
          <div className="bg-green-50 p-4 rounded-xl border border-green-100 text-center">
            <div className="text-xs text-green-700 uppercase font-bold">Total Protein</div>
            <div className="text-2xl font-black text-green-900">{monthly.totalProtein.toFixed(0)}g</div>
          </div>
          <div className="bg-green-50 p-4 rounded-xl border border-green-100 text-center">
            <div className="text-xs text-green-700 uppercase font-bold">Net Burned</div>
            <div className="text-2xl font-black text-green-900">{monthly.totalBurned}</div>
          </div>
        </div>
      </div>

      {/* Detailed Breakdown */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h3 className="text-lg font-bold">Detailed History</h3>
          <div className="flex bg-gray-100 p-1 rounded-xl">
            <button
              onClick={() => setView('daily')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${view === 'daily' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'}`}
            >
              Daily
            </button>
            <button
              onClick={() => setView('weekly')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${view === 'weekly' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'}`}
            >
              Weekly
            </button>
            <button
              onClick={() => setView('monthly')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${view === 'monthly' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'}`}
            >
              Monthly
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {view === 'daily' && dailyData.map(day => (
            <div key={day.date} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
              <div>
                <p className="text-sm font-bold text-gray-900">{formatDate(day.date)}</p>
                <p className="text-[10px] text-gray-500 uppercase font-bold">{day.logs.length} entries logged</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-black text-indigo-600">{getDayCalories(day)} <small className="text-[10px] font-normal text-gray-400">kcal</small></p>
                <p className="text-[10px] text-gray-500 font-bold">{getDayProtein(day).toFixed(1)}g Protein</p>
              </div>
            </div>
          ))}

          {view === 'weekly' && weeklyData.map(week => (
            <div key={week.weekStart} className="flex items-center justify-between p-4 bg-indigo-50 rounded-xl border border-indigo-100">
              <div>
                <p className="text-sm font-bold text-indigo-900">Week of {formatDate(week.weekStart)}</p>
                <p className="text-[10px] text-indigo-500 uppercase font-bold">{week.days} days active</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-black text-indigo-700">{week.calories} <small className="text-[10px] font-normal text-indigo-400">kcal</small></p>
                <p className="text-[10px] text-indigo-500 font-bold">{week.protein.toFixed(0)}g Protein • {week.burned} kcal burned</p>
              </div>
            </div>
          ))}

          {view === 'monthly' && monthlyData.map(month => (
            <div key={month.month} className="flex items-center justify-between p-4 bg-green-50 rounded-xl border border-green-100">
              <div>
                <p className="text-sm font-bold text-green-900">{formatMonth(month.month)}</p>
                <p className="text-[10px] text-green-500 uppercase font-bold">{month.days} days active</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-black text-green-700">{month.calories} <small className="text-[10px] font-normal text-green-400">kcal</small></p>
                <p className="text-[10px] text-green-500 font-bold">{month.protein.toFixed(0)}g Protein • {month.burned} kcal burned</p>
              </div>
            </div>
          ))}

          {history.length === 0 && (
            <div className="text-center py-10 text-gray-400">
              No history data available yet.
            </div>
          )}
        </div>
      </div>

      {/* Chart Section */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h3 className="text-lg font-bold mb-6">Calorie Trends (Last 7 Days)</h3>
        <div className="h-64">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="consumed" fill="#4f46e5" radius={[4, 4, 0, 0]} name="Consumed" />
                <Bar dataKey="burned" fill="#ef4444" radius={[4, 4, 0, 0]} name="Burned" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              Start logging data to see your progress chart
            </div>
          )}
        </div>
      </div>

      <div className="text-center text-xs text-gray-400">
        All data is securely synced to your cloud profile and accessible from any device.
      </div>
    </div>
  );
};

export default StatsDashboard;



