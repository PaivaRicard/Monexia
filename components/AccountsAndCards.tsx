
import React, { useState } from 'react';
import { Account, CreditCard, Transaction, Category } from '../types';
import { Plus, CreditCard as CardIcon, Building2, Wallet, Pencil, Trash2, DollarSign, BarChart3, AlertCircle, Calendar } from 'lucide-react';
import AccountCardModal from './AccountCardModal';
import InvoicePaymentModal from './InvoicePaymentModal';
import CardAnalyticsModal from './CardAnalyticsModal';

interface Props {
  accounts: Account[];
  creditCards: CreditCard[];
  transactions?: Transaction[]; // Added for analytics
  categories?: Category[]; // Added for analytics
  onAddAccount: (data: Omit<Account, 'id'>, id?: string) => Promise<void>;
  onAddCreditCard: (data: Omit<CreditCard, 'id'>, id?: string) => Promise<void>;
  onDeleteCreditCard?: (id: string) => Promise<void>;
  onDeleteAccount?: (id: string) => Promise<void>;
  onPayInvoice?: (cardId: string, accountId: string, amount: number, date: string) => Promise<void>;
  viewMode: 'accounts' | 'cards';
}

const AccountsAndCards: React.FC<Props> = ({ 
  accounts, 
  creditCards, 
  transactions = [],
  categories = [],
  onAddAccount, 
  onAddCreditCard, 
  onDeleteCreditCard,
  onDeleteAccount,
  onPayInvoice,
  viewMode 
}) => {
  const [modalType, setModalType] = useState<'account' | 'card' | null>(null);
  const [editingData, setEditingData] = useState<Partial<Account & CreditCard> | null>(null);
  
  // Payment Modal State
  const [payingCard, setPayingCard] = useState<CreditCard | null>(null);

  // Analytics Modal State
  const [analyticsCard, setAnalyticsCard] = useState<CreditCard | null>(null);

  const handleSaveAccount = async (data: Omit<Account, 'id'>, id?: string) => {
    await onAddAccount(data, id);
    setModalType(null);
    setEditingData(null);
  };

  const handleSaveCard = async (data: Omit<CreditCard, 'id'>, id?: string) => {
    await onAddCreditCard(data, id);
    setModalType(null);
    setEditingData(null);
  };

  const openEditCard = (card: CreditCard) => {
    setEditingData(card);
    setModalType('card');
  };

  const openEditAccount = (account: Account) => {
    setEditingData(account);
    setModalType('account');
  };

  const handleDeleteCard = async (id: string) => {
    if (onDeleteCreditCard) {
      await onDeleteCreditCard(id);
    }
  };

  const handleDeleteAccount = async (id: string) => {
    if (onDeleteAccount) {
      await onDeleteAccount(id);
    }
  };
  
  const handlePaymentConfirm = async (cardId: string, accountId: string, amount: number, date: string) => {
     if (onPayInvoice) {
        await onPayInvoice(cardId, accountId, amount, date);
     }
  };

  // Helper para resolver cor (Tailwind class ou Hex)
  const getBgStyle = (color: string | null) => {
    if (!color) return { backgroundColor: '#1f2937' }; // Default
    if (color.startsWith('#')) return { backgroundColor: color };
    return {}; // Let Tailwind handle it via className if it's a class string
  };

  const getBgClass = (color: string | null) => {
    if (color && !color.startsWith('#')) return color; // It's a tailwind class
    return ''; 
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-10">
      {/* Accounts Section */}
      {viewMode === 'accounts' && (
        <section>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Contas e Carteiras</h2>
            <button 
              onClick={() => {
                setEditingData(null);
                setModalType('account');
              }}
              className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center transition-colors px-3 py-2 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/10"
            >
              <Plus size={16} className="mr-1" /> Adicionar Conta
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8">
            {accounts.map(acc => {
              const isHex = acc.color?.startsWith('#');
              const bgColorClass = !isHex ? (acc.color || 'bg-gray-800') : '';
              
              return (
                <div 
                  key={acc.id} 
                  className={`rounded-2xl p-6 lg:p-8 shadow-lg hover:shadow-xl text-white relative min-h-[220px] flex flex-col justify-between transform transition-transform hover:-translate-y-1 group ${bgColorClass}`}
                  style={isHex ? { backgroundColor: acc.color || '#1f2937' } : {}}
                >
                   {/* Background Pattern Effect */}
                   <div className="absolute inset-0 bg-white/5 opacity-50 pointer-events-none" 
                       style={{backgroundImage: 'radial-gradient(circle at 100% 0%, rgba(255,255,255,0.1) 0%, transparent 50%)'}}></div>
                  
                   <div className="flex justify-between items-start relative z-10">
                      <div className="flex items-center gap-4">
                          <div className="p-3 rounded-xl bg-white/20 backdrop-blur-md shadow-sm border border-white/10">
                              {acc.icon === 'wallet' ? <Wallet size={24} className="text-white" /> : <Building2 size={24} className="text-white" />}
                          </div>
                          <div>
                              <p className="text-white/70 text-xs uppercase font-bold tracking-wider mb-0.5">Conta</p>
                              <h3 className="text-xl font-bold leading-tight">{acc.name}</h3>
                          </div>
                      </div>

                      {/* Account Actions */}
                      <div className="flex space-x-1.5 bg-black/20 p-1 rounded-xl backdrop-blur-md border border-white/10">
                         <button 
                           type="button"
                           onClick={(e) => {
                             e.stopPropagation();
                             openEditAccount(acc);
                           }}
                           className="p-1.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                           title="Editar"
                         >
                           <Pencil size={14} />
                         </button>
                         <button 
                           type="button"
                           onClick={(e) => {
                             e.stopPropagation();
                             handleDeleteAccount(acc.id);
                           }}
                           className="p-1.5 text-red-300 hover:text-white hover:bg-red-500/20 rounded-lg transition-colors cursor-pointer"
                           title="Excluir"
                         >
                           <Trash2 size={14} />
                         </button>
                      </div>
                   </div>
                  
                   <div className="relative z-10 mt-6">
                      <p className="text-white/70 text-sm font-medium mb-1">Saldo Atual</p>
                      <h3 className="text-3xl font-bold tracking-tight">R$ {acc.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
                   </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Credit Cards Section */}
      {viewMode === 'cards' && (
        <section>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Cartões de Crédito</h2>
            <button 
              onClick={() => {
                setEditingData(null);
                setModalType('card');
              }}
              className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center transition-colors px-3 py-2 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/10"
            >
              <Plus size={16} className="mr-1" /> Adicionar Cartão
            </button>
          </div>
          {/* Changed lg:grid-cols-3 to xl:grid-cols-3 to support tablets better */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {creditCards.map(card => {
              const usagePercent = ((card.current_invoice_amount || 0) / card.credit_limit) * 100;
              const isHex = card.color?.startsWith('#');
              const available = card.available_limit ?? card.credit_limit;
              
              // Progress Bar Color Logic
              let progressColor = 'bg-white/90';
              if (usagePercent > 80) progressColor = 'bg-red-400';
              else if (usagePercent > 50) progressColor = 'bg-yellow-400';
              else progressColor = 'bg-emerald-400';

              return (
                <div 
                  key={card.id} 
                  className={`rounded-2xl p-6 lg:p-8 shadow-lg hover:shadow-xl text-white relative min-h-[260px] flex flex-col justify-between transform transition-transform hover:-translate-y-1 group ${!isHex ? (card.color || 'bg-gray-800') : ''}`}
                  style={isHex ? { backgroundColor: card.color || '#1f2937' } : {}}
                >
                  {/* Background Pattern Effect */}
                  <div className="absolute inset-0 bg-white/5 opacity-50 pointer-events-none" 
                       style={{backgroundImage: 'radial-gradient(circle at 100% 0%, rgba(255,255,255,0.1) 0%, transparent 50%)'}}></div>

                  <div className="flex justify-between items-start relative z-10 gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-white/80 text-xs uppercase font-bold tracking-wider mb-1">Cartão</p>
                      <p className="font-bold text-xl tracking-wide truncate" title={card.name}>{card.name}</p>
                    </div>
                    
                    {/* Actions and Icon Column */}
                    <div className="flex flex-col items-end space-y-3 z-20 shrink-0">
                      <div className="flex space-x-1.5 bg-black/20 p-1 rounded-xl backdrop-blur-md border border-white/10">
                        {onPayInvoice && (
                          <button 
                            type="button"
                            onClick={(e) => { 
                              e.preventDefault();
                              e.stopPropagation(); 
                              setPayingCard(card);
                            }}
                            className="p-1.5 text-emerald-300 hover:text-white hover:bg-emerald-500/20 rounded-lg transition-colors cursor-pointer"
                            title="Pagar Fatura"
                          >
                            <DollarSign size={16} />
                          </button>
                        )}
                         <button 
                            type="button"
                            onClick={(e) => { 
                              e.preventDefault();
                              e.stopPropagation(); 
                              setAnalyticsCard(card);
                            }}
                            className="p-1.5 text-blue-300 hover:text-white hover:bg-blue-500/20 rounded-lg transition-colors cursor-pointer"
                            title="Análise Detalhada"
                          >
                            <BarChart3 size={16} />
                          </button>
                        <button 
                          type="button"
                          onClick={(e) => { 
                            e.preventDefault();
                            e.stopPropagation(); 
                            openEditCard(card); 
                          }}
                          className="p-1.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                          title="Editar"
                        >
                          <Pencil size={16} />
                        </button>
                        <button 
                          type="button"
                          onClick={(e) => { 
                            e.preventDefault();
                            e.stopPropagation(); 
                            handleDeleteCard(card.id); 
                          }}
                          className="p-1.5 text-red-300 hover:text-white hover:bg-red-500/20 rounded-lg transition-colors cursor-pointer"
                          title="Excluir"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <CardIcon size={28} className="text-white/60 mr-1" />
                    </div>
                  </div>

                  <div className="space-y-5 relative z-10">
                    {/* Dates Info - Flex Wrap to prevent breaking on tablets */}
                    <div className="flex flex-wrap justify-between items-center text-xs text-white/70 bg-black/10 p-2 rounded-lg backdrop-blur-sm gap-2">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <Calendar size={12} />
                            <span>Fecha dia {card.closing_day}</span>
                        </div>
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <AlertCircle size={12} />
                            <span>Vence dia {card.due_day}</span>
                        </div>
                    </div>

                    <div className="flex flex-wrap justify-between items-end gap-2">
                        <div className="min-w-[45%]">
                          <p className="text-[10px] text-white/70 uppercase font-semibold mb-0.5">Fatura Atual</p>
                          <p className="text-2xl font-bold whitespace-nowrap">R$ {(card.current_invoice_amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                        </div>
                        <div className="text-right min-w-[40%]">
                          <p className="text-[10px] text-white/70 uppercase font-semibold mb-0.5">Disponível</p>
                          <p className="text-sm font-medium opacity-90 whitespace-nowrap">R$ {available.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                        </div>
                    </div>
                    
                    {/* Progress Bar inside card */}
                    <div className="w-full bg-black/30 h-2 rounded-full overflow-hidden backdrop-blur-sm border border-white/5">
                      <div 
                          className={`h-full ${progressColor} transition-all duration-500`} 
                          style={{ width: `${Math.min(100, usagePercent)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <AccountCardModal 
        type={modalType === 'card' ? 'card' : 'account'} 
        isOpen={!!modalType} 
        onClose={() => {
          setModalType(null);
          setEditingData(null);
        }}
        onSaveAccount={handleSaveAccount}
        onSaveCard={handleSaveCard}
        initialData={editingData}
      />
      
      <InvoicePaymentModal 
         isOpen={!!payingCard}
         onClose={() => setPayingCard(null)}
         card={payingCard}
         accounts={accounts}
         onConfirmPayment={handlePaymentConfirm}
      />

      <CardAnalyticsModal 
        isOpen={!!analyticsCard}
        onClose={() => setAnalyticsCard(null)}
        card={analyticsCard}
        transactions={transactions}
        categories={categories}
      />
    </div>
  );
};

export default AccountsAndCards;
