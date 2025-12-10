
import React from 'react';
import { SavingsGoal } from '../types';
import { Plus, Target, Trophy, Rocket, TrendingUp, ShieldCheck, Flag, Pencil, Trash2, ArrowUpRight } from 'lucide-react';

interface Props {
  goals: SavingsGoal[];
  onAddGoal?: () => void;
  onEditGoal?: (goal: SavingsGoal) => void;
  onDeleteGoal?: (id: string) => void;
  onDeposit?: (goal: SavingsGoal) => void;
}

const Savings: React.FC<Props> = ({ goals, onAddGoal, onEditGoal, onDeleteGoal, onDeposit }) => {
  // Helper for gamification levels
  const getLevelInfo = (percent: number) => {
    if (percent >= 100) return { label: 'Conquista Desbloqueada!', icon: Trophy, color: 'text-yellow-500', bg: 'bg-yellow-500/10' };
    if (percent >= 75) return { label: 'Quase Lá!', icon: Flag, color: 'text-emerald-500', bg: 'bg-emerald-500/10' };
    if (percent >= 50) return { label: 'Na Direção Certa', icon: TrendingUp, color: 'text-blue-500', bg: 'bg-blue-500/10' };
    if (percent >= 25) return { label: 'Ganhando Tração', icon: Rocket, color: 'text-purple-500', bg: 'bg-purple-500/10' };
    return { label: 'O Início da Jornada', icon: ShieldCheck, color: 'text-gray-500', bg: 'bg-gray-500/10' };
  };

  const getMotivation = (percent: number, goal: SavingsGoal) => {
      if (percent >= 100) return "Parabéns! Você alcançou seu objetivo!";
      if (percent >= 75) return "Falta pouco! Mantenha o foco total.";
      if (percent >= 50) return "Você já passou da metade!";
      if (percent >= 25) return "Ótimo começo. A consistência é a chave.";
      return "Todo grande sonho começa com o primeiro depósito.";
  };

  const calculateDailyEffort = (goal: SavingsGoal) => {
      if (!goal.target_date) return null;
      const today = new Date();
      const target = new Date(goal.target_date);
      
      if (target <= today) return null; // Already passed

      const diffTime = Math.abs(target.getTime() - today.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
      
      const remaining = goal.target_amount - goal.current_amount;
      if (remaining <= 0) return 0;
      
      // Calculate monthly effort (approx 30 days)
      return remaining / (diffDays / 30); 
  };

  const currency = (val: number) => val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="space-y-8 animate-fadeIn pb-10">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Metas & Sonhos</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Gamificação para acelerar suas conquistas</p>
        </div>
        <button 
          onClick={onAddGoal}
          className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 shadow-lg shadow-primary-500/20 transition-all hover:scale-105"
        >
          <Plus size={20} />
          <span>Nova Meta</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        {goals.map(goal => {
          const percent = Math.min(100, Math.max(0, (goal.current_amount / goal.target_amount) * 100));
          const level = getLevelInfo(percent);
          const LevelIcon = level.icon;
          const monthlyNeeded = calculateDailyEffort(goal);

          // Circular Progress Calculation
          const radius = 36;
          const circumference = 2 * Math.PI * radius;
          const strokeDashoffset = circumference - (percent / 100) * circumference;

          return (
            <div key={goal.id} className="bg-white dark:bg-dark-900 rounded-2xl p-6 lg:p-8 shadow-md border border-gray-100 dark:border-gray-800 relative overflow-hidden group hover:shadow-xl transition-all duration-300">
               {/* Background Pattern */}
               <div className={`absolute top-0 right-0 w-32 h-32 ${level.bg} opacity-20 rounded-bl-full -mr-10 -mt-10 transition-transform group-hover:scale-125 z-0`}></div>
               
               {/* Edit/Delete Actions */}
               <div className="absolute top-4 right-4 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                 <button 
                    onClick={() => onEditGoal && onEditGoal(goal)}
                    className="p-1.5 bg-gray-100 dark:bg-dark-800 text-gray-400 hover:text-primary-500 rounded-lg transition-colors cursor-pointer"
                 >
                    <Pencil size={14} />
                 </button>
                 <button 
                    onClick={() => onDeleteGoal && onDeleteGoal(goal.id)}
                    className="p-1.5 bg-gray-100 dark:bg-dark-800 text-gray-400 hover:text-red-500 rounded-lg transition-colors cursor-pointer"
                 >
                    <Trash2 size={14} />
                 </button>
               </div>

               <div className="flex justify-between items-start mb-6 relative z-10">
                  <div>
                      <div className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold mb-3 ${level.bg} ${level.color}`}>
                          <LevelIcon size={12} />
                          <span>{level.label}</span>
                      </div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white leading-tight">{goal.name}</h3>
                  </div>
                  
                  {/* Circular Progress */}
                  <div className="relative w-20 h-20 flex-shrink-0 ml-4">
                      <svg className="w-full h-full transform -rotate-90">
                          <circle
                              cx="40" cy="40" r={radius}
                              stroke="currentColor" strokeWidth="6" fill="transparent"
                              className="text-gray-100 dark:text-gray-800"
                          />
                          <circle
                              cx="40" cy="40" r={radius}
                              stroke="currentColor" strokeWidth="6" fill="transparent"
                              strokeDasharray={circumference}
                              strokeDashoffset={strokeDashoffset}
                              strokeLinecap="round"
                              className={`${percent === 100 ? 'text-yellow-500' : (goal.color || 'text-primary-500')} transition-all duration-1000 ease-out`}
                          />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center flex-col">
                          <span className={`text-sm font-bold ${percent === 100 ? 'text-yellow-500' : 'text-gray-900 dark:text-white'}`}>
                              {percent.toFixed(0)}%
                          </span>
                      </div>
                  </div>
               </div>

               <div className="relative z-10 space-y-5">
                  <div className="flex justify-between items-end text-sm">
                      <div>
                          <p className="text-gray-500 text-xs uppercase tracking-wider mb-1">Guardado</p>
                          <p className="font-bold text-gray-900 dark:text-white text-xl">R$ {currency(goal.current_amount)}</p>
                      </div>
                      <div className="text-right">
                          <p className="text-gray-500 text-xs uppercase tracking-wider mb-1">Alvo</p>
                          <p className="font-medium text-gray-600 dark:text-gray-300">R$ {currency(goal.target_amount)}</p>
                      </div>
                  </div>

                  {goal.target_date && monthlyNeeded !== null && percent < 100 && (
                      <div className="bg-gray-50 dark:bg-dark-800 p-3 rounded-xl border border-gray-100 dark:border-gray-700/50">
                          <div className="flex items-start gap-2">
                              <Target className="text-primary-500 shrink-0 mt-0.5" size={16} />
                              <div>
                                  <p className="text-xs text-gray-500 mb-0.5">Para atingir em {new Date(goal.target_date).toLocaleDateString('pt-BR')}:</p>
                                  <p className="text-sm font-bold text-gray-900 dark:text-white">
                                      Guardar ~ R$ {currency(monthlyNeeded)} / mês
                                  </p>
                              </div>
                          </div>
                      </div>
                  )}

                  <p className="text-xs text-center text-gray-400 italic min-h-[1.5em]">
                      "{getMotivation(percent, goal)}"
                  </p>
               </div>
               
               <div className="mt-6 pt-5 border-t border-gray-100 dark:border-gray-800 relative z-10">
                   <button 
                      onClick={() => onDeposit && onDeposit(goal)}
                      className="w-full py-3 text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors shadow-lg shadow-primary-500/20 flex items-center justify-center gap-2 cursor-pointer"
                   >
                       <ArrowUpRight size={18} /> Depositar
                   </button>
               </div>
            </div>
          );
        })}
        
        {goals.length === 0 && (
          <div className="col-span-full py-16 text-center text-gray-500">
             <Rocket size={64} className="mx-auto mb-6 opacity-20" />
             <p className="text-lg font-medium">Você ainda não tem metas cadastradas.</p>
             <button onClick={onAddGoal} className="text-primary-500 font-bold mt-2 hover:underline">Criar primeira meta</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Savings;
