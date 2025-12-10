
import React, { useState } from 'react';
import { RecurringBill, Category, Account, CreditCard, BillPayment } from '../types';
import { Plus, Zap, Calendar, Pencil, Trash2, X, Check, DollarSign, Wallet, ChevronLeft, ChevronRight, AlertCircle, Clock } from 'lucide-react';
import { supabaseService, isSupabaseConfigured } from '../services/supabase';

interface Props {
  bills: RecurringBill[];
  billPayments: BillPayment[];
  categories: Category[];
  accounts: Account[];
  creditCards: CreditCard[];
  onBillsChange: () => void;
  onPayBill: (bill: RecurringBill, amount: number, date: string, accountId: string) => void;
  onDeleteBill: (id: string) => void;
}

const RecurringBills: React.FC<Props> = ({ 
  bills, 
  billPayments, 
  categories, 
  accounts, 
  creditCards, 
  onBillsChange, 
  onPayBill,
  onDeleteBill
}) => {
  const [viewDate, setViewDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<RecurringBill | null>(null);
  
  // Payment Modal State
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [billToPay, setBillToPay] = useState<RecurringBill | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState('');
  const [payAccountId, setPayAccountId] = useState('');

  // Form State
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('5');
  const [catId, setCatId] = useState('');
  const [sourceId, setSourceId] = useState('');

  // Navegação de Mês
  const handlePrevMonth = () => {
    setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const openModal = (bill?: RecurringBill) => {
    if (bill) {
      setEditingBill(bill);
      setName(bill.name);
      setAmount(bill.amount.toString());
      setDueDay(bill.due_day.toString());
      setCatId(bill.category_id || '');
      setSourceId(bill.account_id || '');
    } else {
      setEditingBill(null);
      setName('');
      setAmount('');
      setDueDay('5');
      setCatId('');
      setSourceId('');
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      alert("Disponível apenas com banco de dados conectado.");
      return;
    }

    const billData = {
      name,
      amount: parseFloat(amount),
      due_day: parseInt(dueDay),
      category_id: catId || null,
      account_id: sourceId || null,
      is_active: true
    };

    if (editingBill) {
      await supabaseService.updateRecurringBill(editingBill.id, billData);
    } else {
      await supabaseService.createRecurringBill(billData);
    }
    
    setIsModalOpen(false);
    onBillsChange();
  };

  const openPayModal = (bill: RecurringBill) => {
    setBillToPay(bill);
    setPayAmount(bill.amount.toString());
    
    // Default payment date matches the view month/year + due day
    const paymentTargetDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), bill.due_day);
    // Format to YYYY-MM-DD, handling timezone simply
    const yyyy = paymentTargetDate.getFullYear();
    const mm = String(paymentTargetDate.getMonth() + 1).padStart(2, '0');
    const dd = String(paymentTargetDate.getDate()).padStart(2, '0');
    
    setPayDate(`${yyyy}-${mm}-${dd}`);
    
    // Try to pre-select linked account
    setPayAccountId(bill.account_id || '');
    setPayModalOpen(true);
  };

  const handleConfirmPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (billToPay && payAccountId) {
      onPayBill(billToPay, parseFloat(payAmount), payDate, payAccountId);
      setPayModalOpen(false);
    }
  };

  // Verifica status baseado no MÊS VISUALIZADO (viewDate)
  const getBillStatus = (bill: RecurringBill) => {
    const viewMonthStr = viewDate.toISOString().substring(0, 7); // YYYY-MM
    
    // Check if there is a payment record for this specific reference month
    const isPaid = billPayments.some(p => 
      p.recurring_bill_id === bill.id && 
      (p.reference_month?.startsWith(viewMonthStr) || p.paid_at.startsWith(viewMonthStr))
    );

    if (isPaid) return 'paid';

    // Check Overdue
    const today = new Date();
    // Reset hours for accurate date comparison
    today.setHours(0,0,0,0);
    
    const dueDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), bill.due_day);
    
    // Se a data de vencimento já passou E não foi pago -> Vencido
    if (dueDate < today) return 'overdue';
    
    return 'pending';
  };

  const formattedViewDate = viewDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-8 animate-fadeIn pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Contas Fixas</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Gerencie suas assinaturas e contas recorrentes</p>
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
                  <Calendar size={16} className="text-indigo-500" />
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
             <span className="hidden sm:inline">Nova Conta</span>
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        {bills.map(bill => {
          const category = categories.find(c => c.id === bill.category_id);
          const status = getBillStatus(bill);
          
          let statusColor = '';
          let StatusIcon = Zap;
          let statusText = '';

          switch (status) {
             case 'paid':
                statusColor = 'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400';
                StatusIcon = Check;
                statusText = 'PAGO';
                break;
             case 'overdue':
                statusColor = 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400';
                StatusIcon = AlertCircle;
                statusText = 'VENCIDO';
                break;
             default: // pending
                statusColor = 'bg-gray-100 text-gray-600 dark:bg-dark-800 dark:text-gray-400';
                StatusIcon = Clock;
                statusText = 'PENDENTE';
                break;
          }
          
          return (
            <div key={bill.id} className={`bg-white dark:bg-dark-900 p-6 lg:p-8 rounded-2xl shadow-md border border-gray-100 dark:border-gray-800 hover:shadow-xl transition-shadow relative group ${status === 'paid' ? 'opacity-80' : ''}`}>
              <div className="absolute top-4 right-4 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                 <button onClick={() => openModal(bill)} className="p-1.5 text-gray-400 hover:text-primary-500 bg-gray-50 dark:bg-dark-800 rounded-lg transition-colors">
                    <Pencil size={14} />
                 </button>
                 <button onClick={() => onDeleteBill(bill.id)} className="p-1.5 text-gray-400 hover:text-red-500 bg-gray-50 dark:bg-dark-800 rounded-lg transition-colors">
                    <Trash2 size={14} />
                 </button>
              </div>

              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl ${statusColor}`}>
                  <StatusIcon size={24} />
                </div>
                <div className="text-right">
                   <p className="font-bold text-gray-900 dark:text-white text-lg">R$ {bill.amount.toLocaleString('pt-BR')}</p>
                   <span className={`text-xs font-medium flex items-center justify-end ${status === 'overdue' ? 'text-red-500' : 'text-gray-400'}`}>
                      <Calendar size={12} className="mr-1" /> Dia {bill.due_day}
                   </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                   <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 line-clamp-1">{bill.name}</h3>
                   <div className="flex items-center space-x-2 text-sm text-gray-500 mt-1">
                      {category && (
                         <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-dark-800 text-xs border border-gray-200 dark:border-gray-700">
                            {category.name}
                         </span>
                      )}
                      <span className={`text-[10px] font-bold border px-2 py-0.5 rounded-md uppercase ${
                         status === 'paid' ? 'border-green-500 text-green-500' : 
                         status === 'overdue' ? 'border-red-500 text-red-500' : 
                         'border-gray-300 text-gray-400'
                      }`}>
                         {statusText}
                      </span>
                   </div>
                </div>
                
                {status !== 'paid' && (
                  <button 
                    onClick={() => openPayModal(bill)}
                    className="p-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg shadow-sm transition-colors mt-2"
                    title="Dar baixa / Pagar"
                  >
                    <Check size={18} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
        
        {bills.length === 0 && (
          <div className="col-span-full py-16 text-center text-gray-400">
             <Zap size={48} className="mx-auto mb-4 opacity-20" />
             <p>Nenhuma conta fixa cadastrada.</p>
          </div>
        )}
      </div>

      {/* Edit/Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-dark-950 w-full max-w-md rounded-2xl border border-gray-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
             <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-dark-900">
                <h3 className="text-lg font-bold text-white">
                   {editingBill ? 'Editar Conta Fixa' : 'Nova Conta Fixa'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white transition-colors">
                  <X size={20} />
                </button>
             </div>
             <div className="p-6 overflow-y-auto custom-scrollbar space-y-5">
               <form id="recurring-bill-form" onSubmit={handleSave} className="space-y-5">
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Nome</label>
                     <input required type="text" value={name} onChange={e => setName(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-emerald-500 block p-2.5 outline-none" placeholder="Ex: Aluguel..." />
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Valor (R$)</label>
                     <input required type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-emerald-500 block p-2.5 outline-none" placeholder="0,00" />
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Dia de Vencimento</label>
                     <input required type="number" min="1" max="31" value={dueDay} onChange={e => setDueDay(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-emerald-500 block p-2.5 outline-none" />
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Categoria</label>
                     <select required value={catId} onChange={e => setCatId(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-emerald-500 block p-2.5 outline-none">
                        <option value="">Selecione uma categoria</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                     </select>
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Conta Padrão (Opcional)</label>
                     <select value={sourceId} onChange={e => setSourceId(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-emerald-500 block p-2.5 outline-none">
                        <option value="">Selecione a conta</option>
                        <optgroup label="Contas">
                           {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                        </optgroup>
                     </select>
                  </div>
               </form>
             </div>
             <div className="p-6 border-t border-gray-800 bg-dark-900 flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-2.5 border border-gray-700 text-white rounded-lg hover:bg-gray-800">Cancelar</button>
                <button type="submit" form="recurring-bill-form" className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-lg shadow-lg">Salvar</button>
             </div>
          </div>
        </div>
      )}

      {/* Pay Modal */}
      {payModalOpen && billToPay && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fadeIn">
            <div className="bg-dark-950 w-full max-w-md rounded-2xl border border-gray-800 shadow-2xl overflow-hidden flex flex-col">
               <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-dark-900">
                  <h3 className="text-lg font-bold text-white">Dar Baixa: {billToPay.name}</h3>
                  <button onClick={() => setPayModalOpen(false)} className="text-gray-400 hover:text-white">
                     <X size={20} />
                  </button>
               </div>
               <form onSubmit={handleConfirmPay} className="p-6 space-y-5">
                  <div className="bg-indigo-900/20 border border-indigo-900/30 p-4 rounded-lg">
                      <p className="text-sm text-indigo-300">Competência (Mês Referência)</p>
                      <p className="text-lg font-bold text-white capitalize">{formattedViewDate}</p>
                  </div>

                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Valor Pago</label>
                     <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-500"><DollarSign size={16}/></div>
                        <input required type="number" step="0.01" value={payAmount} onChange={e => setPayAmount(e.target.value)} className="w-full pl-9 bg-dark-900 border border-gray-800 text-white rounded-lg focus:ring-emerald-500 block p-2.5 outline-none"/>
                     </div>
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Conta de Pagamento</label>
                     <div className="relative">
                         <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500"><Wallet size={16}/></div>
                         <select required value={payAccountId} onChange={e => setPayAccountId(e.target.value)} className="w-full pl-9 bg-dark-900 border border-gray-800 text-white rounded-lg focus:ring-emerald-500 block p-2.5 outline-none appearance-none">
                            <option value="">Selecione a conta</option>
                            {accounts.map(a => <option key={a.id} value={a.id}>{a.name} (R$ {a.balance.toLocaleString('pt-BR')})</option>)}
                         </select>
                     </div>
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-sm font-semibold text-gray-300">Data do Pagamento</label>
                     <input required type="date" value={payDate} onChange={e => setPayDate(e.target.value)} className="w-full bg-dark-900 border border-gray-800 text-white rounded-lg focus:ring-emerald-500 block p-2.5 outline-none"/>
                  </div>
                  <button type="submit" className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-lg shadow-lg mt-2">Confirmar Pagamento</button>
               </form>
            </div>
         </div>
      )}
    </div>
  );
};

export default RecurringBills;
