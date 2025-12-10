
import React, { useState, useEffect } from 'react';
import { X, Calendar, DollarSign, Wallet } from 'lucide-react';
import { Account, CreditCard } from '../types';

interface InvoicePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmPayment: (cardId: string, accountId: string, amount: number, date: string) => void;
  card: CreditCard | null;
  accounts: Account[];
}

const InvoicePaymentModal: React.FC<InvoicePaymentModalProps> = ({
  isOpen,
  onClose,
  onConfirmPayment,
  card,
  accounts
}) => {
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [date, setDate] = useState('');

  useEffect(() => {
    if (isOpen && card) {
      setAmount((card.current_invoice_amount || 0).toString());
      setAccountId('');
      setDate(new Date().toISOString().split('T')[0]);
    }
  }, [isOpen, card]);

  if (!isOpen || !card) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !accountId || !date) return;
    onConfirmPayment(card.id, accountId, parseFloat(amount), date);
    onClose();
  };

  const currentInvoice = card.current_invoice_amount || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-dark-950 w-full max-w-md rounded-2xl border border-gray-800 shadow-2xl overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-dark-900">
          <div>
            <h3 className="text-lg font-bold text-white">Pagar Fatura</h3>
            <p className="text-sm text-gray-400">{card.name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          
          <div className="bg-blue-900/20 border border-blue-900/30 p-4 rounded-lg flex justify-between items-center">
             <span className="text-blue-200 text-sm">Fatura Atual</span>
             <span className="text-xl font-bold text-white">R$ {currentInvoice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
          </div>

          {/* Amount */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-gray-300">Valor do Pagamento</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-emerald-500">
                <DollarSign size={16} />
              </div>
              <input
                required
                type="number"
                step="0.01"
                max={currentInvoice + 1000} // Allow slight overpayment adjustment if needed
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block pl-9 p-2.5 placeholder-gray-500 outline-none transition-all"
              />
            </div>
          </div>

          {/* Account Source */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-gray-300">Pagar com</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-500">
                <Wallet size={16} />
              </div>
              <select
                required
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block pl-9 p-2.5 placeholder-gray-500 outline-none transition-all appearance-none"
              >
                <option value="">Selecione a conta de origem</option>
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} (Saldo: R$ {acc.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-gray-300">Data do Pagamento</label>
            <div className="relative">
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-500">
                <Calendar size={16} />
              </div>
              <input
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block p-2.5 placeholder-gray-500 outline-none transition-all appearance-none"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-lg shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
            >
              Confirmar Pagamento
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default InvoicePaymentModal;
