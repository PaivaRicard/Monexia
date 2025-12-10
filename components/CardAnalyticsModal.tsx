
import React, { useMemo } from 'react';
import { X, PieChart as PieIcon, Calendar, TrendingUp, AlertTriangle } from 'lucide-react';
import { CreditCard, Transaction, Category } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface CardAnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  card: CreditCard | null;
  transactions: Transaction[];
  categories: Category[];
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'];

const CardAnalyticsModal: React.FC<CardAnalyticsModalProps> = ({
  isOpen,
  onClose,
  card,
  transactions,
  categories
}) => {
  if (!isOpen || !card) return null;

  const currency = (val: number) => val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // 1. Filter transactions for this card
  const cardTransactions = transactions.filter(t => t.credit_card_id === card.id && t.type === 'expense');

  // 2. Determine Current Invoice Transactions
  // Logic: Transactions after previous closing date and before next closing date
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  
  // Calculate specific closing date for current month
  let closingDate = new Date(currentYear, currentMonth, card.closing_day, 23, 59, 59);
  
  // If today is past closing day, the "current" invoice is actually next month's invoice
  if (today.getDate() > card.closing_day) {
      closingDate = new Date(currentYear, currentMonth + 1, card.closing_day, 23, 59, 59);
  }
  
  // Previous closing date (approx 1 month before)
  const prevClosingDate = new Date(closingDate);
  prevClosingDate.setMonth(prevClosingDate.getMonth() - 1);

  const currentInvoiceTxs = cardTransactions.filter(t => {
      const tDate = new Date(t.transaction_date);
      return tDate > prevClosingDate && tDate <= closingDate;
  });

  // 3. Category Data for Pie Chart
  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    currentInvoiceTxs.forEach(t => {
        const catId = t.category_id || 'uncategorized';
        const current = map.get(catId) || 0;
        map.set(catId, current + t.amount);
    });

    return Array.from(map.entries()).map(([catId, value]) => {
        const cat = categories.find(c => c.id === catId);
        return {
            name: cat?.name || 'Sem Categoria',
            value,
            color: cat?.color || '#9ca3af'
        };
    }).sort((a, b) => b.value - a.value);
  }, [currentInvoiceTxs, categories]);

  // 4. Future Projections (Next 3 Months)
  const projectionData = useMemo(() => {
     const data = [];
     for (let i = 0; i < 3; i++) {
        const targetMonthDate = new Date(closingDate);
        targetMonthDate.setMonth(targetMonthDate.getMonth() + i);
        
        const monthLabel = targetMonthDate.toLocaleString('pt-BR', { month: 'short' });
        
        // Find transactions falling into this future period
        // Logic: 
        // 1. One-off transactions dated in that future month
        // 2. Installments: This is complex without a robust recurrence engine, 
        //    so we'll simulate by checking transactions dated in that month range.
        
        const futureStart = new Date(targetMonthDate);
        futureStart.setMonth(futureStart.getMonth() - 1); // Start of that invoice cycle
        
        const txsInCycle = cardTransactions.filter(t => {
           const tDate = new Date(t.transaction_date);
           return tDate > futureStart && tDate <= targetMonthDate;
        });
        
        const total = txsInCycle.reduce((sum, t) => sum + t.amount, 0);
        
        data.push({
           name: monthLabel.toUpperCase(),
           amount: total,
           fill: i === 0 ? '#10b981' : '#6b7280' // Current month green, future gray
        });
     }
     return data;
  }, [cardTransactions, closingDate]);

  const usagePercent = ((card.current_invoice_amount || 0) / card.credit_limit) * 100;
  const isHighUsage = usagePercent > 80;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-dark-950 w-full max-w-2xl rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-white dark:bg-dark-900">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <TrendingUp size={20} className="text-primary-500"/>
                Análise da Fatura
            </h3>
            <p className="text-sm text-gray-500">{card.name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar space-y-6">
           
           {/* Limit Alert */}
           {isHighUsage && (
             <div className="bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 p-4 rounded-xl flex items-start gap-3">
                <AlertTriangle className="text-red-500 shrink-0" size={20} />
                <div>
                   <h4 className="text-sm font-bold text-red-700 dark:text-red-400">Atenção ao Limite</h4>
                   <p className="text-xs text-red-600 dark:text-red-300 mt-1">
                      Você já utilizou {usagePercent.toFixed(1)}% do seu limite total. Considere antecipar pagamentos para liberar crédito.
                   </p>
                </div>
             </div>
           )}

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Category Breakdown */}
              <div className="bg-gray-50 dark:bg-dark-900 p-4 rounded-xl border border-gray-100 dark:border-gray-800 min-w-0">
                 <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <PieIcon size={16} /> Gastos por Categoria (Fatura Atual)
                 </h4>
                 <div style={{ width: '100%', height: 192 }}>
                    {categoryData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={categoryData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={40}
                                    outerRadius={60}
                                    paddingAngle={2}
                                    dataKey="value"
                                >
                                    {categoryData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                                    ))}
                                </Pie>
                                <Tooltip 
                                    formatter={(value: number) => currency(value)}
                                    contentStyle={{ backgroundColor: '#111827', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                                />
                                <Legend 
                                    layout="vertical" 
                                    verticalAlign="middle" 
                                    align="right"
                                    iconSize={8}
                                    wrapperStyle={{ fontSize: '10px' }} 
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full flex items-center justify-center text-gray-400 text-xs">
                           Sem gastos nesta fatura
                        </div>
                    )}
                 </div>
              </div>

              {/* Future Projection */}
              <div className="bg-gray-50 dark:bg-dark-900 p-4 rounded-xl border border-gray-100 dark:border-gray-800 min-w-0">
                 <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Calendar size={16} /> Projeção Próximos Meses
                 </h4>
                 <div style={{ width: '100%', height: 192 }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={projectionData} margin={{top: 10, right: 10, left: -20, bottom: 0}}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" strokeOpacity={0.2} />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10}} />
                            <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10}} />
                            <Tooltip 
                                cursor={{fill: 'transparent'}}
                                contentStyle={{ backgroundColor: '#111827', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                                formatter={(value: number) => currency(value)}
                            />
                            <Bar dataKey="amount" radius={[4, 4, 0, 0]} barSize={30}>
                                {projectionData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                 </div>
              </div>
           </div>

           {/* Invoice Info */}
           <div className="bg-blue-50 dark:bg-blue-900/10 p-4 rounded-xl border border-blue-100 dark:border-blue-900/20 grid grid-cols-2 gap-4">
              <div>
                 <p className="text-xs text-blue-600 dark:text-blue-400 uppercase font-bold">Fechamento</p>
                 <p className="text-lg font-bold text-blue-800 dark:text-blue-200">Dia {card.closing_day}</p>
                 <p className="text-xs text-blue-600/70 dark:text-blue-400/70">Melhor dia de compra</p>
              </div>
              <div className="text-right">
                 <p className="text-xs text-blue-600 dark:text-blue-400 uppercase font-bold">Vencimento</p>
                 <p className="text-lg font-bold text-blue-800 dark:text-blue-200">Dia {card.due_day}</p>
                 <p className="text-xs text-blue-600/70 dark:text-blue-400/70">Evite juros e multas</p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default CardAnalyticsModal;
