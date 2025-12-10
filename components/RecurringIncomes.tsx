import React, { useState } from 'react';
import { RecurringIncome, Category, Account } from '../types';
import { Plus, TrendingUp, Calendar, Pencil, Trash2, X, Check, DollarSign, Wallet, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { supabaseService, isSupabaseConfigured } from '../services/supabase';

interface Props {
  incomes: RecurringIncome[];
  categories: Category[];
  accounts: Account[];
  onIncomesChange: () => void;
  onReceiveIncome: (income: RecurringIncome, amount: number, date: string, accountId: string) => void;
  onDeleteIncome: (id: string) => void;
}

const RecurringIncomes: React.FC<Props> = ({ 
  incomes, 
  categories, 
  accounts, 
  onIncomesChange, 
  onReceiveIncome,
  onDeleteIncome
}) => {
  const [viewDate, setViewDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<RecurringIncome | null>(null);
  
  // Receive Modal State
  const [receiveModalOpen, setReceiveModalOpen] = useState(false);
  const [incomeToReceive, setIncomeToReceive] = useState<RecurringIncome | null>(null);
  const [receiveAmount, setReceiveAmount] = useState('');
  const [receiveDate, setReceiveDate] = useState('');
  const [receiveAccountId, setReceiveAccountId] = useState('');

  // Form State
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dayOfMonth, setDayOfMonth] = useState('5');
  const [catId, setCatId] = useState('');
  const [sourceId, setSourceId] = useState('');
  const [notes, setNotes] = useState('');

  // Navegação de Mês
  const handlePrevMonth = () => {
    setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const openModal = (income?: RecurringIncome) => {
    if (income) {
      setEditingIncome(income);
      setName(income.name);
      setAmount(income.amount.toString());
      setDayOfMonth(income.day_of_month.toString());
      setCatId(income.category_id || '');
      setSourceId(income.account_id || '');
      setNotes(income.notes || '');
    } else {
      setEditingIncome(null);
      setName('');
      setAmount('');
      setDayOfMonth('5');
      setCatId('');
      setSourceId('');
      setNotes('');
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      alert("Disponível apenas com banco de dados conectado.");
      return;
    }

    const incomeData = {
      name,
      amount: parseFloat(amount),
      day_of_month: parseInt(dayOfMonth),
      category_id: catId || null,
      account_id: sourceId || null,
      is_active: true,
      notes: notes
    };

    if (editingIncome) {
      await supabaseService.updateRecurringIncome(editingIncome.id, incomeData);
    } else {
      await supabaseService.createRecurringIncome(incomeData);
    }
    
    setIsModalOpen(false);
    onIncomesChange();
  };

  const openReceiveModal = (income: RecurringIncome) => {
    setIncomeToReceive(income);
    setReceiveAmount(income.amount.toString());
    
    const targetDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), income.day_of_month);
    const yyyy = targetDate.getFullYear();
    const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
    const dd = String(targetDate.getDate()).padStart(2, '0');
    
    setReceiveDate(`${yyyy}-${mm}-${dd}`);
    setReceiveAccountId(income.account_id || '');
    setReceiveModalOpen(true);
  };

  const handleConfirmReceive = (e: React.FormEvent) => {
    e.preventDefault();
    if (incomeToReceive && receiveAccountId) {
      onReceiveIncome(incomeToReceive, parseFloat(receiveAmount), receiveDate, receiveAccountId);
      setReceiveModalOpen(false);
    }
  };

  const formattedViewDate = viewDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-8 animate-fadeIn pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Rendas Fixas</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Gerencie suas receitas recorrentes e salários</p>
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
           {/* Month Navigator */}
           <div className="flex items-center bg-white dark:bg-dark-900 rounded-lg p-1 border border-gray-200 dark:border-gray-800 shadow-sm mx-auto md:mx-0">
                <button 
                  onClick={handlePrevMonth}
                  className="p-1.5 hover:bg-gray-100 dark:hover:bg-dark-800 rounded-md text-gray-500 dark:text-gray-400 transition-colors"
                >
                  <ChevronLeft size={20} />
                </button>
                <div className="px-4 py-1 flex items-center space-x-2 min-w-[140px] justify-center font-medium text-gray-900 dark:text-white capitalize">
                  <Calendar size={16} className="text-teal-500" />
                  <span>{formattedViewDate}</span>
                </div>
                <button 
                  onClick={handleNextMonth}
                  className="p-1.5 hover:bg-gray-100 dark:hover:bg-dark-800 rounded-md text-gray-500 dark:text-gray-400 transition-colors"
                >
                  <ChevronRight size={20} />
                </button>
           </div>

           <button 
             onClick={() => openModal()}
             className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 shadow-sm transition-colors whitespace-nowrap"
           >
             <Plus size={20} />
             <span className="hidden sm:inline">Nova Renda</span>
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        {incomes.map(income => {
          const category = categories.find(c => c.id === income.category_id);
          
          return (
            <div key={income.id} className="bg-white dark:bg-dark-900 p-6 lg:p-8 rounded-2xl shadow-md border border-gray-100 dark:border-gray-800 hover:shadow-xl transition-shadow relative group">
              <div className="absolute top-4 right-4 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                 <button onClick={() => openModal(income)} className="p-1.5 text-gray-400 hover:text-primary-500 bg-gray-50 dark:bg-dark-800 rounded-lg transition-colors">
                    <Pencil size={14} />
                 </button>
                 <button onClick={() => onDeleteIncome(income.id)} className="p-1.5 text-gray-400 hover:text-red-500 bg-gray-50 dark:bg-dark-800 rounded-lg transition-colors">
                    <Trash2 size={14} />
                 </button>
              </div>

              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-teal-100 text-teal-600 dark:bg-teal-900/20 dark:text-teal-400">
                  <TrendingUp size={24} />
                </div>
                <div className="text-right">
                   <p className="font-bold text-gray-900 dark:text-white text-lg">R$ {income.amount.toLocaleString('pt-BR')}</p>
                   <span className="text-xs font-medium flex items-center justify-end text-gray-400">
                      <Calendar size={12} className="mr-1" /> Dia {income.day_of_month}
                   </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                   <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 line-clamp-1">{income.name}</h3>
                   <div className="flex items-center space-x-2 text-sm text-gray-500 mt-1">
                      {category && (
                         <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-dark-800 text-xs border border-gray-200 dark:border-gray-700">
                            {category.name}
                         </span>
                      )}
                      <span className="text-[10px] font-bold border px-2 py-0.5 rounded-md uppercase border-gray-300 text-gray-400">
                         PREVISÃO
                      </span>
                   </div>
                </div>
                
                <button 
                  onClick={() => openReceiveModal(income)}
                  className="p-2 bg-teal-500 hover:bg-teal-600 text-white rounded-lg shadow-sm transition-colors mt-2"
                  title="Dar baixa / Receber"
                >
                  <Check size={18} />
                </button>
              </div>
            </div>
          );
        })}
        
        {incomes.length === 0 && (
          <div className="col-span-full py-16 text-center text-gray-400">
             <TrendingUp size={48} className="mx-auto mb-4 opacity-20" />
             <p>Nenhuma renda fixa cadastrada.</p>
          </div>
        )}
      </div>

      {/* Edit/Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-dark-950 w-full max-w-md rounded-2xl border border-gray-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
             <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-dark-900">
                <h3 className="text-lg font-bold text-white">
                   {editingIncome ? 'Editar Renda Fixa' : 'Nova Renda Fixa'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white transition-colors">
                  <X size={20} />
                </button>
             </div>
             <div className="p-6 overflow-y-auto custom-scrollbar space-y-5">
               <form id="recurring-income-form" onSubmit={handleSave} className="space-y-5">
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Nome</label>
                     <input required type="text" value={name} onChange={e => setName(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-teal-500 block p-2.5 outline-none" placeholder="Ex: Salário..." />
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Valor (R$)</label>
                     <input required type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-teal-500 block p-2.5 outline-none" placeholder="0,00" />
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Dia de Recebimento</label>
                     <input required type="number" min="1" max="31" value={dayOfMonth} onChange={e => setDayOfMonth(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-teal-500 block p-2.5 outline-none" />
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Categoria</label>
                     <select required value={catId} onChange={e => setCatId(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-teal-500 block p-2.5 outline-none">
                        <option value="">Selecione uma categoria</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                     </select>
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Conta de Destino (Opcional)</label>
                     <select value={sourceId} onChange={e => setSourceId(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-teal-500 block p-2.5 outline-none">
                        <option value="">Selecione a conta</option>
                        {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                     </select>
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Observações</label>
                     <input type="text" value={notes} onChange={e => setNotes(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-teal-500 block p-2.5 outline-none" />
                  </div>
               </form>
             </div>
             <div className="p-6 border-t border-gray-800 bg-dark-900 flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-2.5 border border-gray-700 text-white rounded-lg hover:bg-gray-800">Cancelar</button>
                <button type="submit" form="recurring-income-form" className="flex-1 py-2.5 bg-teal-500 hover:bg-teal-600 text-white font-bold rounded-lg shadow-lg">Salvar</button>
             </div>
          </div>
        </div>
      )}

      {/* Receive Modal */}
      {receiveModalOpen && incomeToReceive && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fadeIn">
            <div className="bg-dark-950 w-full max-w-md rounded-2xl border border-gray-800 shadow-2xl overflow-hidden flex flex-col">
               <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-dark-900">
                  <h3 className="text-lg font-bold text-white">Receber: {incomeToReceive.name}</h3>
                  <button onClick={() => setReceiveModalOpen(false)} className="text-gray-400 hover:text-white">
                     <X size={20} />
                  </button>
               </div>
               <form onSubmit={handleConfirmReceive} className="p-6 space-y-5">
                  <div className="bg-teal-900/20 border border-teal-900/30 p-4 rounded-lg">
                      <p className="text-sm text-teal-300">Competência</p>
                      <p className="text-lg font-bold text-white capitalize">{formattedViewDate}</p>
                  </div>

                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Valor Recebido</label>
                     <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-teal-500"><DollarSign size={16}/></div>
                        <input required type="number" step="0.01" value={receiveAmount} onChange={e => setReceiveAmount(e.target.value)} className="w-full pl-9 bg-dark-900 border border-gray-800 text-white rounded-lg focus:ring-teal-500 block p-2.5 outline-none"/>
                     </div>
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Conta de Destino</label>
                     <div className="relative">
                         <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500"><Wallet size={16}/></div>
                         <select required value={receiveAccountId} onChange={e => setReceiveAccountId(e.target.value)} className="w-full pl-9 bg-dark-900 border border-gray-800 text-white rounded-lg focus:ring-teal-500 block p-2.5 outline-none appearance-none">
                            <option value="">Selecione a conta</option>
                            {accounts.map(a => <option key={a.id} value={a.id}>{a.name} (R$ {a.balance.toLocaleString('pt-BR')})</option>)}
                         </select>
                     </div>
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Data do Recebimento</label>
                     <input required type="date" value={receiveDate} onChange={e => setReceiveDate(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white rounded-lg focus:ring-teal-500 block p-2.5 outline-none"/>
                  </div>
                  <button type="submit" className="w-full py-3 bg-teal-500 hover:bg-teal-600 text-white font-bold rounded-lg shadow-lg mt-2">Confirmar Recebimento</button>
               </form>
            </div>
         </div>
      )}
    </div>
  );
};

export default RecurringIncomes;