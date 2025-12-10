
import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import { SavingsGoal } from '../types';

interface SavingsGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<SavingsGoal, 'id'>, id?: string) => void;
  initialData?: SavingsGoal | null;
}

const COLORS = [
  'text-green-500', 
  'text-blue-500', 
  'text-purple-500', 
  'text-orange-500', 
  'text-red-500', 
  'text-pink-500',
  'text-yellow-500',
  'text-cyan-500'
];

const SavingsGoalModal: React.FC<SavingsGoalModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  initialData 
}) => {
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setName(initialData.name || '');
        setTargetAmount(initialData.target_amount.toString());
        setCurrentAmount(initialData.current_amount.toString());
        setTargetDate(initialData.target_date || '');
        setSelectedColor(initialData.color || COLORS[0]);
      } else {
        setName('');
        setTargetAmount('');
        setCurrentAmount('0');
        setTargetDate('');
        setSelectedColor(COLORS[0]);
      }
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name,
      target_amount: parseFloat(targetAmount) || 0,
      current_amount: parseFloat(currentAmount) || 0,
      target_date: targetDate || null,
      icon: 'PiggyBank',
      color: selectedColor
    }, initialData?.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-dark-950 w-full max-w-md rounded-2xl border border-gray-800 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-dark-900">
          <h3 className="text-lg font-bold text-white">
            {initialData ? 'Editar Meta' : 'Nova Meta de Economia'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-gray-300">Nome da Meta</label>
            <input 
              required
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Viagem, Carro Novo..."
              className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-primary-500 block p-2.5 outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-gray-300">Valor Alvo (R$)</label>
            <input 
              required
              type="number" 
              step="0.01"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              placeholder="0,00"
              className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-primary-500 block p-2.5 outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-gray-300">Valor Atual Guardado (R$)</label>
            <input 
              required
              type="number" 
              step="0.01"
              value={currentAmount}
              onChange={(e) => setCurrentAmount(e.target.value)}
              placeholder="0,00"
              className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-primary-500 block p-2.5 outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-gray-300">Data Limite (Opcional)</label>
            <input 
              type="date" 
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full bg-dark-900 border border-gray-800 text-white text-sm rounded-lg focus:ring-2 focus:ring-primary-500 block p-2.5 outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-300">Cor de Destaque</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map(color => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`w-8 h-8 rounded-full border-2 transition-all flex items-center justify-center ${selectedColor === color ? 'border-white scale-110' : 'border-transparent hover:scale-105'}`}
                >
                  <div className={`w-6 h-6 rounded-full ${color.replace('text-', 'bg-')}`}>
                     {selectedColor === color && <Check size={12} className="text-white mx-auto" />}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button 
              type="submit" 
              className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-lg transition-colors shadow-lg shadow-primary-500/30"
            >
              {initialData ? 'Atualizar Meta' : 'Criar Meta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SavingsGoalModal;
