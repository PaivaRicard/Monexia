
import React, { useState, useMemo } from 'react';
import { Category, Transaction } from '../types';
import { supabaseService, isSupabaseConfigured } from '../services/supabase';
import { PieChart, Save, AlertCircle, CheckCircle2, TrendingUp, DollarSign, Wallet } from 'lucide-react';

interface BudgetsProps {
  categories: Category[];
  transactions: Transaction[];
  onUpdateCategories: () => void;
}

const Budgets: React.FC<BudgetsProps> = ({ categories, transactions, onUpdateCategories }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tempLimit, setTempLimit] = useState<string>('');
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const currentDate = new Date();
  const currentMonthStr = currentDate.toISOString().slice(0, 7); // YYYY-MM

  // Calculate spending per category for current month
  const categorySpending = useMemo((): Record<string, number> => {
    const spending: Record<string, number> = {};
    
    transactions.forEach(t => {
      // Filter for expense, current month, not a transfer/invoice payment
      const isExpense = t.type === 'expense';
      const isCurrentMonth = t.transaction_date.startsWith(currentMonthStr);
      const isPayment = t.description.startsWith('Pagamento de'); // Exclude bill/invoice payments
      
      if (isExpense && isCurrentMonth && !isPayment && t.category_id) {
        spending[t.category_id] = (spending[t.category_id] || 0) + t.amount;
      }
    });

    return spending;
  }, [transactions, currentMonthStr]);

  const handleStartEdit = (cat: Category) => {
    setEditingId(cat.id);
    setTempLimit(cat.budget_limit ? cat.budget_limit.toString() : '');
  };

  const handleSave = async (cat: Category) => {
    const newLimit = parseFloat(tempLimit);
    
    // Optimistic update logic could go here, but we'll rely on the refresh
    setLoadingId(cat.id);
    
    if (isSupabaseConfigured) {
      await supabaseService.updateCategory(cat.id, { budget_limit: isNaN(newLimit) ? 0 : newLimit });
      onUpdateCategories();
    } else {
      // Mock behavior
      cat.budget_limit = isNaN(newLimit) ? 0 : newLimit;
      onUpdateCategories();
    }
    
    setLoadingId(null);
    setEditingId(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent, cat: Category) => {
    if (e.key === 'Enter') {
      handleSave(cat);
    }
  };

  // Totals for the header
  const totalBudget = categories.reduce((acc, cat) => acc + (cat.budget_limit || 0), 0);
  const totalSpent = (Object.values(categorySpending) as number[]).reduce((acc: number, val: number) => acc + val, 0);
  const totalPercent = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
  
  const currency = (val: number) => val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="space-y-8 animate-fadeIn pb-10 max-w-5xl mx-auto">
      
      {/* Header */}
      <div>
         <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Planejamento Orçamentário</h2>
         <p className="text-gray-500 dark:text-gray-400 text-sm">Defina limites mensais para cada categoria e mantenha o controle.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
            <div>
               <p className="text-sm text-gray-500 mb-1">Orçamento Total</p>
               <h3 className="text-2xl font-bold text-gray-900 dark:text-white">R$ {currency(totalBudget)}</h3>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900/20 text-blue-600 rounded-xl">
               <Wallet size={24} />
            </div>
         </div>
         
         <div className="bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
            <div>
               <p className="text-sm text-gray-500 mb-1">Gasto Realizado</p>
               <h3 className="text-2xl font-bold text-gray-900 dark:text-white">R$ {currency(totalSpent)}</h3>
            </div>
            <div className="p-3 bg-red-100 dark:bg-red-900/20 text-red-600 rounded-xl">
               <TrendingUp size={24} />
            </div>
         </div>

         <div className="bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center justify-between">
            <div>
               <p className="text-sm text-gray-500 mb-1">Disponível</p>
               <h3 className={`text-2xl font-bold ${totalBudget - totalSpent >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                  R$ {currency(totalBudget - totalSpent)}
               </h3>
            </div>
            <div className={`p-3 rounded-xl ${totalBudget - totalSpent >= 0 ? 'bg-emerald-100 dark:bg-emerald-900/20 text-emerald-600' : 'bg-orange-100 dark:bg-orange-900/20 text-orange-600'}`}>
               <DollarSign size={24} />
            </div>
         </div>
      </div>

      {/* Main Budget List */}
      <div className="bg-white dark:bg-dark-900 rounded-2xl shadow-md border border-gray-100 dark:border-gray-800 overflow-hidden">
         <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50 dark:bg-dark-950/30">
            <h3 className="font-bold text-gray-700 dark:text-gray-300">Categorias</h3>
            <span className="text-xs text-gray-500 bg-white dark:bg-dark-800 px-2 py-1 rounded border border-gray-200 dark:border-gray-700">
               Mês Atual: {currentDate.toLocaleString('pt-BR', { month: 'long' })}
            </span>
         </div>
         
         <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {categories.map(cat => {
               const spent = categorySpending[cat.id] || 0;
               const limit = cat.budget_limit || 0;
               const percent = limit > 0 ? (spent / limit) * 100 : 0;
               const isEditing = editingId === cat.id;
               
               let statusColor = 'bg-emerald-500';
               if (percent >= 100) statusColor = 'bg-red-500';
               else if (percent >= 80) statusColor = 'bg-yellow-500';

               return (
                  <div key={cat.id} className="p-4 sm:p-6 hover:bg-gray-50 dark:hover:bg-dark-800/50 transition-colors">
                     <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        
                        {/* Icon & Name */}
                        <div className="flex items-center gap-4 min-w-[200px]">
                           <div 
                              className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm text-white font-bold shrink-0"
                              style={{ backgroundColor: cat.color || '#ccc' }}
                           >
                              {cat.name.charAt(0)}
                           </div>
                           <div>
                              <p className="font-bold text-gray-900 dark:text-white">{cat.name}</p>
                              <p className="text-xs text-gray-500">
                                 Gasto: <span className="text-gray-700 dark:text-gray-300 font-medium">R$ {currency(spent)}</span>
                              </p>
                           </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="flex-1">
                           <div className="flex justify-between text-xs mb-1.5">
                              <span className="text-gray-500">Progresso</span>
                              <span className={percent >= 100 ? 'text-red-500 font-bold' : 'text-gray-500'}>
                                 {percent.toFixed(0)}%
                              </span>
                           </div>
                           <div className="w-full bg-gray-100 dark:bg-dark-950 h-3 rounded-full overflow-hidden">
                              <div 
                                 className={`h-full ${statusColor} rounded-full transition-all duration-500`} 
                                 style={{ width: `${Math.min(percent, 100)}%` }}
                              ></div>
                           </div>
                        </div>

                        {/* Budget Input / Display */}
                        <div className="min-w-[180px] text-right">
                           <p className="text-xs text-gray-500 mb-1">Limite Mensal</p>
                           
                           {isEditing ? (
                              <div className="flex items-center justify-end gap-2">
                                 <span className="text-gray-400 text-sm">R$</span>
                                 <input 
                                    autoFocus
                                    type="number" 
                                    value={tempLimit}
                                    onChange={(e) => setTempLimit(e.target.value)}
                                    onKeyDown={(e) => handleKeyDown(e, cat)}
                                    className="w-24 px-2 py-1 text-right bg-white dark:bg-dark-950 border border-primary-500 rounded-lg text-sm font-bold text-gray-900 dark:text-white outline-none"
                                 />
                                 <button 
                                    onClick={() => handleSave(cat)}
                                    className="p-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                                 >
                                    <CheckCircle2 size={16} />
                                 </button>
                              </div>
                           ) : (
                              <div 
                                 onClick={() => handleStartEdit(cat)}
                                 className="group cursor-pointer flex items-center justify-end gap-2"
                              >
                                 <span className={`text-lg font-bold ${limit > 0 ? 'text-gray-900 dark:text-white' : 'text-gray-400'}`}>
                                    {limit > 0 ? `R$ ${currency(limit)}` : 'Não definido'}
                                 </span>
                                 <div className="opacity-0 group-hover:opacity-100 text-gray-400">
                                    {loadingId === cat.id ? (
                                       <span className="animate-spin block w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full"></span>
                                    ) : (
                                       <div className="p-1 bg-gray-100 dark:bg-dark-800 rounded">
                                          <TrendingUp size={14} />
                                       </div>
                                    )}
                                 </div>
                              </div>
                           )}
                        </div>

                     </div>
                  </div>
               );
            })}
         </div>
      </div>
    </div>
  );
};

export default Budgets;
