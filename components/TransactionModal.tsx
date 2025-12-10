
import React, { useState, useEffect } from 'react';
import { X, Calendar as CalendarIcon, Wallet, CreditCard as CardIcon, AlignLeft } from 'lucide-react';
import { Transaction, Category, Account, CreditCard, TransactionType } from '../types';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveTransaction: (t: Omit<Transaction, 'id'>, id?: string) => void;
  transactionToEdit?: Transaction | null;
  categories: Category[];
  accounts: Account[];
  creditCards: CreditCard[];
}

const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  onSaveTransaction,
  transactionToEdit,
  categories,
  accounts,
  creditCards
}) => {
  // Form State
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [catId, setCatId] = useState('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');

  // Payment Logic State
  const [paymentMethod, setPaymentMethod] = useState<'debit' | 'credit'>('debit'); // 'debit' = À Vista (Account), 'credit' = Cartão
  const [sourceId, setSourceId] = useState(''); // Stores account_id OR credit_card_id

  // Installment State
  const [isInstallment, setIsInstallment] = useState(false);
  const [installments, setInstallments] = useState(2);

  // Initialize Form
  useEffect(() => {
    if (isOpen) {
      if (transactionToEdit) {
        setDesc(transactionToEdit.description);
        setAmount(transactionToEdit.amount.toString());
        setType(transactionToEdit.type);
        setCatId(transactionToEdit.category_id || '');
        setDate(transactionToEdit.transaction_date);
        setNotes(transactionToEdit.notes || '');

        // Determine Payment Method & Source
        if (transactionToEdit.credit_card_id) {
          setPaymentMethod('credit');
          setSourceId(transactionToEdit.credit_card_id);
          setIsInstallment(!!transactionToEdit.installment_count && transactionToEdit.installment_count > 1);
          setInstallments(transactionToEdit.installment_count || 2);
        } else {
          setPaymentMethod('debit');
          setSourceId(transactionToEdit.account_id || '');
          setIsInstallment(false);
          setInstallments(2);
        }
      } else {
        // Reset defaults
        setDesc('');
        setAmount('');
        setType('expense');
        setCatId('');
        setDate(new Date().toISOString().split('T')[0]);
        setNotes('');
        setPaymentMethod('debit');
        setSourceId('');
        setIsInstallment(false);
        setInstallments(2);
      }
    }
  }, [isOpen, transactionToEdit]);

  // Handle Payment Method Switch (Clear source to avoid invalid states)
  const handleMethodChange = (method: 'debit' | 'credit') => {
    setPaymentMethod(method);
    setSourceId(''); // Force user to re-select valid source
    if (method === 'debit') setIsInstallment(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const isCredit = paymentMethod === 'credit';
    const finalInstallments = (isCredit && isInstallment) ? installments : 1;

    const transactionData: any = {
      description: desc,
      amount: parseFloat(amount),
      transaction_date: date,
      type,
      category_id: catId || null,
      notes: notes,
      recurrence: 'none',
      // Logic: Ensure empty strings are converted to null
      account_id: !isCredit ? (sourceId || null) : null,
      credit_card_id: isCredit ? (sourceId || null) : null,
      installment_count: finalInstallments,
      current_installment: 1,
    };

    onSaveTransaction(transactionData, transactionToEdit?.id);
    onClose();
  };

  if (!isOpen) return null;

  // Helper classes for dynamic colors based on transaction type
  const isExpense = type === 'expense';
  const accentColor = isExpense ? 'red-600' : 'emerald-500';
  const focusRing = isExpense 
    ? 'focus:ring-red-500 focus:border-red-500' 
    : 'focus:ring-emerald-500 focus:border-emerald-500';
  const borderColor = isExpense ? 'border-red-500' : 'border-emerald-500';
  const ringColor = isExpense ? 'ring-red-500' : 'ring-emerald-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-dark-950 w-full max-w-md rounded-2xl border border-gray-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-dark-900">
          <h3 className="text-lg font-bold text-white">Nova Transação</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar space-y-5">
          {/* Type Toggle */}
          <div className="grid grid-cols-2 gap-0 bg-dark-900 rounded-lg p-1 border border-gray-800">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`py-2 rounded-md text-sm font-bold transition-all ${
                type === 'expense' 
                  ? 'bg-red-600 text-white shadow-md shadow-red-900/20' 
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Despesa
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                setPaymentMethod('debit'); // Income usually goes to account
              }}
              className={`py-2 rounded-md text-sm font-bold transition-all ${
                type === 'income' 
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-900/20' 
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Receita
            </button>
          </div>

          <form id="transaction-form" onSubmit={handleSubmit} className="space-y-5">
            
            {/* Description */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-300">Descrição</label>
              <input
                required
                type="text"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Ex: Supermercado, Salário..."
                className={`w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg ${focusRing} block p-2.5 placeholder-gray-500 outline-none transition-all`}
              />
            </div>

            {/* Value */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-300">Valor (R$)</label>
              <input
                required
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className={`w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg ${focusRing} block p-2.5 placeholder-gray-500 outline-none transition-all`}
              />
            </div>

            {/* Date */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-300">Data</label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-500">
                  <CalendarIcon size={16} />
                </div>
                <input
                  required
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg ${focusRing} block p-2.5 placeholder-gray-500 outline-none transition-all appearance-none`}
                />
              </div>
            </div>

            {/* Category */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-300">Categoria</label>
              <select
                required
                value={catId}
                onChange={(e) => setCatId(e.target.value)}
                className={`w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg ${focusRing} block p-2.5 placeholder-gray-500 outline-none transition-all`}
              >
                <option value="">Selecione uma categoria</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Payment Method (Only visible for Expenses) */}
            {type === 'expense' && (
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-gray-300">Forma de Pagamento</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleMethodChange('debit')}
                    className={`flex items-center justify-center space-x-2 py-2.5 rounded-lg border transition-all ${
                      paymentMethod === 'debit'
                        ? `bg-dark-800 ${borderColor} text-white ring-1 ${ringColor}`
                        : 'bg-dark-900 border-gray-800 text-gray-400 hover:border-gray-600'
                    }`}
                  >
                    <Wallet size={16} />
                    <span className="text-sm font-medium">À Vista</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMethodChange('credit')}
                    className={`flex items-center justify-center space-x-2 py-2.5 rounded-lg border transition-all ${
                      paymentMethod === 'credit'
                        ? `bg-${accentColor} border-${accentColor} text-white`
                        : 'bg-dark-900 border-gray-800 text-gray-400 hover:border-gray-600'
                    }`}
                  >
                    <CardIcon size={16} />
                    <span className="text-sm font-medium">Cartão</span>
                  </button>
                </div>
              </div>
            )}

            {/* Source Selection (Dynamic Label) */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-300">
                {paymentMethod === 'credit' && type === 'expense' ? 'Cartão de Crédito' : 'Conta / Carteira'}
              </label>
              <select
                required
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className={`w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg ${focusRing} block p-2.5 placeholder-gray-500 outline-none transition-all ${paymentMethod === 'credit' && type === 'expense' ? 'border-opacity-50' : ''}`}
              >
                <option value="">
                  {paymentMethod === 'credit' && type === 'expense' ? 'Selecione o cartão' : 'Selecione a conta'}
                </option>
                
                {paymentMethod === 'debit' || type === 'income' ? (
                   accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)
                ) : (
                   creditCards.map(c => <option key={c.id} value={c.id}>{c.name}</option>)
                )}
              </select>
            </div>

            {/* Installments Options (Only for Credit Expenses) */}
            {type === 'expense' && paymentMethod === 'credit' && !transactionToEdit && (
              <div className="space-y-4 pt-2">
                 {/* Toggle */}
                 <div className="flex items-center justify-between bg-dark-900 p-3 rounded-lg border border-gray-800">
                    <span className="text-sm font-medium text-gray-300">Parcelar compra</span>
                    <button
                      type="button"
                      onClick={() => setIsInstallment(!isInstallment)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                        isInstallment ? `bg-${accentColor}` : 'bg-gray-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          isInstallment ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                 </div>

                 {/* Installment Count */}
                 {isInstallment && (
                   <div className="space-y-1.5 animate-fadeIn">
                      <label className="text-sm font-semibold text-gray-300">Número de Parcelas</label>
                      <select
                        value={installments}
                        onChange={(e) => setInstallments(parseInt(e.target.value))}
                        className={`w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg ${focusRing} block p-2.5 outline-none`}
                      >
                         {[2,3,4,5,6,7,8,9,10,12,18,24].map(num => (
                           <option key={num} value={num}>
                             {num}x {amount ? `- R$ ${(parseFloat(amount)/num).toFixed(2)}` : ''}
                           </option>
                         ))}
                      </select>
                   </div>
                 )}
              </div>
            )}

            {/* Observations */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-300">Observações (opcional)</label>
              <div className="relative">
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Adicione detalhes..."
                  className={`w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg ${focusRing} block p-2.5 placeholder-gray-500 outline-none transition-all resize-none`}
                />
                <AlignLeft size={14} className="absolute bottom-3 right-3 text-gray-600" />
              </div>
            </div>

          </form>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-800 bg-dark-900 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-transparent border border-gray-700 text-white font-medium rounded-lg hover:bg-gray-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            type="submit"
            className={`flex-1 py-2.5 font-bold rounded-lg shadow-lg transition-all text-white ${
              isExpense 
                ? 'bg-red-600 hover:bg-red-700 shadow-red-500/20' 
                : 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20'
            }`}
          >
            Salvar
          </button>
        </div>

      </div>
    </div>
  );
};

export default TransactionModal;
