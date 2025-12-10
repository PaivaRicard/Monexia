
import React from 'react';
import { X, Wallet, TrendingUp, CreditCard as CardIcon, Zap, PiggyBank, ArrowRight, ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import { Account, CreditCard, Transaction, RecurringBill, SavingsGoal, Category } from '../types';

export type SummaryType = 'balance' | 'monthly' | 'credit' | 'recurring' | 'savings' | null;

interface SummaryDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: SummaryType;
  data: {
    accounts: Account[];
    creditCards: CreditCard[];
    transactions: Transaction[]; // Transações do mês
    recurringBills: RecurringBill[];
    savingsGoals: SavingsGoal[];
    categories: Category[];
    monthlyTotals: { income: number; expense: number; balance: number };
  };
}

const SummaryDetailModal: React.FC<SummaryDetailModalProps> = ({ isOpen, onClose, type, data }) => {
  if (!isOpen || !type) return null;

  const currency = (val: number) => val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Render Content Logic
  const renderContent = () => {
    switch (type) {
      case 'balance':
        const totalBalance = data.accounts.reduce((acc, curr) => acc + Number(curr.balance), 0);
        return (
          <div className="space-y-6">
            <div className="bg-gray-50 dark:bg-dark-900 p-4 rounded-xl text-center">
               <p className="text-sm text-gray-500 mb-1">Patrimônio Líquido em Contas</p>
               <h2 className="text-3xl font-bold text-gray-900 dark:text-white">R$ {currency(totalBalance)}</h2>
            </div>
            <div className="space-y-3">
               <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Composição por Conta</h4>
               {data.accounts.map(acc => (
                 <div key={acc.id} className="flex items-center justify-between p-3 bg-dark-900/50 border border-gray-100 dark:border-gray-800 rounded-lg">
                    <div className="flex items-center gap-3">
                       <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs text-white font-bold ${acc.color?.startsWith('#') ? '' : acc.color}`} style={acc.color?.startsWith('#') ? {backgroundColor: acc.color} : {}}>
                          {acc.name.charAt(0)}
                       </div>
                       <span className="font-medium text-gray-700 dark:text-gray-200">{acc.name}</span>
                    </div>
                    <span className="font-bold text-gray-900 dark:text-white">R$ {currency(acc.balance)}</span>
                 </div>
               ))}
            </div>
          </div>
        );

      case 'monthly':
        const { income, expense, balance } = data.monthlyTotals;
        // Top 3 expenses
        const topExpenses = [...data.transactions]
            .filter(t => t.type === 'expense')
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 3);
            
        return (
          <div className="space-y-6">
             <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-emerald-500/10 p-3 rounded-lg border border-emerald-500/20">
                   <p className="text-xs text-emerald-500 font-bold uppercase mb-1">Receitas</p>
                   <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">+ {currency(income)}</p>
                </div>
                <div className="flex items-center justify-center text-gray-400 font-bold">-</div>
                <div className="bg-red-500/10 p-3 rounded-lg border border-red-500/20">
                   <p className="text-xs text-red-500 font-bold uppercase mb-1">Despesas</p>
                   <p className="text-sm font-bold text-red-600 dark:text-red-400">- {currency(expense)}</p>
                </div>
             </div>
             
             <div className="bg-gray-50 dark:bg-dark-900 p-4 rounded-xl flex justify-between items-center border border-gray-200 dark:border-gray-800">
                <span className="text-sm font-medium text-gray-500">Resultado do Mês</span>
                <span className={`text-xl font-bold ${balance >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                   R$ {currency(balance)}
                </span>
             </div>

             <div className="space-y-3">
                <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Maiores Gastos do Mês</h4>
                {topExpenses.length > 0 ? topExpenses.map(t => (
                   <div key={t.id} className="flex justify-between items-center p-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                      <span className="text-sm text-gray-700 dark:text-gray-300">{t.description}</span>
                      <span className="text-sm font-bold text-red-500">- R$ {currency(t.amount)}</span>
                   </div>
                )) : <p className="text-sm text-gray-500 italic">Nenhuma despesa registrada.</p>}
             </div>
          </div>
        );

      case 'credit':
        const totalLimit = data.creditCards.reduce((acc, c) => acc + c.credit_limit, 0);
        const totalUsed = data.creditCards.reduce((acc, c) => acc + (c.current_invoice_amount || 0), 0);
        const totalAvailable = totalLimit - totalUsed;
        const usagePercent = totalLimit > 0 ? (totalUsed / totalLimit) * 100 : 0;

        return (
          <div className="space-y-6">
             <div className="space-y-2">
                <div className="flex justify-between text-sm">
                   <span className="text-gray-500">Uso Total de Crédito</span>
                   <span className="font-bold text-gray-900 dark:text-white">{usagePercent.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-dark-800 h-4 rounded-full overflow-hidden">
                   <div className={`h-full ${usagePercent > 80 ? 'bg-red-500' : 'bg-primary-500'}`} style={{width: `${usagePercent}%`}}></div>
                </div>
                <div className="flex justify-between text-xs text-gray-400">
                   <span>Faturas: R$ {currency(totalUsed)}</span>
                   <span>Total: R$ {currency(totalLimit)}</span>
                </div>
             </div>

             <div className="space-y-3">
               <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Por Cartão</h4>
               {data.creditCards.map(card => {
                  const cardUsed = card.current_invoice_amount || 0;
                  const cardAvailable = card.available_limit ?? card.credit_limit;
                  return (
                     <div key={card.id} className="bg-dark-900/50 p-3 rounded-lg border border-gray-100 dark:border-gray-800">
                        <div className="flex justify-between mb-1">
                           <span className="font-medium text-gray-700 dark:text-gray-200">{card.name}</span>
                           <span className="text-xs text-primary-500 font-bold">Disp: R$ {currency(cardAvailable)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                           <span className="text-gray-500">Fatura Atual:</span>
                           <span className="font-bold text-gray-900 dark:text-white">R$ {currency(cardUsed)}</span>
                        </div>
                     </div>
                  );
               })}
             </div>
          </div>
        );

      case 'recurring':
        const totalRec = data.recurringBills.filter(b => b.is_active).reduce((acc, b) => acc + b.amount, 0);
        return (
          <div className="space-y-6">
             <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/30 flex items-center justify-between">
                <div>
                   <p className="text-sm text-indigo-600 dark:text-indigo-300 font-medium">Total Comprometido</p>
                   <p className="text-2xl font-bold text-indigo-700 dark:text-indigo-200">R$ {currency(totalRec)}</p>
                </div>
                <Zap className="text-indigo-500 opacity-50" size={32} />
             </div>
             
             <div className="space-y-3">
                <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Próximos Vencimentos</h4>
                {data.recurringBills.filter(b => b.is_active).map(bill => (
                   <div key={bill.id} className="flex justify-between items-center p-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                      <div className="flex items-center gap-2">
                         <span className="w-6 h-6 rounded bg-gray-100 dark:bg-dark-800 flex items-center justify-center text-xs font-bold text-gray-500">{bill.due_day}</span>
                         <span className="text-sm text-gray-700 dark:text-gray-300">{bill.name}</span>
                      </div>
                      <span className="text-sm font-bold text-gray-900 dark:text-white">R$ {currency(bill.amount)}</span>
                   </div>
                ))}
             </div>
          </div>
        );

      case 'savings':
        const totalSaved = data.savingsGoals.reduce((acc, s) => acc + s.current_amount, 0);
        const totalTarget = data.savingsGoals.reduce((acc, s) => acc + s.target_amount, 0);
        const globalProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;
        
        return (
          <div className="space-y-6">
             <div className="flex items-center justify-between bg-orange-50 dark:bg-orange-900/10 p-4 rounded-xl border border-orange-100 dark:border-orange-900/20">
                 <div>
                    <p className="text-sm text-orange-600 dark:text-orange-300 font-medium">Total Acumulado</p>
                    <p className="text-2xl font-bold text-orange-700 dark:text-orange-200">R$ {currency(totalSaved)}</p>
                 </div>
                 <div className="text-right">
                    <p className="text-xs text-orange-500">Meta Global</p>
                    <p className="font-bold text-orange-600">{globalProgress.toFixed(0)}%</p>
                 </div>
             </div>

             <div className="space-y-4">
                <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Progresso por Meta</h4>
                {data.savingsGoals.map(goal => {
                   const progress = Math.min(100, (goal.current_amount / goal.target_amount) * 100);
                   return (
                      <div key={goal.id} className="space-y-1">
                         <div className="flex justify-between text-sm">
                            <span className="font-medium text-gray-700 dark:text-gray-300">{goal.name}</span>
                            <span className="text-gray-500">R$ {currency(goal.current_amount)} / {currency(goal.target_amount)}</span>
                         </div>
                         <div className="w-full bg-gray-100 dark:bg-dark-800 h-2 rounded-full overflow-hidden">
                            <div className="h-full bg-orange-500" style={{width: `${progress}%`}}></div>
                         </div>
                      </div>
                   )
                })}
             </div>
          </div>
        );

      default:
        return null;
    }
  };

  const getTitle = () => {
    switch(type) {
       case 'balance': return 'Detalhes do Saldo';
       case 'monthly': return 'Fluxo de Caixa do Mês';
       case 'credit': return 'Análise de Crédito';
       case 'recurring': return 'Contas Fixas';
       case 'savings': return 'Metas de Economia';
       default: return 'Detalhes';
    }
  }

  const getIcon = () => {
     switch(type) {
        case 'balance': return <Wallet className="text-green-500" />;
        case 'monthly': return <TrendingUp className="text-green-500" />;
        case 'credit': return <CardIcon className="text-primary-500" />;
        case 'recurring': return <Zap className="text-indigo-500" />;
        case 'savings': return <PiggyBank className="text-orange-500" />;
        default: return null;
     }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-dark-950 w-full max-w-md rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
         {/* Header */}
         <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-white dark:bg-dark-900">
            <div className="flex items-center gap-2">
               {getIcon()}
               <h3 className="text-lg font-bold text-gray-900 dark:text-white">{getTitle()}</h3>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
               <X size={20} />
            </button>
         </div>

         {/* Content */}
         <div className="p-6 overflow-y-auto custom-scrollbar">
            {renderContent()}
         </div>

         {/* Footer */}
         <div className="p-4 bg-gray-50 dark:bg-dark-900 border-t border-gray-100 dark:border-gray-800 text-center">
            <button onClick={onClose} className="text-sm font-medium text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors">
               Fechar Detalhes
            </button>
         </div>
      </div>
    </div>
  );
};

export default SummaryDetailModal;
