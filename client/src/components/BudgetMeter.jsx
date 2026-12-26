import React from 'react';
import { AlertCircle, CheckCircle2, TrendingUp } from 'lucide-react';
import { formatPrice } from '../utils/currency';

export default function BudgetMeter({ targetBudget, currentTotal, itemsCount = 0 }) {
  if (!targetBudget || targetBudget <= 0) return null;

  const percentage = Math.round((currentTotal / targetBudget) * 100);
  const isOverBudget = currentTotal > targetBudget;
  const isNearBudget = percentage >= 85 && !isOverBudget;
  const diff = Math.abs(currentTotal - targetBudget);

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-blush-200 shadow-soft transition-all">
      {/* Top Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-semibold text-stone-500">
            Hamper Budget Tracker
          </span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-blush-100 text-burgundy-900 font-bold">
            {itemsCount} {itemsCount === 1 ? 'item' : 'items'}
          </span>
        </div>
        <div className="text-right">
          <span className="text-xs text-stone-500 mr-1.5">Target:</span>
          <span className="text-sm font-bold text-stone-800">{formatPrice(targetBudget)}</span>
        </div>
      </div>

      {/* Progress Bar Container */}
      <div className="relative w-full h-3.5 bg-blush-100 rounded-full overflow-hidden mb-2.5">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isOverBudget
              ? 'bg-gradient-to-r from-amber-500 to-rose-600'
              : isNearBudget
              ? 'bg-gradient-to-r from-amber-400 to-amber-500'
              : 'bg-gradient-to-r from-blush-400 to-emerald-500'
          }`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>

      {/* Breakdown and Status Alerts */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1.5">
        <div>
          <span className="text-stone-600">Current Hamper Value: </span>
          <span className="font-bold text-burgundy-950 font-serif text-sm">
            {formatPrice(currentTotal)}
          </span>
        </div>

        {isOverBudget ? (
          <div className="flex items-center gap-1.5 text-rose-700 font-semibold bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Over budget by {formatPrice(diff)} (You can still checkout!)</span>
          </div>
        ) : isNearBudget ? (
          <div className="flex items-center gap-1.5 text-amber-700 font-medium">
            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
            <span>Almost at target! {formatPrice(diff)} remaining</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{formatPrice(diff)} remaining within your budget</span>
          </div>
        )}
      </div>
    </div>
  );
}
