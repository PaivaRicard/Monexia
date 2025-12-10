import React, { useState, useMemo } from 'react';
import { Account, CreditCard, Transaction, MonthlySummary, Category, SavingsGoal, RecurringBill, RecurringIncome } from '../types';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, PieChart, Pie, Cell, Legend, LabelList, ReferenceLine
} from 'recharts';
import { Wallet, CreditCard as CardIcon, TrendingUp, PiggyBank, Zap, ChevronLeft, ChevronRight, Calendar, Filter, XCircle, Info, Target, AlertCircle } from 'lucide-react';
import SummaryDetailModal, { SummaryType } from './SummaryDetailModal';

interface DashboardProps {
  accounts: Account[];
  creditCards: CreditCard[];
  transactions: Transaction[];
  monthlyData: MonthlySummary[]; // Dados pré-calculados do App
  categories: Category[];
  savingsGoals: SavingsGoal[];
  recurringBills: RecurringBill[];
  recurringIncomes?: RecurringIncome[]; // Added prop
  userName?: string | null;
  onNavigate: (tab: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ 
  accounts, 
  creditCards, 
  transactions, 
  categories,
  savingsGoals,
  recurringBills,
  recurringIncomes = [],
  userName,
  onNavigate
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [chartView, setChartView] = useState<'all' | 'income' | 'expense'>('all');
  const [detailModalType, setDetailModalType] = useState<SummaryType>(null);

  // --- GLOBAL FILTERS STATE ---
  const [filterAccount, setFilterAccount] = useState<string>('all');
  const [filterCard, setFilterCard] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');

  // Navegação de Data
  const handlePrevMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const formattedDate = currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const targetMonth = currentDate.getMonth();
  const targetYear = currentDate.getFullYear();

  // Helper function to apply global filters to ANY transaction list
  const applyGlobalFilters = (txs: Transaction[]) => {
    return txs.filter(t => {
      // Filter by Type
      if (filterType !== 'all' && t.type !== filterType) return false;
      
      // Filter by Account
      if (filterAccount !== 'all' && t.account_id !== filterAccount) return false;

      // Filter by Credit Card
      if (filterCard !== 'all' && t.credit_card_id !== filterCard) return false;

      // Filter by Category
      if (filterCategory !== 'all' && t.category_id !== filterCategory) return false;

      return true;
    });
  };

  const clearFilters = () => {
    setFilterAccount('all');
    setFilterCard('all');
    setFilterCategory('all');
    setFilterType('all');
  };

  const hasActiveFilters = filterAccount !== 'all' || filterCard !== 'all' || filterCategory !== 'all' || filterType !== 'all';

  // Helper to identify invoice payments (to exclude from expenses)
  const isInvoicePayment = (t: Transaction) => t.description.startsWith('Pagamento de Fatura');
  // Helper to identify bill payments (to exclude from expenses - treated as transfer/commitment)
  const isBillPayment = (t: Transaction) => t.description.startsWith('Pagamento de Conta:');

  // --- SMART DATE LOGIC ---
  // Calculates the "Competence Date" (Billing Month) for a transaction
  const getBillingDate = (t: Transaction): Date => {
     const [y, m, d] = t.transaction_date.split('-').map(Number);
     // JS Date month is 0-indexed (0=Jan, 11=Dec)
     // m from split is 1-indexed (01=Jan)
     const purchaseDate = new Date(y, m - 1, d);

     // Logic for Credit Cards: Check Closing Day
     if (t.type === 'expense' && t.credit_card_id) {
        const card = creditCards.find(c => c.id === t.credit_card_id);
        if (card) {
           if (d > card.closing_day) {
              // Moves to next month's invoice
              // new Date handles month overflow automatically (e.g. Month 12 -> Year + 1, Month 0)
              return new Date(y, m, 1); 
           }
        }
     }
     
     return purchaseDate;
  };

  // 1. Raw Transactions for the Month (Date Filter Only)
  // Used for Budgets and totals that shouldn't change when filtering by 'Income' or specific accounts visually
  const rawMonthTransactions = useMemo(() => {
    return transactions.filter(t => {
      const billingDate = getBillingDate(t);
      return billingDate.getFullYear() === targetYear && billingDate.getMonth() === targetMonth;
    });
  }, [transactions, targetYear, targetMonth, creditCards]);

  // 2. Filtered Transactions (Date + UI Filters)
  // Used for Charts, Lists, and specific summaries
  const monthTransactions = useMemo(() => {
    return applyGlobalFilters(rawMonthTransactions);
  }, [rawMonthTransactions, filterAccount, filterCard, filterCategory, filterType]);

  // Cálculos do Mês
  const monthlyIncome = monthTransactions
    .filter(t => t.type === 'income' && !t.credit_card_id) 
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const monthlyExpense = monthTransactions
    .filter(t => t.type === 'expense' && !isInvoicePayment(t) && !isBillPayment(t))
    .reduce((acc, t) => acc + Number(t.amount), 0);
    
  const monthlyBalance = monthlyIncome - monthlyExpense;

  // Total Contas Fixas (Não afetado por filtros de transação, pois são previsões)
  const totalRecurring = recurringBills
    .filter(bill => bill.is_active)
    .reduce((acc, bill) => acc + Number(bill.amount), 0);
    
  // Total Rendas Fixas
  const totalRecurringIncome = recurringIncomes
    .filter(inc => inc.is_active)
    .reduce((acc, inc) => acc + Number(inc.amount), 0);

  // Totais Globais (Saldos Atuais)
  const totalBalance = useMemo(() => {
    if (filterAccount !== 'all') {
      const acc = accounts.find(a => a.id === filterAccount);
      return acc ? Number(acc.balance) : 0;
    }
    return accounts.reduce((acc, curr) => acc + Number(curr.balance), 0);
  }, [accounts, filterAccount]);

  // Limites e Faturas
  const { totalCreditUsed, availableLimit } = useMemo(() => {
    let cardsToCalc = creditCards;
    if (filterCard !== 'all') {
      cardsToCalc = creditCards.filter(c => c.id === filterCard);
    }
    
    const used = cardsToCalc.reduce((acc, curr) => acc + (curr.current_invoice_amount || 0), 0);
    const limit = cardsToCalc.reduce((acc, curr) => acc + Number(curr.credit_limit), 0);
    
    return {
      totalCreditUsed: used,
      availableLimit: limit - used
    };
  }, [creditCards, filterCard]);
  
  const totalSavings = savingsGoals.reduce((acc, curr) => acc + Number(curr.current_amount || 0), 0);

  // Gráfico de Pizza (Categorias do Mês)
  const pieData = monthTransactions.length > 0 
    ? categories.map(cat => ({
        name: cat.name,
        value: monthTransactions
          .filter(t => t.category_id === cat.id && t.type === 'expense' && !isInvoicePayment(t) && !isBillPayment(t))
          .reduce((sum, t) => sum + Number(t.amount), 0),
        color: cat.color || '#cbd5e1'
      })).filter(d => d.value > 0)
    : [];

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

  // Budgets Calculation
  // Uses rawMonthTransactions to ensure budgets are accurate even when visual filters are applied
  const budgets = useMemo(() => {
     return categories
       .filter(cat => cat.budget_limit && cat.budget_limit > 0)
       .map(cat => {
          const spent = rawMonthTransactions
            .filter(t => t.category_id === cat.id && t.type === 'expense' && !isInvoicePayment(t) && !isBillPayment(t))
            .reduce((sum, t) => sum + Number(t.amount), 0);
          return {
             ...cat,
             spent,
             percent: (spent / (cat.budget_limit || 1)) * 100
          };
       })
       .sort((a, b) => b.percent - a.percent); // Sort by highest percentage used
  }, [categories, rawMonthTransactions]);

  // Gráfico de Evolução (6 meses até a data selecionada)
  const chartData = useMemo(() => {
    const data: MonthlySummary[] = [];
    const tempDate = new Date(currentDate);
    
    for (let i = 5; i >= 0; i--) {
      // Calculate start of specific previous month
      const loopDate = new Date(tempDate.getFullYear(), tempDate.getMonth() - i, 1);
      const mName = loopDate.toLocaleString('pt-BR', { month: 'short' });
      
      const loopYear = loopDate.getFullYear();
      const loopMonth = loopDate.getMonth();
      
      // Filter using Billing Logic
      const rawTxsInMonth = transactions.filter(t => {
         const billingDate = getBillingDate(t);
         return billingDate.getFullYear() === loopYear && billingDate.getMonth() === loopMonth;
      });

      const tInMonth = applyGlobalFilters(rawTxsInMonth);
      
      const inc = tInMonth
        .filter(t => t.type === 'income' && !t.credit_card_id)
        .reduce((sum, t) => sum + Number(t.amount), 0);
        
      const exp = tInMonth
        .filter(t => t.type === 'expense' && !isInvoicePayment(t) && !isBillPayment(t))
        .reduce((sum, t) => sum + Number(t.amount), 0);
      
      data.push({
        month: mName.charAt(0).toUpperCase() + mName.slice(1),
        income: inc,
        expense: exp,
        savings: inc - exp
      });
    }
    return data;
  }, [transactions, currentDate, filterAccount, filterCard, filterCategory, filterType, creditCards]);

  const averageValue = useMemo(() => {
    if (chartData.length === 0) return 0;
    const key = chartView === 'all' ? 'income' : chartView; 
    const sum = chartData.reduce((acc, item) => acc + (chartView === 'all' ? (item.income + item.expense)/2 : item[chartView]), 0);
    return sum / chartData.length;
  }, [chartData, chartView]);

  const currentMonthSummary = chartData[chartData.length - 1] || { income: 0, expense: 0 };
  const prevMonthSummary = chartData[chartData.length - 2] || { income: 0, expense: 0 };
  const comparisonData = [prevMonthSummary, currentMonthSummary];

  const currency = (val: number) => `R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  
  const renderCustomLabel = (props: any) => {
    const { x, y, value, stroke } = props;
    if (!value) return null;
    return (
      <text x={x} y={y} dy={-10} fill={stroke} fontSize={10} textAnchor="middle" fontWeight="bold">
        {value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}
      </text>
    );
  };

  const displayName = userName ? userName.split(' ')[0] : 'Visitante';

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto animate-fadeIn pb-10">
      
      {/* Header com Navegação e Filtros */}
      <div className="flex flex-col gap-4 mb-2">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
              Olá, {displayName}! <span className="ml-2 text-2xl">👋</span>
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Aqui está o resumo das suas finanças</p>
          </div>
          
          <div className="flex flex-col items-end gap-2 w-full md:w-auto">
             <div className="flex items-center bg-white dark:bg-dark-900 rounded-lg p-1 border border-gray-200 dark:border-gray-800 shadow-md">
                <button 
                  onClick={handlePrevMonth}
                  className="p-1.5 hover:bg-gray-100 dark:hover:bg-dark-800 rounded-md min-w-0 flex-shrink-0 text-gray-500 dark:text-gray-400 transition-colors"
                >
                  <ChevronLeft size={20} />
                </button>
                <div className="px-4 py-1 flex items-center space-x-2 min-w-[160px] justify-center font-medium text-gray-900 dark:text-white capitalize">
                  <Calendar size={16} className="text-primary-500" />
                  <span>{formattedDate}</span>
                </div>
                <button 
                  onClick={handleNextMonth}
                  className="p-1.5 hover:bg-gray-100 dark:hover:bg-dark-800 rounded-md min-w-0 flex-shrink-0 text-gray-500 dark:text-gray-400 transition-colors"
                >
                  <ChevronRight size={20} />
                </button>
             </div>
             
             <p className="text-xs text-green-500 flex items-center">
               <span className="w-2 h-2 bg-green-500 rounded-full mr-1.5 animate-pulse"></span>
               Atualizado agora
            </p>
          </div>
        </div>

        {/* Global Filters Toolbar */}
        <div className="bg-white dark:bg-dark-900 p-4 rounded-xl border border-gray-100 dark:border-gray-800 shadow-md flex flex-col lg:flex-row items-center gap-4">
          <div className="flex items-center gap-2 text-gray-500 text-sm font-medium mr-2">
            <Filter size={16} />
            <span>Filtros:</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full">
            <select
              value={filterAccount}
              onChange={(e) => setFilterAccount(e.target.value)}
              className="w-full bg-gray-50 dark:bg-dark-950 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 text-sm rounded-lg p-2.5 focus:ring-1 focus:ring-primary-500 outline-none"
            >
              <option value="all">Todas as Contas</option>
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>{acc.name}</option>
              ))}
            </select>

            <select
              value={filterCard}
              onChange={(e) => setFilterCard(e.target.value)}
              className="w-full bg-gray-50 dark:bg-dark-950 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 text-sm rounded-lg p-2.5 focus:ring-1 focus:ring-primary-500 outline-none"
            >
              <option value="all">Todos os Cartões</option>
              {creditCards.map(card => (
                <option key={card.id} value={card.id}>{card.name}</option>
              ))}
            </select>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full bg-gray-50 dark:bg-dark-950 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 text-sm rounded-lg p-2.5 focus:ring-1 focus:ring-primary-500 outline-none"
            >
              <option value="all">Todas as Categorias</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full bg-gray-50 dark:bg-dark-950 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 text-sm rounded-lg p-2.5 focus:ring-1 focus:ring-primary-500 outline-none"
            >
              <option value="all">Receitas e Despesas</option>
              <option value="income">Apenas Receitas</option>
              <option value="expense">Apenas Despesas</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button 
              onClick={clearFilters}
              className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
              title="Limpar Filtros"
            >
              <XCircle size={20} />
            </button>
          )}
        </div>
      </div>

      {/* Row 1: Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 lg:gap-8">
        {/* Card 1: Saldo Total */}
        <div 
           onClick={() => setDetailModalType('balance')}
           className="min-w-0 bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md hover:shadow-lg relative overflow-hidden group cursor-pointer transition-all hover:border-green-500/30 hover:-translate-y-1"
        >
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                {filterAccount !== 'all' ? 'Saldo da Conta' : 'Saldo Total'}
              </p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{currency(totalBalance)}</h3>
            </div>
            <div className="p-3 bg-gray-100 dark:bg-dark-800 rounded-xl text-green-500 group-hover:bg-green-500 group-hover:text-white transition-colors">
              <Wallet size={24} />
            </div>
          </div>
          <div className="min-w-0 w-full bg-gray-100 dark:bg-dark-800 h-1.5 rounded-full overflow-hidden">
             <div className="bg-green-500 h-full w-[75%]"></div>
          </div>
          <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
             <Info size={16} className="text-gray-400" />
          </div>
        </div>

        {/* Card 2: Saldo do Mês */}
        <div 
           onClick={() => setDetailModalType('monthly')}
           className="min-w-0 bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md hover:shadow-lg relative overflow-hidden group cursor-pointer transition-all hover:border-green-500/30 hover:-translate-y-1"
        >
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Balanço do Mês</p>
              <h3 className={`text-2xl font-bold mt-1 ${monthlyBalance >= 0 ? 'text-gray-900 dark:text-white' : 'text-red-500'}`}>
                {currency(monthlyBalance)}
              </h3>
              <p className="text-xs text-gray-400 mt-1">
                {filterType === 'expense' ? 'Apenas Despesas' : `Receitas: ${currency(monthlyIncome)}`}
              </p>
            </div>
            <div className="p-3 bg-gray-100 dark:bg-dark-800 rounded-xl text-green-500 group-hover:bg-green-500 group-hover:text-white transition-colors">
              <TrendingUp size={24} />
            </div>
          </div>
          <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
             <Info size={16} className="text-gray-400" />
          </div>
        </div>

        {/* Card 3: Limite de Crédito */}
        <div 
           onClick={() => setDetailModalType('credit')}
           className="min-w-0 bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md hover:shadow-lg relative overflow-hidden group cursor-pointer transition-all hover:border-primary-500/30 hover:-translate-y-1"
        >
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Limite Disponível</p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{currency(availableLimit)}</h3>
              <p className="text-xs text-gray-400 mt-1">Faturas: {currency(totalCreditUsed)}</p>
            </div>
            <div className="p-3 bg-gray-100 dark:bg-dark-800 rounded-xl text-primary-500 group-hover:bg-primary-500 group-hover:text-white transition-colors">
              <CardIcon size={24} />
            </div>
          </div>
          <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
             <Info size={16} className="text-gray-400" />
          </div>
        </div>
        
        {/* Card 4: Contas Fixas */}
        <div 
           onClick={() => setDetailModalType('recurring')}
           className="min-w-0 bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md hover:shadow-lg relative overflow-hidden group cursor-pointer transition-all hover:border-indigo-500/30 hover:-translate-y-1"
        >
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Contas Fixas</p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{currency(totalRecurring)}</h3>
              <p className="text-xs text-gray-400 mt-1">Previsão de saída</p>
            </div>
            <div className="p-3 bg-gray-100 dark:bg-dark-800 rounded-xl text-indigo-500 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
              <Zap size={24} />
            </div>
          </div>
          <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
             <Info size={16} className="text-gray-400" />
          </div>
        </div>
        
        {/* Card 5: Rendas Fixas (Previsão) */}
        <div 
           className="min-w-0 bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md hover:shadow-lg relative overflow-hidden group transition-all hover:border-teal-500/30 hover:-translate-y-1"
        >
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Previsão Receita</p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{currency(totalRecurringIncome)}</h3>
              <p className="text-xs text-gray-400 mt-1">Rendas Fixas</p>
            </div>
            <div className="p-3 bg-gray-100 dark:bg-dark-800 rounded-xl text-teal-500 group-hover:bg-teal-500 group-hover:text-white transition-colors">
              <TrendingUp size={24} />
            </div>
          </div>
        </div>

      </div>

      {/* Row 2: Charts and Budgets */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
        
        {/* Expenses by Category */}
        <div className="min-w-0 bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md flex flex-col">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Despesas por Categoria</h3>
          <p className="text-sm text-gray-500 mb-6 capitalize">{formattedDate}</p>
          
          <div className="min-w-0" style={{ width: '100%', height: 300 }}>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px', color: '#fff' }}
                    itemStyle={{ color: '#fff' }}
                    formatter={(value: number) => currency(value)}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
               <div className="h-full w-full flex flex-col items-center justify-center text-center text-gray-500 dark:text-gray-600">
                  <PieChart size={48} className="mx-auto mb-2 opacity-50" />
                  <p>Nenhuma despesa para os filtros atuais</p>
               </div>
            )}
          </div>
        </div>

        {/* Monthly Evolution */}
        <div className="min-w-0 xl:col-span-2 bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md flex flex-col">
           <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Evolução Mensal</h3>
                <p className="text-sm text-gray-500">Últimos 6 meses até {formattedDate}</p>
              </div>
              
              <div className="flex bg-gray-100 dark:bg-dark-800 p-1 rounded-xl">
                <button 
                  onClick={() => setChartView('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${chartView === 'all' ? 'bg-white dark:bg-dark-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                >
                  Todos
                </button>
                <button 
                  onClick={() => setChartView('income')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${chartView === 'income' ? 'bg-white dark:bg-dark-900 text-emerald-600 shadow-sm' : 'text-gray-500 hover:text-emerald-500'}`}
                >
                  Receitas
                </button>
                <button 
                  onClick={() => setChartView('expense')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${chartView === 'expense' ? 'bg-white dark:bg-dark-900 text-red-500 shadow-sm' : 'text-gray-500 hover:text-red-400'}`}
                >
                  Despesas
                </button>
              </div>
           </div>
           
           <div className="min-w-0" style={{ width: '100%', height: 350 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1f2937" strokeOpacity={0.1} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} />
                
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px', color: '#fff' }}
                  itemStyle={{ color: '#fff' }}
                  formatter={(value: number, name: string) => [currency(value), name === 'income' ? 'Receita' : 'Despesa']}
                />
                
                <ReferenceLine y={averageValue} stroke="#6b7280" strokeDasharray="3 3" strokeOpacity={0.5} label={{ value: 'Média', fill: '#6b7280', fontSize: 10, position: 'right' }} />

                {(chartView === 'all' || chartView === 'income') && (
                  <Area 
                    type="monotone" 
                    dataKey="income" 
                    name="income"
                    stroke="#10b981" 
                    strokeWidth={3} 
                    fillOpacity={1} 
                    fill="url(#colorIncome)" 
                    activeDot={{ r: 6 }}
                  >
                    {chartView === 'income' && <LabelList dataKey="income" content={renderCustomLabel} stroke="#10b981" />}
                  </Area>
                )}

                {(chartView === 'all' || chartView === 'expense') && (
                  <Area 
                    type="monotone" 
                    dataKey="expense" 
                    name="expense"
                    stroke="#ef4444" 
                    strokeWidth={3} 
                    fillOpacity={1} 
                    fill="url(#colorExpense)" 
                    activeDot={{ r: 6 }}
                  >
                    {chartView === 'expense' && <LabelList dataKey="expense" content={renderCustomLabel} stroke="#ef4444" />}
                  </Area>
                )}
              </AreaChart>
            </ResponsiveContainer>
           </div>
        </div>
      </div>

      {/* Row 3: Budget Widget (NEW) */}
      <div className="bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md">
         <div className="flex justify-between items-center mb-6">
            <div>
               <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Target size={20} className="text-primary-500" /> Orçamentos Mensais
               </h3>
               <p className="text-sm text-gray-500">Acompanhe seus limites de gastos por categoria</p>
            </div>
            <button 
              onClick={() => onNavigate('budgets')}
              className="text-xs text-primary-500 hover:text-primary-600 font-medium"
            >
              Gerenciar Limites
            </button>
         </div>
         
         {budgets.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {budgets.map(cat => {
                  const percent = Math.min(100, cat.percent);
                  let colorClass = 'bg-emerald-500';
                  if (percent >= 100) colorClass = 'bg-red-500';
                  else if (percent >= 75) colorClass = 'bg-yellow-500';

                  return (
                     <div key={cat.id} className="space-y-2">
                        <div className="flex justify-between text-sm">
                           <span className="font-medium text-gray-700 dark:text-gray-300">{cat.name}</span>
                           <span className={percent >= 100 ? 'text-red-500 font-bold' : 'text-gray-500'}>
                              {currency(cat.spent)} / {currency(cat.budget_limit || 0)}
                           </span>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-dark-800 h-2.5 rounded-full overflow-hidden">
                           <div className={`h-full ${colorClass} rounded-full transition-all duration-500`} style={{ width: `${percent}%` }}></div>
                        </div>
                        <div className="flex justify-end">
                           <span className="text-xs text-gray-400">{cat.percent.toFixed(0)}% utilizado</span>
                        </div>
                     </div>
                  )
               })}
            </div>
         ) : (
            <div className="text-center py-8 text-gray-500">
               <Target size={32} className="mx-auto mb-2 opacity-20" />
               <p className="text-sm">Nenhum orçamento definido. Configure nas categorias.</p>
            </div>
         )}
      </div>

      {/* Row 4: Detail Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
         
         {/* Column 1: Accounts & Cards */}
         <div className="space-y-6">
            <div className="bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md">
               <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-gray-900 dark:text-white">Minhas Contas</h3>
                  <button 
                    onClick={() => onNavigate('accounts')}
                    className="text-xs text-primary-500 hover:text-primary-400"
                  >
                    Ver todas
                  </button>
               </div>
               {accounts.length > 0 ? (
                 <div className="space-y-4">
                    {accounts.slice(0, 3).map(acc => (
                      <div key={acc.id} className="flex justify-between items-center p-3 rounded-lg bg-gray-50 dark:bg-dark-950/50 hover:bg-gray-100 dark:hover:bg-dark-800 transition-colors">
                         <div className="flex items-center space-x-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs text-white font-bold ${acc.color?.includes('bg-') ? acc.color.replace('bg-', 'bg-opacity-80 bg-') : 'bg-gray-600'}`}>
                               {acc.name.charAt(0)}
                            </div>
                            <div>
                               <p className="text-sm font-medium text-gray-900 dark:text-white">{acc.name}</p>
                               <p className="text-xs text-gray-500">Saldo atual</p>
                            </div>
                         </div>
                         <span className="text-sm font-semibold text-gray-900 dark:text-white">{currency(acc.balance)}</span>
                      </div>
                    ))}
                 </div>
               ) : (
                 <p className="text-center text-gray-500 text-sm py-8">Nenhuma conta cadastrada</p>
               )}
            </div>

            <div className="bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md">
               <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-gray-900 dark:text-white">Cartões de Crédito</h3>
                  <button 
                    onClick={() => onNavigate('cards')}
                    className="text-xs text-primary-500 hover:text-primary-400"
                  >
                    Ver todos
                  </button>
               </div>
               {creditCards.length > 0 ? (
                 <div className="space-y-4">
                    {creditCards.slice(0, 2).map(card => (
                      <div key={card.id} className="flex justify-between items-center p-3 rounded-lg bg-gray-50 dark:bg-dark-950/50 hover:bg-gray-100 dark:hover:bg-dark-800 transition-colors">
                         <div className="flex items-center space-x-3">
                            <div className="p-2 bg-purple-500/10 text-purple-500 rounded-lg">
                               <CardIcon size={16} />
                            </div>
                            <div>
                               <p className="text-sm font-medium text-gray-900 dark:text-white">{card.name}</p>
                               <p className="text-xs text-gray-500">Fatura: {currency(card.current_invoice_amount || 0)}</p>
                            </div>
                         </div>
                      </div>
                    ))}
                 </div>
               ) : (
                 <p className="text-center text-gray-500 text-sm py-8">Nenhum cartão cadastrado</p>
               )}
            </div>
         </div>

         {/* Column 2: Recent Transactions */}
         <div className="bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md flex flex-col h-full">
            <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-gray-900 dark:text-white">Transações de {currentDate.toLocaleString('pt-BR', { month: 'long' })}</h3>
                <button 
                  onClick={() => onNavigate('transactions')}
                  className="text-xs text-primary-500 hover:text-primary-400"
                >
                  Ver todas
                </button>
            </div>
            
            {monthTransactions.length > 0 ? (
              <div className="flex-1 space-y-5 overflow-y-auto pr-2 custom-scrollbar max-h-[400px]">
                 {monthTransactions.slice(0, 6).map(t => {
                   const isCardPayment = t.type === 'income' && t.credit_card_id;
                   
                   return (
                     <div key={t.id} className="flex items-center justify-between group cursor-pointer border-b border-gray-50 dark:border-gray-800 pb-3 last:border-0 last:pb-0">
                        <div className="flex items-center space-x-4">
                           <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-gray-500 bg-opacity-10 text-xl`}>
                              {/* Simple icon mapping */}
                              {isCardPayment ? '💳' : (t.type === 'income' ? '💰' : '💸')}
                           </div>
                           <div>
                              <p className="text-sm font-medium text-gray-900 dark:text-white group-hover:text-primary-400 transition-colors">{t.description}</p>
                              <p className="text-xs text-gray-500">{new Date(t.transaction_date).toLocaleDateString('pt-BR')}</p>
                           </div>
                        </div>
                        <span className={`text-sm font-bold ${
                           isCardPayment 
                              ? 'text-blue-500' // Pagamento de cartão em Azul
                              : t.type === 'income' ? 'text-green-500' : 'text-gray-900 dark:text-white'
                        }`}>
                           {isCardPayment ? '' : (t.type === 'income' ? '+' : '-')} {currency(t.amount)}
                        </span>
                     </div>
                   );
                 })}
              </div>
            ) : (
               <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
                  Nenhuma transação para os filtros atuais
               </div>
            )}
         </div>

         {/* Column 3: Savings & Comparison */}
         <div className="space-y-6">
             {/* Savings Goals */}
             <div className="bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md">
               <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-gray-900 dark:text-white">Metas de Economia</h3>
                  <button 
                    onClick={() => onNavigate('savings')}
                    className="text-xs text-primary-500 hover:text-primary-400"
                  >
                    Ver todas
                  </button>
               </div>
               
               {savingsGoals.length > 0 ? (
                  <div className="space-y-4">
                    {savingsGoals.slice(0, 3).map(goal => {
                      const percent = goal.target_amount > 0 ? Math.min(100, (goal.current_amount / goal.target_amount) * 100) : 0;
                      return (
                        <div key={goal.id} className="space-y-2">
                          <div className="flex justify-between text-xs">
                             <span className="font-medium text-gray-700 dark:text-gray-300">{goal.name}</span>
                             <span className="text-gray-500">{percent.toFixed(0)}%</span>
                          </div>
                          <div className="w-full bg-gray-100 dark:bg-dark-950 h-2 rounded-full overflow-hidden">
                             <div className="bg-orange-500 h-full rounded-full" style={{ width: `${percent}%` }}></div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
               ) : (
                 <p className="text-center text-gray-500 text-sm py-8">Nenhuma meta cadastrada</p>
               )}
             </div>

             {/* Monthly Comparison Mini Chart */}
             <div className="bg-white dark:bg-dark-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-md min-w-0">
                <div className="flex justify-between items-start mb-4">
                   <div>
                     <h3 className="font-bold text-gray-900 dark:text-white">Comparativo</h3>
                     <p className="text-xs text-gray-500">{prevMonthSummary.month} vs {currentMonthSummary.month}</p>
                   </div>
                   <div className="text-green-500 text-sm font-bold"></div>
                </div>
                <div style={{ width: '100%', height: 150 }} className="min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparisonData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1f2937" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 10}} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111827', border: 'none', color: '#fff', fontSize: '12px' }}
                        cursor={{fill: 'transparent'}}
                      />
                      <Legend iconSize={8} wrapperStyle={{fontSize: '10px'}} />
                      <Bar name="Receitas" dataKey="income" fill="#10b981" radius={[2, 2, 0, 0]} barSize={20} />
                      <Bar name="Despesas" dataKey="expense" fill="#ef4444" radius={[2, 2, 0, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
             </div>
         </div>

      </div>
      
      {/* Detail Modal */}
      <SummaryDetailModal 
        isOpen={!!detailModalType}
        onClose={() => setDetailModalType(null)}
        type={detailModalType}
        data={{
           accounts,
           creditCards,
           transactions: monthTransactions,
           recurringBills,
           savingsGoals,
           categories,
           monthlyTotals: {
              income: monthlyIncome,
              expense: monthlyExpense,
              balance: monthlyBalance
           }
        }}
      />
    </div>
  );
};

export default Dashboard;