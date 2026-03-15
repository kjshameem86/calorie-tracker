
import React, { useState } from 'react';

const BMICalculator: React.FC = () => {
  const [weight, setWeight] = useState<string>('');
  const [height, setHeight] = useState<string>('');
  const [bmi, setBmi] = useState<number | null>(null);

  const calculate = () => {
    const w = parseFloat(weight);
    const h = parseFloat(height) / 100; // cm to m
    if (w > 0 && h > 0) {
      setBmi(parseFloat((w / (h * h)).toFixed(1)));
    }
  };

  const getStatus = (val: number) => {
    if (val < 18.5) return { label: 'Underweight', color: 'text-blue-500' };
    if (val < 25) return { label: 'Normal', color: 'text-green-500' };
    if (val < 30) return { label: 'Overweight', color: 'text-yellow-500' };
    return { label: 'Obese', color: 'text-red-500' };
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
        <span className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">⚖️</span>
        BMI Calculator
      </h2>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Weight (kg)</label>
          <input
            type="number"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
            placeholder="e.g. 70"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Height (cm)</label>
          <input
            type="number"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
            placeholder="e.g. 175"
          />
        </div>
      </div>
      <button
        onClick={calculate}
        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl transition-all"
      >
        Calculate BMI
      </button>

      {bmi !== null && (
        <div className="mt-6 p-4 bg-indigo-50 rounded-xl text-center">
          <div className="text-sm text-indigo-600 font-medium">Your BMI is</div>
          <div className="text-4xl font-black text-indigo-900 my-1">{bmi}</div>
          <div className={`font-bold ${getStatus(bmi).color}`}>
            {getStatus(bmi).label}
          </div>
        </div>
      )}
    </div>
  );
};

export default BMICalculator;
