import { useState } from 'react';
import { ChevronRight, Utensils } from 'lucide-react';
import { ActivityFilter, ActivityRecord } from '../types/makan';
import { formatRM } from '../utils/calculations';

interface ActivityViewProps {
  activities: ActivityRecord[];
  onSelectActivity: (activity: ActivityRecord) => void;
}

export function ActivityView({ activities, onSelectActivity }: ActivityViewProps) {
  const [filter, setFilter] = useState<ActivityFilter>('all');

  const filtered = activities.filter((act) => {
    if (filter === 'pending') return act.status === 'Pending';
    if (filter === 'settled') return act.status === 'Settled';
    return true;
  });

  const totalSplitted = activities.reduce((sum, a) => sum + a.amount, 0);
  const totalPending = activities.reduce((sum, a) => sum + a.pendingAmount, 0);
  const reimbursed = Math.max(0, totalSplitted - totalPending);
  const reimbursedPct = totalSplitted > 0 ? Math.round((reimbursed / totalSplitted) * 100) : 100;

  return (
    <div className="space-y-6 animate-auth-fade">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
        <div>
          <p className="text-xs font-medium text-ios-secondary">Ledger & History</p>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-black">
            Recent Activity
          </h1>
        </div>

        {/* Interactive Segmented Filter */}
        <div className="bg-gray-200/80 p-1 rounded-xl flex items-center w-full sm:w-auto">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Pending' },
              { id: 'settled', label: 'Settled' },
            ] as { id: ActivityFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`flex-1 sm:flex-none px-4 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-black shadow-sm'
                  : 'text-ios-secondary hover:text-black'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Activity List */}
        <div className="lg:col-span-7 bg-white rounded-[20px] border border-gray-100 shadow-apple divide-y divide-gray-100 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center space-y-1">
              <p className="text-sm font-semibold text-black">No matching records</p>
              <p className="text-xs text-ios-secondary">
                Switch filter to view other dining splits.
              </p>
            </div>
          ) : (
            filtered.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => onSelectActivity(act)}
                className="w-full p-4 flex items-center justify-between gap-3 hover:bg-gray-50/80 text-left spring-press"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-gray-100 text-black flex items-center justify-center shrink-0">
                    <Utensils className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-black truncate">{act.place}</h4>
                    <p className="text-xs text-ios-secondary mt-0.5 truncate">
                      {act.loc} · {act.date} · {act.people} diners
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <p className="text-sm font-bold text-black tabular-nums">
                      {formatRM(act.amount)}
                    </p>
                    <p
                      className={`text-xs font-semibold ${
                        act.status === 'Settled' ? 'text-ios-green' : 'text-ios-amber'
                      }`}
                    >
                      {act.status === 'Settled'
                        ? 'Settled'
                        : `${act.pendingCount} Pending`}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ios-secondary" />
                </div>
              </button>
            ))
          )}
        </div>

        {/* Monthly Spending Breakdown Card */}
        <div className="lg:col-span-5 ios-glass-card rounded-[20px] p-6 border border-gray-100 shadow-apple space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-ios-secondary">
              October Spending Breakdown
            </h3>
            <span className="text-xs font-semibold text-ios-green tabular-nums">
              {reimbursedPct}% collected
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <p className="text-xs text-ios-secondary">Total Splitted</p>
              <p className="text-lg font-bold text-black mt-1 tabular-nums">
                {formatRM(totalSplitted)}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <p className="text-xs text-ios-secondary">Reimbursed</p>
              <p className="text-lg font-bold text-ios-green mt-1 tabular-nums">
                {formatRM(reimbursed)}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2 pt-1">
            <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-ios-green rounded-full transition-all duration-300"
                style={{ width: `${reimbursedPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-ios-secondary tabular-nums">
              <span>{activities.length} dining trips</span>
              <span>{formatRM(totalPending)} outstanding</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
