
import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import { Account, CreditCard } from '../types';

interface AccountCardModalProps {
  type: 'account' | 'card';
  isOpen: boolean;
  onClose: () => void;
  onSaveAccount: (data: Omit<Account, 'id'>, id?: string) => void;
  onSaveCard: (data: Omit<CreditCard, 'id'>, id?: string) => void;
  initialData?: Partial<Account & CreditCard> | null;
}

const COLORS = [
  '#10b981', // Emerald
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#ef4444', // Red
  '#f59e0b', // Amber
  '#1f2937', // Gray
];

const AccountCardModal: React.FC<AccountCardModalProps> = ({ 
  type, 
  isOpen, 
  onClose, 
  onSaveAccount, 
  onSaveCard,
  initialData 
}) => {
  const [name, setName] = useState('');
  const [balance, setBalance] = useState(''); // Initial balance for account
  const [limit, setLimit] = useState(''); // Limit for card
  const [closingDay, setClosingDay] = useState('1');
  const [dueDay, setDueDay] = useState('10');
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setName(initialData.name || '');
        setBalance(initialData.balance?.toString() || '');
        setLimit(initialData.credit_limit?.toString() || '');
        setClosingDay(initialData.closing_day?.toString() || '1');
        setDueDay(initialData.due_day?.toString() || '10');
        setSelectedColor(initialData.color || COLORS[0]);
      } else {
        // Reset for new entry
        setName('');
        setBalance('');
        setLimit('');
        setClosingDay('1');
        setDueDay('10');
        setSelectedColor(COLORS[0]);
      }
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (type === 'account') {
      onSaveAccount({
        name,
        balance: parseFloat(balance) || 0,
        icon: 'wallet',
        color: selectedColor,
      }, initialData?.id);
    } else {
      onSaveCard({
        name,
        credit_limit: parseFloat(limit) || 0,
        closing_day: parseInt(closingDay),
        due_day: parseInt(dueDay),
        color: selectedColor,
      }, initialData?.id);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-dark-900 w-full max-w-md rounded-2xl p-6 shadow-xl border border-gray-100 dark:border-gray-800">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
            {initialData 
              ? (type === 'account' ? 'Editar Conta' : 'Editar Cartão') 
              : (type === 'account' ? 'Nova Conta' : 'Novo Cartão de Crédito')
            }
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Nome */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nome</label>
            <input 
              required
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={type === 'account' ? "Ex: Nubank, Carteira" : "Ex: Visa Platinum"}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-dark-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>

          {/* Campos específicos de Conta */}
          {type === 'account' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {initialData ? 'Saldo Atual' : 'Saldo Inicial'}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">R$</span>
                <input 
                  required
                  type="number" 
                  step="0.01"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  placeholder="0,00"
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-dark-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                />
              </div>
            </div>
          )}

          {/* Campos específicos de Cartão */}
          {type === 'card' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Limite do Cartão</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">R$</span>
                  <input 
                    required
                    type="number" 
                    step="0.01"
                    value={limit}
                    onChange={(e) => setLimit(e.target.value)}
                    placeholder="0,00"
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-dark-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Dia Fechamento</label>
                  <input 
                    required
                    type="number" 
                    min="1" max="31"
                    value={closingDay}
                    onChange={(e) => setClosingDay(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-dark-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Dia Vencimento</label>
                  <input 
                    required
                    type="number" 
                    min="1" max="31"
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-dark-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {/* Color Picker */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Cor de Identificação</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map(color => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${selectedColor === color ? 'border-gray-900 dark:border-white scale-110' : 'border-transparent hover:scale-105'}`}
                  style={{ backgroundColor: color }}
                >
                  {selectedColor === color && <Check size={14} className="text-white mx-auto" />}
                </button>
              ))}
            </div>
          </div>

          <button 
            type="submit" 
            className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-lg transition-colors shadow-lg shadow-primary-500/30"
          >
            {initialData ? 'Salvar Alterações' : (type === 'account' ? 'Criar Conta' : 'Criar Cartão')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AccountCardModal;
