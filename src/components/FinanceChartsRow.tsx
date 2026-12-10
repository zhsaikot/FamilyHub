import React from 'react';
import { FinanceCategory, Transaction, formatBDT } from '../data/familyData';

interface CategorySlice {
  id: string;
  name: string;
  color: string;
  sum: number;
}

interface FinanceChartsRowProps {
  categories: FinanceCategory[];
  filteredTransactions: Transaction[];
  filteredIncomeTotal: number;
  filteredExpenseTotal: number;
}

const FALLBACK_COLORS = ['#2ECC71', '#0EA5E9', '#8B5CF6', '#F59E0B', '#EC4899', '#14B8A6'];

function buildCategorySlices(
  transactions: Transaction[],
  type: 'income' | 'expense',
  categories: FinanceCategory[]
): CategorySlice[] {
  const totals = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type !== type) continue;
    const catName = tx.category || 'Other';
    totals.set(catName, (totals.get(catName) || 0) + tx.amount);
  }

  const slices: CategorySlice[] = [];
  let idx = 0;
  for (const [name, sum] of totals.entries()) {
    if (sum <= 0) continue;
    const matched = categories.find((c) => c.name === name);
    slices.push({
      id: matched?.id || `cat_${name}`,
      name,
      color: matched?.color || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
      sum,
    });
    idx += 1;
  }
  return slices.sort((a, b) => b.sum - a.sum);
}

const DonutCard: React.FC<{
  title: string;
  centerLabel: string;
  total: number;
  slices: CategorySlice[];
  emptyText: string;
}> = ({ title, centerLabel, total, slices, emptyText }) => {
  const circ = 2 * Math.PI * 42;
  let offset = 0;

  return (
    <div className="rounded-[22px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-4 flex flex-col justify-between gap-3 emerald-card-shadow">
      <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">{title}</div>
      <div className="flex items-center gap-4">
        <svg width="96" height="96" viewBox="0 0 110 110" className="shrink-0">
          <circle cx="55" cy="55" r="42" fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="11" />
          {slices.map((cat) => {
            const len = total > 0 ? (cat.sum / total) * circ : 0;
            const el = (
              <circle
                key={cat.id}
                cx="55"
                cy="55"
                r="42"
                fill="none"
                stroke={cat.color}
                strokeWidth="11"
                strokeDasharray={`${len} ${circ}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 55 55)"
              />
            );
            offset += len;
            return el;
          })}
          <text x="55" y="50" textAnchor="middle" fill="#64748B" fontSize="9.5">
            {centerLabel}
          </text>
          <text x="55" y="65" textAnchor="middle" fill="currentColor" fontSize="11.5" fontWeight="700">
            {formatBDT(total)}
          </text>
        </svg>

        <div className="flex-1 min-w-0 space-y-1.5 text-xs max-h-24 overflow-y-auto pr-1">
          {slices.length === 0 ? (
            <div className="text-slate-400 text-[11px]">{emptyText}</div>
          ) : (
            slices.map((cat) => (
              <div key={cat.id} className="flex justify-between items-center gap-2">
                <span className="text-slate-500 flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                  <span className="truncate">{cat.name}</span>
                </span>
                <span className="font-bold tabular-nums shrink-0">{formatBDT(cat.sum)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const FinanceChartsRow: React.FC<FinanceChartsRowProps> = ({
  categories,
  filteredTransactions,
  filteredIncomeTotal,
  filteredExpenseTotal,
}) => {
  const expenseSlices = buildCategorySlices(filteredTransactions, 'expense', categories);
  const incomeSlices = buildCategorySlices(filteredTransactions, 'income', categories);

  // Build axes for Spider/Radar chart (combine active categories, pad to at least 4 axes for clean polygon)
  const axisMap = new Map<string, { income: number; expense: number }>();
  for (const s of incomeSlices) {
    axisMap.set(s.name, { income: s.sum, expense: axisMap.get(s.name)?.expense || 0 });
  }
  for (const s of expenseSlices) {
    axisMap.set(s.name, { income: axisMap.get(s.name)?.income || 0, expense: s.sum });
  }
  for (const c of categories) {
    if (axisMap.size >= 5) break;
    if (!axisMap.has(c.name)) {
      axisMap.set(c.name, { income: 0, expense: 0 });
    }
  }
  const fallbackAxes = ['Salary', 'Household', 'Food', 'Utilities'];
  for (const name of fallbackAxes) {
    if (axisMap.size >= 4) break;
    if (!axisMap.has(name)) {
      axisMap.set(name, { income: 0, expense: 0 });
    }
  }

  const axes = Array.from(axisMap.entries())
    .slice(0, 6)
    .map(([name, vals]) => ({ name, ...vals }));
  const maxVal = Math.max(1, ...axes.flatMap((a) => [a.income, a.expense]));

  const cx = 105;
  const cy = 82;
  const radius = 50;
  const levels = [0.33, 0.66, 1];

  const getPoint = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / axes.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };

  const incomePoints = axes
    .map((a, i) => {
      const pt = getPoint(i, a.income / maxVal);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  const expensePoints = axes
    .map((a, i) => {
      const pt = getPoint(i, a.expense / maxVal);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
      <DonutCard
        title="Expenses"
        centerLabel="Spent"
        total={filteredExpenseTotal}
        slices={expenseSlices}
        emptyText="No expenses in this filter"
      />

      <DonutCard
        title="Income"
        centerLabel="Earned"
        total={filteredIncomeTotal}
        slices={incomeSlices}
        emptyText="No income in this filter"
      />

      <div className="rounded-[22px] bg-white dark:bg-[#111827]/80 border border-slate-200 dark:border-white/10 p-4 flex flex-col justify-between emerald-card-shadow">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Income vs Expense</span>
          <div className="flex items-center gap-2.5 text-[10px] font-semibold">
            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-[#2ECC71]" /> Income
            </span>
            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" /> Expense
            </span>
          </div>
        </div>

        <div className="flex items-center justify-center">
          <svg width="210" height="164" viewBox="0 0 210 164" className="overflow-visible">
            {/* Concentric spider rings */}
            {levels.map((lvl) => {
              const pts = axes
                .map((_, i) => {
                  const pt = getPoint(i, lvl);
                  return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                })
                .join(' ');
              return (
                <polygon
                  key={lvl}
                  points={pts}
                  fill="none"
                  stroke="rgba(148,163,184,0.28)"
                  strokeWidth="1"
                />
              );
            })}

            {/* Axis spokes & labels */}
            {axes.map((axis, i) => {
              const outer = getPoint(i, 1);
              const labelPt = getPoint(i, 1.28);
              const shortLabel = axis.name.length > 9 ? `${axis.name.slice(0, 8)}…` : axis.name;
              return (
                <g key={axis.name}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="rgba(148,163,184,0.28)"
                    strokeWidth="1"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#64748B"
                    fontSize="8.5"
                    fontWeight="600"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}

            {/* Income polygon */}
            {filteredIncomeTotal > 0 && (
              <polygon
                points={incomePoints}
                fill="rgba(46, 204, 113, 0.24)"
                stroke="#2ECC71"
                strokeWidth="1.8"
              />
            )}

            {/* Expense polygon */}
            {filteredExpenseTotal > 0 && (
              <polygon
                points={expensePoints}
                fill="rgba(245, 158, 11, 0.22)"
                stroke="#F59E0B"
                strokeWidth="1.8"
              />
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};
