
import React, { useState, useMemo } from 'react';
import { Transaction, Category, Account, CreditCard } from '../types';
import { 
  Plus, Search, Filter, Pencil, Trash2, CalendarClock, ChevronLeft, ChevronRight, Calendar, 
  ArrowDownCircle, ArrowUpCircle, Wallet, CreditCard as CardIcon, ArrowUpDown, ArrowRightLeft, Download, List, Grid, AlertCircle,
  // Category Icons Imports
  Home, Car, Utensils, ShoppingBag, Heart, Zap, GraduationCap, Plane, Gift, Smartphone, 
  Briefcase, DollarSign, Coffee, Music, Shield, Tag, LayoutGrid, Circle, Film, TrendingUp
} from 'lucide-react';

interface TransactionsProps {
  transactions: Transaction[];
  categories: Category[];
  accounts: Account[];
  creditCards: CreditCard[];
  onOpenModal: () => void;
  onEditTransaction: (t: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
}

type PeriodFilter = 'month' | '30days' | '90days' | 'year' | 'all';
type TypeFilter = 'all' | 'income' | 'expense';
type ViewMode = 'list' | 'calendar';

// Map of available icons for categories
const ICON_MAP: { [key: string]: React.ElementType } = {
  Home, Car, Utensils, ShoppingBag, Heart, Zap, GraduationCap, Plane, Gift, Smartphone, 
  Briefcase, DollarSign, Coffee, Music, Shield, Tag, LayoutGrid, Circle, Film, TrendingUp
};

const Transactions: React.FC<TransactionsProps> = ({ 
  transactions, 
  categories, 
  accounts, 
  creditCards, 
  onOpenModal,
  onEditTransaction,
  onDeleteTransaction
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('month');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [viewDate, setViewDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  // Navegação de Mês
  const handlePrevMonth = () => {
    setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  // Helper to identify invoice payments
  const isInvoicePayment = (t: Transaction) => t.description.startsWith('Pagamento de Fatura');
  // Helper to identify recurring bill payments
  const isBillPayment = (t: Transaction) => t.description.startsWith('Pagamento de Conta:');

  // --- SMART DATE LOGIC ---
  const getBillingDate = (t: Transaction): Date => {
     const [y, m, d] = t.transaction_date.split('-').map(Number);
     const purchaseDate = new Date(y, m - 1, d);

     if (t.type === 'expense' && t.credit_card_id) {
        const card = creditCards.find(c => c.id === t.credit_card_id);
        if (card) {
           if (d > card.closing_day) {
              return new Date(y, m, 1); 
           }
        }
     }
     return purchaseDate;
  };

  // Filtragem Principal
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      // 1. Filtro de Texto (Busca)
      const matchesSearch = t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            t.amount.toString().includes(searchTerm);
      if (!matchesSearch) return false;

      // 2. Filtro de Tipo (Receita / Despesa)
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;

      const billingDate = getBillingDate(t);
      const now = new Date();

      // 3. Filtro de Período (Apenas para modo Lista, modo Calendário sempre usa o mês da viewDate)
      if (viewMode === 'list') {
        switch (periodFilter) {
          case 'month':
            return billingDate.getMonth() === viewDate.getMonth() && 
                   billingDate.getFullYear() === viewDate.getFullYear();
          
          case '30days':
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(now.getDate() - 30);
            return billingDate >= thirtyDaysAgo && billingDate <= now;

          case '90days':
            const ninetyDaysAgo = new Date();
            ninetyDaysAgo.setDate(now.getDate() - 90);
            return billingDate >= ninetyDaysAgo && billingDate <= now;

          case 'year':
            return billingDate.getFullYear() === now.getFullYear();

          case 'all':
          default:
            return true;
        }
      } else {
         // Calendar Mode always returns full list to be filtered by day grid
         return true; 
      }
    });
  }, [transactions, searchTerm, periodFilter, typeFilter, viewDate, viewMode, creditCards]);

  // Calendar Data Calculation
  const calendarDays = useMemo(() => {
     if (viewMode !== 'calendar') return [];
     
     const year = viewDate.getFullYear();
     const month = viewDate.getMonth();
     
     const firstDayOfMonth = new Date(year, month, 1);
     const daysInMonth = new Date(year, month + 1, 0).getDate();
     
     const startDayOfWeek = firstDayOfMonth.getDay(); // 0 (Sun) - 6 (Sat)
     
     const daysArray = [];
     
     // Padding days
     for (let i = 0; i < startDayOfWeek; i++) {
        daysArray.push(null);
     }
     
     // Actual days
     for (let i = 1; i <= daysInMonth; i++) {
        const currentDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        
        // Filter txs for this day based on BILLING DATE for filtering the view, but showing logic is complex
        // Actually for Calendar View, users usually expect to see transaction on the purchase date
        // But if we want consistency, we should show based on billing. 
        // Let's stick to PURCHASE DATE for Calendar Grid placement to reflect reality of "when I swiped the card"
        const dayTxs = filteredTransactions.filter(t => t.transaction_date === currentDateStr);
        
        daysArray.push({
           day: i,
           date: currentDateStr,
           transactions: dayTxs
        });
     }
     
     return daysArray;
  }, [viewDate, filteredTransactions, viewMode]);

  // Cálculo do Resumo da Visualização Atual
  const summary = useMemo(() => {
    // For list mode, use filtered list. For calendar, we need to filter by the view month explicitly
    let txsToSum = filteredTransactions;
    
    if (viewMode === 'calendar') {
       txsToSum = filteredTransactions.filter(t => {
          const d = getBillingDate(t);
          return d.getMonth() === viewDate.getMonth() && d.getFullYear() === viewDate.getFullYear();
       });
    }

    return txsToSum.reduce((acc, t) => {
      // Ignorar pagamentos de cartão nos totais de receita (ajuste interno)
      if (t.type === 'income' && !t.credit_card_id) {
        acc.income += t.amount;
      } 
      // Ignorar pagamento de fatura e de contas fixas nos totais de despesa (duplicidade ou transferência)
      else if (t.type === 'expense' && !isInvoicePayment(t) && !isBillPayment(t)) {
        acc.expense += t.amount;
      }
      return acc;
    }, { income: 0, expense: 0 });
  }, [filteredTransactions, viewMode, viewDate]);

  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) {
      alert("Não há transações para exportar com os filtros atuais.");
      return;
    }

    const headers = ['Data', 'Descrição', 'Categoria', 'Tipo', 'Valor', 'Conta/Cartão', 'Parcelas', 'Obs', 'Ref. Fatura'];
    
    const rows = filteredTransactions.map(t => {
       const category = categories.find(c => c.id === t.category_id)?.name || 'Sem Categoria';
       const account = accounts.find(a => a.id === t.account_id)?.name;
       const card = creditCards.find(c => c.id === t.credit_card_id)?.name;
       const billingDate = getBillingDate(t);
       
       let source = '-';
       if (account) source = `Conta: ${account}`;
       if (card) source = `Cartão: ${card}`;

       const installments = t.installment_count ? `${t.current_installment}/${t.installment_count}` : '';
       const invoiceRef = card ? billingDate.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }) : '-';
       
       const safeDesc = (t.description || '').replace(/"/g, '""');
       const safeObs = (t.notes || '').replace(/"/g, '""');
       const safeCat = category.replace(/"/g, '""');
       
       const val = t.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2, useGrouping: false });

       return [
          new Date(t.transaction_date).toLocaleDateString('pt-BR'),
          `"${safeDesc}"`,
          `"${safeCat}"`,
          t.type === 'income' ? 'Receita' : 'Despesa',
          `"${val}"`,
          `"${source}"`,
          `"${installments}"`,
          `"${safeObs}"`,
          `"${invoiceRef}"`
       ].join(';');
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `monexia_transacoes_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const currency = (val: number) => val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="space-y-8 animate-fadeIn pb-10">
      
      {/* Header & Controls */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Transações</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Gerencie suas receitas e despesas</p>
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
             <div className="flex bg-gray-100 dark:bg-dark-800 p-1 rounded-lg">
                <button 
                   onClick={() => setViewMode('list')}
                   className={`p-2 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white dark:bg-dark-900 shadow-sm text-primary-500' : 'text-gray-500 hover:text-gray-700'}`}
                   title="Lista"
                >
                   <List size={20} />
                </button>
                <button 
                   onClick={() => setViewMode('calendar')}
                   className={`p-2 rounded-md transition-colors ${viewMode === 'calendar' ? 'bg-white dark:bg-dark-900 shadow-sm text-primary-500' : 'text-gray-500 hover:text-gray-700'}`}
                   title="Calendário"
                >
                   <Grid size={20} />
                </button>
             </div>
             
             <button 
                onClick={handleExportCSV}
                className="bg-white dark:bg-dark-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-dark-700 px-4 py-2.5 rounded-lg flex items-center justify-center space-x-2 transition-colors font-medium shadow-sm flex-1 sm:flex-none"
             >
               <Download size={20} />
               <span className="hidden sm:inline">Exportar</span>
             </button>
             <button 
                onClick={onOpenModal}
                className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2.5 rounded-lg flex items-center justify-center space-x-2 transition-colors shadow-lg shadow-primary-500/20 font-medium flex-1 sm:flex-none"
             >
                <Plus size={20} />
                <span>Nova Transação</span>
             </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="bg-white dark:bg-dark-900 p-6 rounded-2xl shadow-md border border-gray-100 dark:border-gray-800 flex flex-col lg:flex-row gap-6 justify-between items-center">
          
          {/* Esquerda: Busca (Only visible in list mode or handled globally) */}
          <div className="relative w-full lg:w-96">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Buscar por descrição ou valor..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-dark-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white transition-all"
            />
          </div>

          {/* Direita: Filtros */}
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto">
            
            {/* Filtro de Tipo */}
            <div className="relative w-full sm:w-auto">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                className="w-full sm:w-auto appearance-none pl-10 pr-8 py-2.5 bg-gray-50 dark:bg-dark-950 border border-gray-200 dark:border-gray-800 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500 outline-none cursor-pointer"
              >
                <option value="all">Todas</option>
                <option value="income">Receitas</option>
                <option value="expense">Despesas</option>
              </select>
              <ArrowUpDown size={16} className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-500" />
            </div>

            {/* Seletor de Tipo de Período (Hidden in Calendar Mode) */}
            {viewMode === 'list' && (
               <div className="relative w-full sm:w-auto">
                 <select
                   value={periodFilter}
                   onChange={(e) => setPeriodFilter(e.target.value as PeriodFilter)}
                   className="w-full sm:w-auto appearance-none pl-10 pr-8 py-2.5 bg-gray-50 dark:bg-dark-950 border border-gray-200 dark:border-gray-800 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500 outline-none cursor-pointer"
                 >
                   <option value="month">Navegar por Mês</option>
                   <option value="30days">Últimos 30 dias</option>
                   <option value="90days">Últimos 90 dias</option>
                   <option value="year">Este Ano</option>
                   <option value="all">Todo o Período</option>
                 </select>
                 <Filter size={16} className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-500" />
               </div>
            )}

            {/* Navegador de Mês */}
            {(viewMode === 'calendar' || periodFilter === 'month') && (
              <div className="flex items-center bg-gray-50 dark:bg-dark-950 rounded-xl border border-gray-200 dark:border-gray-800 p-1">
                <button 
                  onClick={handlePrevMonth}
                  className="p-1.5 hover:bg-gray-200 dark:hover:bg-dark-800 rounded-lg text-gray-500 transition-colors"
                >
                  <ChevronLeft size={18} />
                </button>
                <div className="px-3 min-w-[140px] text-center text-sm font-semibold text-gray-900 dark:text-white capitalize flex items-center justify-center gap-2">
                  <Calendar size={14} className="text-primary-500" />
                  {viewDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                </div>
                <button 
                  onClick={handleNextMonth}
                  className="p-1.5 hover:bg-gray-200 dark:hover:bg-dark-800 rounded-lg text-gray-500 transition-colors"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Resumo Rápido */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
           <div className={`bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-6 flex items-center justify-between shadow-sm ${typeFilter === 'expense' ? 'opacity-40' : ''}`}>
              <div>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">Receitas</p>
                <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">R$ {currency(summary.income)}</p>
              </div>
              <ArrowUpCircle size={28} className="text-emerald-500" />
           </div>
           <div className={`bg-red-500/10 border border-red-500/20 rounded-xl p-6 flex items-center justify-between shadow-sm ${typeFilter === 'income' ? 'opacity-40' : ''}`}>
              <div>
                <p className="text-xs text-red-600 dark:text-red-400 font-bold uppercase tracking-wider">Despesas</p>
                <p className="text-lg font-bold text-red-700 dark:text-red-300">R$ {currency(summary.expense)}</p>
              </div>
              <ArrowDownCircle size={28} className="text-red-500" />
           </div>
        </div>
      </div>

      {/* VIEW CONTENT */}
      {viewMode === 'list' ? (
        <div className="bg-white dark:bg-dark-900 rounded-2xl shadow-md border border-gray-100 dark:border-gray-800 overflow-hidden animate-fadeIn">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 dark:bg-dark-950/50 text-gray-500 dark:text-gray-400 text-xs uppercase font-medium border-b border-gray-100 dark:border-gray-800">
                <tr>
                  <th className="px-6 py-5">Transação</th>
                  <th className="px-6 py-5">Categoria</th>
                  <th className="px-6 py-5">Data</th>
                  <th className="px-6 py-5 text-right">Valor</th>
                  <th className="px-6 py-5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filteredTransactions.length > 0 ? (
                  filteredTransactions.map((t) => {
                    const category = categories.find(c => c.id === t.category_id);
                    const account = accounts.find(a => a.id === t.account_id);
                    const card = creditCards.find(c => c.id === t.credit_card_id);
                    
                    const isCardPayment = t.type === 'income' && t.credit_card_id;
                    const isInvoice = isInvoicePayment(t);
                    const isBill = isBillPayment(t);

                    // Check for invoice mismatch (Purchase date vs Billing date)
                    const billingDate = getBillingDate(t);
                    const purchaseDate = new Date(t.transaction_date + 'T12:00:00'); // Approx
                    const isDifferentMonth = billingDate.getMonth() !== purchaseDate.getMonth();

                    let CategoryIcon = ICON_MAP[category?.icon || 'Tag'] || Tag;
                    if (isInvoice || isBill) CategoryIcon = ArrowRightLeft;

                    let iconBg = '';
                    let amountColor = '';
                    let amountPrefix = '';

                    if (isCardPayment) {
                       iconBg = 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400';
                       amountColor = 'text-blue-500';
                    } else if (isInvoice || isBill) {
                       iconBg = 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400';
                       amountColor = 'text-indigo-600 dark:text-indigo-400';
                       amountPrefix = '-';
                    } else if (t.type === 'income') {
                       iconBg = 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400';
                       amountColor = 'text-emerald-600 dark:text-emerald-400';
                       amountPrefix = '+';
                    } else {
                       iconBg = 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400';
                       amountColor = 'text-red-600 dark:text-red-400';
                       amountPrefix = '-';
                    }

                    return (
                      <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors group relative">
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-4">
                             <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${iconBg}`}>
                                <CategoryIcon size={24} />
                             </div>
                             <div className="flex flex-col">
                                <span className="font-bold text-gray-900 dark:text-white text-base leading-tight">{t.description}</span>
                                <div className="flex items-center text-xs text-gray-500 mt-1 space-x-2">
                                  {account ? (
                                    <span className="flex items-center gap-1"><Wallet size={12}/> {account.name}</span>
                                  ) : (card ? (
                                    <div className="flex items-center gap-2">
                                       <span className="flex items-center gap-1"><CardIcon size={12}/> {card.name}</span>
                                       {isDifferentMonth && (
                                          <span className="flex items-center gap-1 text-orange-500 bg-orange-100 dark:bg-orange-900/20 px-1.5 py-0.5 rounded" title={`Compra dia ${purchaseDate.getDate()}, Fatura de ${billingDate.toLocaleDateString('pt-BR', {month: 'short'})}`}>
                                             <AlertCircle size={10} /> Fatura {billingDate.toLocaleDateString('pt-BR', {month: 'short'})}
                                          </span>
                                       )}
                                    </div>
                                  ) : (
                                    <span>-</span>
                                  ))}
                                  {t.installment_count && t.installment_count > 1 && (
                                    <span className="flex items-center text-primary-500 font-medium">
                                        <span className="w-1 h-1 bg-gray-300 rounded-full mx-1"></span>
                                        <CalendarClock size={10} className="mr-1" />
                                        {t.current_installment}/{t.installment_count}
                                    </span>
                                  )}
                                </div>
                             </div>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          {isInvoice || isBill ? (
                             <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-900 dark:bg-indigo-900/20 dark:text-indigo-300">
                                Transferência
                             </span>
                          ) : (
                             <span 
                             className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border`}
                             style={{ 
                                backgroundColor: category?.color?.startsWith('#') ? `${category.color}15` : undefined, 
                                color: category?.color?.startsWith('#') ? category.color : undefined,
                                borderColor: category?.color?.startsWith('#') ? `${category.color}30` : 'transparent'
                             }}
                             >
                             {category?.name || 'Sem Categoria'}
                             </span>
                          )}
                        </td>
                        <td className="px-6 py-5 text-gray-500 dark:text-gray-400 text-sm font-medium">
                          {new Date(t.transaction_date).toLocaleDateString('pt-BR')}
                        </td>
                        <td className={`px-6 py-5 text-right font-bold text-base whitespace-nowrap ${amountColor}`}>
                          {amountPrefix} R$ {t.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-5 text-center">
                          <div className="flex items-center justify-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onEditTransaction(t); }} className="p-2 bg-gray-100 dark:bg-dark-800 text-gray-500 hover:text-primary-500 rounded-lg transition-colors" title="Editar"><Pencil size={16} /></button>
                            <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDeleteTransaction(t.id); }} className="p-2 bg-gray-100 dark:bg-dark-800 text-gray-500 hover:text-red-500 rounded-lg transition-colors" title="Excluir"><Trash2 size={16} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-gray-500 dark:text-gray-400">
                      <div className="flex flex-col items-center justify-center">
                        <Search size={48} className="mb-4 opacity-20" />
                        <p className="text-lg font-medium">Nenhuma transação encontrada</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        // CALENDAR VIEW
        <div className="bg-white dark:bg-dark-900 rounded-2xl shadow-md border border-gray-100 dark:border-gray-800 p-6 animate-fadeIn">
            <div className="grid grid-cols-7 gap-px bg-gray-200 dark:bg-dark-800 border border-gray-200 dark:border-dark-800 rounded-lg overflow-hidden">
               {/* Weekday Headers */}
               {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => (
                  <div key={day} className="bg-gray-50 dark:bg-dark-950 p-3 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">
                     {day}
                  </div>
               ))}
               
               {/* Days */}
               {calendarDays.map((dateObj, index) => {
                  if (!dateObj) return <div key={`empty-${index}`} className="bg-white dark:bg-dark-900 min-h-[120px]"></div>;
                  
                  // Calculate daily totals
                  const dailyIncome = dateObj.transactions.filter(t => t.type === 'income' && !t.credit_card_id).reduce((s, t) => s + t.amount, 0);
                  const dailyExpense = dateObj.transactions.filter(t => t.type === 'expense' && !isInvoicePayment(t) && !isBillPayment(t)).reduce((s, t) => s + t.amount, 0);
                  const dailyBalance = dailyIncome - dailyExpense;

                  return (
                     <div key={index} className="bg-white dark:bg-dark-900 min-h-[120px] p-2 hover:bg-gray-50 dark:hover:bg-dark-800 transition-colors flex flex-col group relative">
                        <div className="flex justify-between items-start mb-2">
                           <span className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full ${new Date().toDateString() === new Date(dateObj.date + 'T12:00:00').toDateString() ? 'bg-primary-600 text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                              {dateObj.day}
                           </span>
                           {dailyBalance !== 0 && (
                              <span className={`text-[10px] font-bold ${dailyBalance > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                 {dailyBalance > 0 ? '+' : ''}{Math.round(dailyBalance)}
                              </span>
                           )}
                        </div>
                        
                        <div className="flex-1 space-y-1 overflow-hidden">
                           {dateObj.transactions.slice(0, 3).map(t => {
                               const isIncome = t.type === 'income';
                               const isInternal = t.credit_card_id && isIncome;
                               return (
                                  <div key={t.id} className="flex items-center text-[10px] truncate gap-1" title={`${t.description}: R$ ${t.amount}`}>
                                     <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${isInternal ? 'bg-blue-500' : isIncome ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                     <span className="text-gray-600 dark:text-gray-400 truncate">{t.description}</span>
                                  </div>
                               )
                           })}
                           {dateObj.transactions.length > 3 && (
                              <div className="text-[10px] text-gray-400 pl-2.5">+ {dateObj.transactions.length - 3} mais</div>
                           )}
                        </div>
                     </div>
                  );
               })}
            </div>
            
            <div className="mt-4 flex gap-4 text-xs text-gray-500 justify-end">
               <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> Receita</div>
               <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> Despesa</div>
               <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500"></div> Pagamento Cartão</div>
            </div>
        </div>
      )}

    </div>
  );
};

export default Transactions;
