import React, { useState, useEffect, useMemo } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Transactions from './components/Transactions';
import AccountsAndCards from './components/AccountsAndCards';
import Savings from './components/Savings';
import RecurringBills from './components/RecurringBills';
import RecurringIncomes from './components/RecurringIncomes'; // Imported
import Budgets from './components/Budgets';
import AIAgent from './components/AIAgent';
import Auth from './components/Auth';
import TransactionModal from './components/TransactionModal';
import ConfirmModal from './components/ConfirmModal';
import Settings from './components/Settings'; 
import SavingsGoalModal from './components/SavingsGoalModal'; 
import SavingsDepositModal from './components/SavingsDepositModal'; 
import { 
  mockAccounts, 
  mockCreditCards, 
  mockTransactions, 
  mockMonthlySummary, 
  mockCategories, 
  mockSavings,
  mockRecurringBills,
  mockRecurringIncomes // Imported
} from './services/mockData';
import { Transaction, Account, CreditCard, Category, SavingsGoal, MonthlySummary, RecurringBill, RecurringIncome, BillPayment, AppNotification, Profile } from './types';
import { supabaseService, isSupabaseConfigured, supabase } from './services/supabase';
import { Loader2 } from 'lucide-react';
import { Session } from '@supabase/supabase-js';

// Define the Admin Webhook URL constant (hidden from UI)
// Deixe vazio ("") para evitar erros de "Failed to fetch" se não estiver usando.
const ADMIN_WEBHOOK_URL = ""; 

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isDark, setIsDark] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  
  // State for Editing
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  // Savings Goal Modal State
  const [isSavingsModalOpen, setIsSavingsModalOpen] = useState(false);
  const [editingSavingsGoal, setEditingSavingsGoal] = useState<SavingsGoal | null>(null);

  // Savings Deposit Modal State
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [selectedGoalForDeposit, setSelectedGoalForDeposit] = useState<SavingsGoal | null>(null);

  // State for Confirmation Modal
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    type: 'transaction' | 'account' | 'card' | 'bill' | 'savings' | 'income';
    id: string;
    title: string;
    message: string;
  } | null>(null);
  
  // Application Data State
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [recurringBills, setRecurringBills] = useState<RecurringBill[]>([]);
  const [recurringIncomes, setRecurringIncomes] = useState<RecurringIncome[]>([]); // Added state
  const [billPayments, setBillPayments] = useState<BillPayment[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);

  // Initialize Theme
  useEffect(() => {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  // Handle Authentication Session
  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
        setAuthLoading(false);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
        setAuthLoading(false);
      });

      return () => subscription.unsubscribe();
    } else {
      // Demo mode if no supabase config
      setAuthLoading(false);
    }
  }, []);

  // Load Data when session changes
  useEffect(() => {
    if (!isSupabaseConfigured || (isSupabaseConfigured && session)) {
      loadData();
    }
  }, [session]);

  // Check for notifications after loading data
  useEffect(() => {
    if (!loading && session) {
      checkNotifications();
    }
  }, [loading, recurringBills, creditCards, session]);

  const triggerWebhook = async (url: string, payload: any) => {
    // 1. Validation: Ignore if URL is empty, placeholder or invalid
    if (!url || url.trim() === '' || url.includes('n8n.webhook.url') || url.includes('...') || !url.startsWith('http')) {
      // Silently return to avoid "Failed to fetch" errors in console
      return;
    }

    try {
      // Simple debounce using localStorage to avoid spamming the webhook on every reload
      const uniqueKey = `webhook_sent_${payload.id}`;
      const lastSent = localStorage.getItem(uniqueKey);
      
      // If sent in the last 24 hours, skip
      if (lastSent && (Date.now() - parseInt(lastSent)) < 24 * 60 * 60 * 1000) {
         return;
      }

      // Inject User Context into Payload
      const enrichedPayload = {
         ...payload,
         user_name: userProfile?.full_name || 'Usuário',
         user_phone: userProfile?.phone || '',
         user_email: session?.user?.email || '',
         timestamp: new Date().toISOString(),
         source: 'monexia_app'
      };

      console.log('Disparando Webhook:', enrichedPayload.title);
      await fetch(url, {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify(enrichedPayload)
      });

      localStorage.setItem(uniqueKey, Date.now().toString());
    } catch (e) {
      // Only log legitimate errors (not fetch failures due to bad URLs which should be caught above)
      console.warn('Webhook não enviado (possível erro de rede ou CORS).');
    }
  };

  const checkNotifications = async () => {
    let profile = userProfile;

    // 1. Check user preference
    if (isSupabaseConfigured && !profile) {
      // We use the profile fetched in loadData if available, or fetch strictly for check
      profile = await supabaseService.getUserProfile();
      if (profile) setUserProfile(profile);
    }

    if (profile && profile.notifications_enabled === false) {
      setNotifications([]);
      return;
    }

    const today = new Date();
    const newNotifications: AppNotification[] = [];

    // 2. Check Recurring Bills (Due in next 5 days)
    recurringBills.forEach(bill => {
      if (!bill.is_active) return;
      
      const currentMonth = today.getMonth();
      const currentYear = today.getFullYear();
      let due = new Date(currentYear, currentMonth, bill.due_day);
      
      // If due date passed, look at next month
      if (due < today) {
         due = new Date(currentYear, currentMonth + 1, bill.due_day);
      }

      const diffTime = Math.abs(due.getTime() - today.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 

      if (diffDays <= 5) {
         // Check if paid this month
         const monthKey = due.toISOString().slice(0, 7);
         const isPaid = billPayments.some(p => p.recurring_bill_id === bill.id && p.paid_at.startsWith(monthKey));
         
         if (!isPaid) {
            const notifId = `bill-${bill.id}-${monthKey}`;
            const notification = {
               id: notifId,
               type: 'bill' as const,
               title: 'Conta Fixa Próxima',
               message: `${bill.name} vence dia ${bill.due_day}. Valor: R$ ${bill.amount.toFixed(2)}`,
               date: today.toISOString(),
               read: false,
               priority: diffDays <= 2 ? 'high' as const : 'normal' as const,
               amount: bill.amount,
               dueDate: due.toISOString().split('T')[0]
            };
            newNotifications.push(notification);

            // Trigger Webhook using hardcoded ADMIN URL
            triggerWebhook(ADMIN_WEBHOOK_URL, notification);
         }
      }
    });

    // 3. Check Credit Card Invoices (Due in next 5 days)
    creditCards.forEach(card => {
       const currentMonth = today.getMonth();
       const currentYear = today.getFullYear();
       let due = new Date(currentYear, currentMonth, card.due_day);
       
       if (due < today) {
         due = new Date(currentYear, currentMonth + 1, card.due_day);
       }

       const diffTime = Math.abs(due.getTime() - today.getTime());
       const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

       if (diffDays <= 5 && (card.current_invoice_amount || 0) > 0) {
          const notifId = `card-${card.id}-${due.toISOString().slice(0,10)}`;
          const notification = {
             id: notifId,
             type: 'card' as const,
             title: 'Fatura do Cartão',
             message: `Fatura do ${card.name} vence dia ${card.due_day}. Valor atual: R$ ${card.current_invoice_amount?.toFixed(2)}`,
             date: today.toISOString(),
             read: false,
             priority: 'high' as const,
             amount: card.current_invoice_amount || 0,
             dueDate: due.toISOString().split('T')[0]
          };
          newNotifications.push(notification);

          // Trigger Webhook using hardcoded ADMIN URL
          triggerWebhook(ADMIN_WEBHOOK_URL, notification);
       }
    });

    setNotifications(newNotifications);
  };

  const handleClearNotifications = () => {
    setNotifications([]);
  };

  // Helper to calculate card limits based on transactions
  const calculateCardLimits = (cards: CreditCard[], txs: Transaction[]): CreditCard[] => {
    const today = new Date();
    const currentDay = today.getDate();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    return cards.map(card => {
      // 1. Calculate GLOBAL DEBT (Affects Available Limit)
      const allExpenses = txs
        .filter(t => t.credit_card_id === card.id && t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount), 0);
      
      const allPayments = txs
        .filter(t => t.credit_card_id === card.id && t.type === 'income')
        .reduce((sum, t) => sum + Number(t.amount), 0);
      
      const totalDebt = Math.max(0, allExpenses - allPayments);
      const availableLimit = Math.max(0, Number(card.credit_limit) - totalDebt);

      // 2. Calculate CURRENT INVOICE
      let targetMonth = currentMonth;
      let targetYear = currentYear;

      if (currentDay > card.closing_day) {
         targetMonth++;
         if (targetMonth > 11) {
           targetMonth = 0;
           targetYear++;
         }
      }

      const nextClosingDate = new Date(targetYear, targetMonth, card.closing_day, 23, 59, 59);

      const futureExpenses = txs
        .filter(t => 
          t.credit_card_id === card.id && 
          t.type === 'expense' && 
          new Date(t.transaction_date) > nextClosingDate
        )
        .reduce((sum, t) => sum + Number(t.amount), 0);

      const currentInvoiceAmount = Math.max(0, totalDebt - futureExpenses);

      return {
        ...card,
        current_invoice_amount: currentInvoiceAmount,
        available_limit: availableLimit
      };
    });
  };

  async function loadData() {
    setLoading(true);
    
    if (isSupabaseConfigured && session) {
      console.log("Conectando ao Supabase para usuário:", session.user.email);
      try {
        const [dbAccounts, dbCards, dbTransactions, dbCategories, dbSavings, dbRecurring, dbRecurringInc, dbBillPayments, dbProfile] = await Promise.all([
          supabaseService.getAccounts(),
          supabaseService.getCreditCards(),
          supabaseService.getTransactions(),
          supabaseService.getCategories(),
          supabaseService.getSavingsGoals(),
          supabaseService.getRecurringBills(),
          supabaseService.getRecurringIncomes(), // Added
          supabaseService.getBillPayments(),
          supabaseService.getUserProfile()
        ]);

        if (dbAccounts !== null) setAccounts(dbAccounts);
        else setAccounts(mockAccounts);

        const loadedTransactions = dbTransactions !== null ? dbTransactions : mockTransactions;
        setTransactions(loadedTransactions);

        if (dbCards !== null) {
          const cardsWithUsage = calculateCardLimits(dbCards, loadedTransactions);
          setCreditCards(cardsWithUsage);
        } else {
          setCreditCards(mockCreditCards);
        }

        if (dbCategories !== null) setCategories(dbCategories);
        else setCategories(mockCategories);

        if (dbSavings !== null) setSavingsGoals(dbSavings);
        else setSavingsGoals(mockSavings);

        if (dbRecurring !== null) setRecurringBills(dbRecurring);
        else setRecurringBills(mockRecurringBills);

        if (dbRecurringInc !== null) setRecurringIncomes(dbRecurringInc); // Set Incomes
        else setRecurringIncomes(mockRecurringIncomes);

        if (dbBillPayments !== null) setBillPayments(dbBillPayments);

        if (dbProfile) setUserProfile(dbProfile);

      } catch (error) {
        console.error("Falha ao carregar dados do Supabase, usando mocks:", error);
        loadMockData();
      }
    } else {
      console.log("Modo Demo ou Supabase não configurado.");
      loadMockData();
    }
    
    setLoading(false);
  }

  const loadMockData = () => {
    setAccounts(mockAccounts);
    setCreditCards(mockCreditCards);
    setTransactions(mockTransactions);
    setCategories(mockCategories);
    setSavingsGoals(mockSavings);
    setRecurringBills(mockRecurringBills);
    setRecurringIncomes(mockRecurringIncomes);
  };

  const toggleTheme = () => {
    setIsDark(!isDark);
    if (!isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // ... (Transaction Handlers - handleSaveTransaction, handleEditTransaction, handleDeleteTransaction)
  const handleSaveTransaction = async (data: Omit<Transaction, 'id'>, id?: string) => {
    if (id) {
       setTransactions(prev => {
         const updatedTxs = prev.map(t => t.id === id ? { ...t, ...data } : t);
         setCreditCards(prevCards => calculateCardLimits(prevCards, updatedTxs));
         return updatedTxs;
       });

       if (isSupabaseConfigured && session) {
         const updatedTx = await supabaseService.updateTransaction(id, data);
         if (updatedTx) {
            const [updatedAccounts, updatedCards, updatedTxs] = await Promise.all([
               supabaseService.getAccounts(),
               supabaseService.getCreditCards(),
               supabaseService.getTransactions()
            ]);
            
            if (updatedAccounts) setAccounts(updatedAccounts);
            if (updatedTxs) setTransactions(updatedTxs);
            if (updatedCards && updatedTxs) {
               setCreditCards(calculateCardLimits(updatedCards, updatedTxs));
            }
         }
       }
    } else {
       const tempId = Math.random().toString(36).substr(2, 9);
       const tx: Transaction = { ...data, id: tempId };
       
       setTransactions(prev => {
         const newTxs = [tx, ...prev];
         setCreditCards(prevCards => calculateCardLimits(prevCards, newTxs));
         return newTxs;
       });
       
       if (!isSupabaseConfigured) {
         updateLocalMockBalance(tx);
       } else if (session) {
         const savedTx = await supabaseService.createTransaction(data);
         if (savedTx) {
           const [updatedAccounts, updatedCards, updatedTxs] = await Promise.all([
              supabaseService.getAccounts(),
              supabaseService.getCreditCards(),
              supabaseService.getTransactions()
           ]);
           
           if (updatedAccounts) setAccounts(updatedAccounts);
           if (updatedTxs) setTransactions(updatedTxs);
           if (updatedCards && updatedTxs) {
              setCreditCards(calculateCardLimits(updatedCards, updatedTxs));
           }
         }
       }
    }
    setEditingTransaction(null);
  };

  const handleEditTransaction = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setIsTransactionModalOpen(true);
  };

  const handleDeleteTransaction = (id: string) => {
    setDeleteConfirmation({
      isOpen: true,
      type: 'transaction',
      id,
      title: 'Excluir Transação',
      message: 'Tem certeza que deseja excluir esta transação?'
    });
  };

  // ... (Account Handlers)
  const handleAddAccount = async (newAccount: Omit<Account, 'id'>, id?: string) => {
    if (id) {
       setAccounts(prev => prev.map(a => a.id === id ? { ...a, ...newAccount } : a));
       if (isSupabaseConfigured && session) {
         const updatedAcc = await supabaseService.updateAccount(id, newAccount);
         if (updatedAcc) loadData();
       }
    } else {
      const tempId = Math.random().toString(36).substr(2, 9);
      const acc: Account = { ...newAccount, id: tempId };
      setAccounts(prev => [...prev, acc]);
      if (isSupabaseConfigured && session) {
        const savedAcc = await supabaseService.createAccount(newAccount);
        if (savedAcc) setAccounts(prev => prev.map(a => a.id === tempId ? savedAcc : a));
      }
    }
  };
  
  const handleDeleteAccount = (id: string) => {
    setDeleteConfirmation({
      isOpen: true,
      type: 'account',
      id,
      title: 'Excluir Conta',
      message: 'Tem certeza que deseja excluir esta conta? Todas as transações vinculadas poderão ser afetadas.'
    });
  };

  // ... (Card Handlers)
  const handleAddCreditCard = async (newCard: Omit<CreditCard, 'id'>, id?: string) => {
    if (id) {
       const updatedCard: CreditCard = { ...creditCards.find(c => c.id === id)!, ...newCard };
       setCreditCards(prev => prev.map(c => c.id === id ? updatedCard : c));
       if (isSupabaseConfigured && session) {
          await supabaseService.updateCreditCard(id, newCard);
          const updatedCards = await supabaseService.getCreditCards();
          if (updatedCards) setCreditCards(calculateCardLimits(updatedCards, transactions));
       }
    } else {
       const tempId = Math.random().toString(36).substr(2, 9);
       const card: CreditCard = { ...newCard, id: tempId, available_limit: newCard.credit_limit, current_invoice_amount: 0 };
       setCreditCards(prev => [...prev, card]);
       if (isSupabaseConfigured && session) {
         const savedCard = await supabaseService.createCreditCard(newCard);
         if (savedCard) {
           const cardWithLimits = { 
              ...savedCard, 
              available_limit: savedCard.credit_limit, 
              current_invoice_amount: 0 
           };
           setCreditCards(prev => prev.map(c => c.id === tempId ? cardWithLimits : c));
         }
       }
    }
  };

  const handleDeleteCreditCard = (id: string) => {
    setDeleteConfirmation({
      isOpen: true,
      type: 'card',
      id,
      title: 'Excluir Cartão',
      message: 'Tem certeza que deseja excluir este cartão? O histórico de faturas poderá ser perdido.'
    });
  };
  
  const handleDeleteRecurringBill = (id: string) => {
    setDeleteConfirmation({
      isOpen: true,
      type: 'bill',
      id,
      title: 'Excluir Conta Fixa',
      message: 'Deseja excluir esta conta fixa? Ela não será mais exibida na lista.'
    });
  };

  // --- Savings Goal Handlers ---

  const handleAddSavingsGoal = async (newGoal: Omit<SavingsGoal, 'id'>, id?: string) => {
    if (id) {
      setSavingsGoals(prev => prev.map(g => g.id === id ? { ...g, ...newGoal } : g));
      if (isSupabaseConfigured && session) {
        await supabaseService.updateSavingsGoal(id, newGoal);
        const updatedGoals = await supabaseService.getSavingsGoals();
        if (updatedGoals) setSavingsGoals(updatedGoals);
      }
    } else {
      const tempId = Math.random().toString(36).substr(2, 9);
      const goal: SavingsGoal = { ...newGoal, id: tempId };
      setSavingsGoals(prev => [...prev, goal]);
      if (isSupabaseConfigured && session) {
        const savedGoal = await supabaseService.createSavingsGoal(newGoal);
        if (savedGoal) {
           setSavingsGoals(prev => prev.map(g => g.id === tempId ? savedGoal : g));
        }
      }
    }
  };

  const handleDeleteSavingsGoal = (id: string) => {
    setDeleteConfirmation({
      isOpen: true,
      type: 'savings',
      id,
      title: 'Excluir Meta',
      message: 'Tem certeza que deseja excluir esta meta de economia?'
    });
  };

  // --- Recurring Income Handlers (NEW) ---

  const handleRecurringIncomesChange = async () => {
    if (isSupabaseConfigured && session) {
       const dbIncomes = await supabaseService.getRecurringIncomes();
       if (dbIncomes) setRecurringIncomes(dbIncomes);
    }
  };

  const handleDeleteRecurringIncome = (id: string) => {
    setDeleteConfirmation({
      isOpen: true,
      type: 'income',
      id,
      title: 'Excluir Renda Fixa',
      message: 'Deseja excluir esta renda fixa? Ela não será mais exibida na previsão.'
    });
  };

  const handleReceiveIncome = async (income: RecurringIncome, amount: number, date: string, accountId: string) => {
    const incomeTx: Omit<Transaction, 'id'> = {
      description: `Recebimento: ${income.name}`,
      amount: amount,
      type: 'income',
      account_id: accountId,
      category_id: income.category_id,
      credit_card_id: null,
      invoice_id: null,
      transaction_date: date,
      recurrence: 'none',
      notes: income.notes || 'Recebimento de renda fixa'
    };

    // Optimistic Account Balance Update
    setAccounts(prev => prev.map(a => a.id === accountId ? { ...a, balance: Number(a.balance) + amount } : a));
    
    // Optimistic Transaction List Update
    const tempTx = { ...incomeTx, id: 'temp_inc_' + Date.now() };
    setTransactions(prev => [tempTx, ...prev]);

    if (isSupabaseConfigured && session) {
      // Save Transaction
      await supabaseService.createTransaction(incomeTx);
      // Reload Data to ensure consistency
      loadData();
    }
  };

  // --- Deposit Handler ---

  const handleDepositSavings = async (amount: number, accountId: string, date: string) => {
    if (!selectedGoalForDeposit) return;
    
    // 1. Create Expense Transaction (Transfer)
    // Find or default to 'Investments' category
    const investCat = categories.find(c => c.name.toLowerCase().includes('invest')) || categories[0];
    
    const transferTx: Omit<Transaction, 'id'> = {
       description: `Depósito em Meta: ${selectedGoalForDeposit.name}`,
       amount: amount,
       type: 'expense',
       account_id: accountId,
       category_id: investCat.id,
       credit_card_id: null,
       invoice_id: null,
       transaction_date: date,
       recurrence: 'none',
       notes: 'Transferência para meta de economia'
    };

    // Optimistic Update: Account Balance
    setAccounts(prev => prev.map(a => a.id === accountId ? { ...a, balance: Number(a.balance) - amount } : a));
    
    // Optimistic Update: Transaction List
    const tempTx = { ...transferTx, id: 'temp_dep_' + Date.now() };
    setTransactions(prev => [tempTx, ...prev]);

    // Optimistic Update: Savings Goal Amount
    const updatedGoal = { 
       ...selectedGoalForDeposit, 
       current_amount: selectedGoalForDeposit.current_amount + amount 
    };
    setSavingsGoals(prev => prev.map(g => g.id === updatedGoal.id ? updatedGoal : g));

    // Database Sync
    if (isSupabaseConfigured && session) {
       // Save Transaction
       await supabaseService.createTransaction(transferTx);
       // Update Goal
       await supabaseService.updateSavingsGoal(updatedGoal.id, { current_amount: updatedGoal.current_amount });
       // Reload to ensure consistency
       loadData();
    }
    
    setIsDepositModalOpen(false);
    setSelectedGoalForDeposit(null);
  };

  const executeDelete = async () => {
    if (!deleteConfirmation) return;
    const { type, id } = deleteConfirmation;
    setDeleteConfirmation(null);

    if (type === 'transaction') {
      const prevTransactions = [...transactions]; 
      const prevCreditCards = [...creditCards]; 
      
      const newTransactions = transactions.filter(t => t.id !== id);
      setTransactions(newTransactions);
      setCreditCards(calculateCardLimits(creditCards, newTransactions));

      if (isSupabaseConfigured && session) {
        const success = await supabaseService.deleteTransaction(id);
        if (success) {
           loadData();
        } else {
          setTransactions(prevTransactions);
          setCreditCards(prevCreditCards);
          alert("Erro ao excluir transação no servidor.");
        }
      }
    } else if (type === 'account') {
      const prevAccounts = [...accounts];
      setAccounts(prev => prev.filter(a => a.id !== id));
      if (isSupabaseConfigured && session) {
        const success = await supabaseService.deleteAccount(id);
        if (!success) {
           setAccounts(prevAccounts);
           alert('Erro ao excluir conta no servidor.');
        }
      }
    } else if (type === 'card') {
      const prevCards = [...creditCards];
      setCreditCards(prev => prev.filter(c => c.id !== id));
      if (isSupabaseConfigured && session) {
         const success = await supabaseService.deleteCreditCard(id);
         if (!success) {
            setCreditCards(prevCards);
            alert('Erro ao excluir cartão no servidor.');
         }
      }
    } else if (type === 'bill') {
      const prevBills = [...recurringBills];
      setRecurringBills(prev => prev.filter(b => b.id !== id));
      if (isSupabaseConfigured && session) {
        const success = await supabaseService.deleteRecurringBill(id);
        if (!success) {
           setRecurringBills(prevBills);
           alert('Erro ao excluir conta fixa no servidor.');
        }
      }
    } else if (type === 'income') { // Added
      const prevIncomes = [...recurringIncomes];
      setRecurringIncomes(prev => prev.filter(i => i.id !== id));
      if (isSupabaseConfigured && session) {
        const success = await supabaseService.deleteRecurringIncome(id);
        if (!success) {
           setRecurringIncomes(prevIncomes);
           alert('Erro ao excluir renda fixa no servidor.');
        }
      }
    } else if (type === 'savings') {
       const prevGoals = [...savingsGoals];
       setSavingsGoals(prev => prev.filter(g => g.id !== id));
       if (isSupabaseConfigured && session) {
         const success = await supabaseService.deleteSavingsGoal(id);
         if (!success) {
            setSavingsGoals(prevGoals);
            alert('Erro ao excluir meta no servidor.');
         }
       }
    }
  };
  
  const handlePayInvoice = async (cardId: string, accountId: string, amount: number, date: string) => {
     const card = creditCards.find(c => c.id === cardId);
     const account = accounts.find(a => a.id === accountId);
     if (!card || !account) return;

     const debitTx: Omit<Transaction, 'id'> = {
        description: `Pagamento de Fatura - ${card.name}`,
        amount: amount,
        type: 'expense',
        account_id: accountId,
        category_id: null,
        credit_card_id: null,
        invoice_id: null,
        transaction_date: date,
        recurrence: 'none',
        notes: 'Pagamento de fatura'
     };

     const creditTx: Omit<Transaction, 'id'> = {
        description: `Pagamento Recebido`,
        amount: amount,
        type: 'income',
        account_id: null,
        category_id: null,
        credit_card_id: cardId,
        invoice_id: null,
        transaction_date: date,
        recurrence: 'none',
        notes: 'Abatimento de fatura'
     };

     setAccounts(prev => prev.map(a => a.id === accountId ? { ...a, balance: Number(a.balance) - amount } : a));
     
     const tempTxs: Transaction[] = [
        { ...debitTx, id: 'temp_deb_' + Date.now() },
        { ...creditTx, id: 'temp_cred_' + Date.now() }
     ];
     
     const newTransactions = [...tempTxs, ...transactions];
     setTransactions(newTransactions);
     setCreditCards(calculateCardLimits(creditCards, newTransactions));

     if (isSupabaseConfigured && session) {
        await supabaseService.createTransaction(debitTx);
        await supabaseService.createTransaction(creditTx);
        loadData(); 
     }
  };

  const handlePayRecurringBill = async (bill: RecurringBill, amount: number, date: string, accountId: string) => {
    const expenseTx: Omit<Transaction, 'id'> = {
      description: `Pagamento de Conta: ${bill.name}`,
      amount: amount,
      type: 'expense',
      account_id: accountId,
      category_id: bill.category_id,
      credit_card_id: null,
      invoice_id: null,
      transaction_date: date,
      recurrence: 'none',
      notes: 'Pagamento de conta fixa'
    };

    setAccounts(prev => prev.map(a => a.id === accountId ? { ...a, balance: Number(a.balance) - amount } : a));
    
    const tempTx = { ...expenseTx, id: 'temp_bill_' + Date.now() };
    setTransactions(prev => [tempTx, ...prev]);

    if (isSupabaseConfigured && session) {
      const savedTx = await supabaseService.createTransaction(expenseTx);
      if (savedTx) {
         const payment: Omit<BillPayment, 'id'> = {
            recurring_bill_id: bill.id,
            reference_month: date.substring(0, 7) + '-01',
            amount_paid: amount,
            paid_at: new Date().toISOString(),
            transaction_id: savedTx.id
         };
         await supabaseService.createBillPayment(payment);
         loadData();
      }
    }
  };

  const updateLocalMockBalance = (tx: Transaction) => {
    if (tx.account_id) {
       const amount = Number(tx.amount);
       setAccounts(prev => prev.map(a => 
          a.id === tx.account_id 
             ? { ...a, balance: tx.type === 'income' ? a.balance + amount : a.balance - amount } 
             : a
       ));
    }
  };
  
  const handleBillsChange = async () => {
    if (isSupabaseConfigured && session) {
       const dbRecurring = await supabaseService.getRecurringBills();
       if (dbRecurring) setRecurringBills(dbRecurring);
    }
  };

  // Handler for settings updates
  const handleUpdateCategories = async () => {
    if (isSupabaseConfigured && session) {
      const dbCategories = await supabaseService.getCategories();
      if (dbCategories) setCategories(dbCategories);
    }
  };

  const handleUpdateProfile = async () => {
     if (isSupabaseConfigured && session) {
        const profile = await supabaseService.getUserProfile();
        if (profile) setUserProfile(profile);
     }
  };

  const monthlySummary = useMemo(() => {
    if (transactions.length === 0 && !isSupabaseConfigured) return mockMonthlySummary;
    if (transactions.length === 0 && isSupabaseConfigured) {
      const emptyMonths = [];
      const today = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const monthName = d.toLocaleString('pt-BR', { month: 'short' });
        emptyMonths.push({
          month: monthName.charAt(0).toUpperCase() + monthName.slice(1),
          income: 0,
          expense: 0,
          savings: 0
        });
      }
      return emptyMonths;
    }

    const last6Months: MonthlySummary[] = [];
    const today = new Date();
    
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthName = d.toLocaleString('pt-BR', { month: 'short' });
      const monthKey = d.toISOString().slice(0, 7); 
      
      const monthlyTx = transactions.filter(t => t.transaction_date && t.transaction_date.startsWith(monthKey));
      
      const income = monthlyTx
        .filter(t => t.type === 'income' && !t.credit_card_id)
        .reduce((sum, t) => sum + Number(t.amount), 0);
        
      const expense = monthlyTx
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount), 0);
      
      const savings = Math.max(0, income - expense);

      last6Months.push({
        month: monthName.charAt(0).toUpperCase() + monthName.slice(1),
        income,
        expense,
        savings
      });
    }
    return last6Months;
  }, [transactions, isSupabaseConfigured]);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard 
            accounts={accounts}
            creditCards={creditCards}
            transactions={transactions}
            monthlyData={monthlySummary}
            categories={categories}
            savingsGoals={savingsGoals}
            recurringBills={recurringBills}
            recurringIncomes={recurringIncomes} // Passed
            userName={userProfile?.full_name}
            onNavigate={setActiveTab}
          />;
      case 'transactions':
        return <Transactions 
            transactions={transactions}
            categories={categories}
            accounts={accounts}
            creditCards={creditCards}
            onOpenModal={() => {
              setEditingTransaction(null);
              setIsTransactionModalOpen(true);
            }}
            onEditTransaction={handleEditTransaction}
            onDeleteTransaction={handleDeleteTransaction}
          />;
      case 'accounts':
        return <AccountsAndCards 
            accounts={accounts}
            creditCards={creditCards}
            onAddAccount={handleAddAccount}
            onAddCreditCard={handleAddCreditCard}
            onDeleteAccount={handleDeleteAccount}
            viewMode="accounts"
          />;
      case 'cards':
        return <AccountsAndCards 
            accounts={accounts}
            creditCards={creditCards}
            transactions={transactions}
            categories={categories}
            onAddAccount={handleAddAccount}
            onAddCreditCard={handleAddCreditCard}
            onDeleteCreditCard={handleDeleteCreditCard}
            onPayInvoice={handlePayInvoice}
            viewMode="cards"
          />;
      case 'recurring':
        return <RecurringBills 
            bills={recurringBills}
            billPayments={billPayments}
            categories={categories}
            accounts={accounts}
            creditCards={creditCards}
            onBillsChange={handleBillsChange}
            onPayBill={handlePayRecurringBill}
            onDeleteBill={handleDeleteRecurringBill}
          />;
      case 'recurring-incomes': // New Route
        return <RecurringIncomes 
            incomes={recurringIncomes}
            categories={categories}
            accounts={accounts}
            onIncomesChange={handleRecurringIncomesChange}
            onReceiveIncome={handleReceiveIncome}
            onDeleteIncome={handleDeleteRecurringIncome}
          />;
      case 'budgets':
         return <Budgets 
            categories={categories}
            transactions={transactions}
            onUpdateCategories={handleUpdateCategories}
         />;
      case 'savings':
        return <Savings 
           goals={savingsGoals} 
           onAddGoal={() => {
             setEditingSavingsGoal(null);
             setIsSavingsModalOpen(true);
           }}
           onEditGoal={(goal) => {
             setEditingSavingsGoal(goal);
             setIsSavingsModalOpen(true);
           }}
           onDeleteGoal={handleDeleteSavingsGoal}
           onDeposit={(goal) => {
             setSelectedGoalForDeposit(goal);
             setIsDepositModalOpen(true);
           }}
        />;
      case 'ai-agent':
        return <AIAgent />;
      case 'settings':
         return <Settings 
            userEmail={session?.user?.email || 'usuario@demo.com'}
            userName={userProfile?.full_name || session?.user?.user_metadata?.full_name || 'Usuário'}
            categories={categories}
            isDark={isDark}
            toggleTheme={toggleTheme}
            onUpdateCategories={handleUpdateCategories}
            onUpdateProfile={handleUpdateProfile}
         />;
      default:
        return <Dashboard 
          accounts={accounts}
          creditCards={creditCards}
          transactions={transactions}
          monthlyData={monthlySummary}
          categories={categories}
          savingsGoals={savingsGoals}
          recurringBills={recurringBills}
          recurringIncomes={recurringIncomes}
          userName={userProfile?.full_name}
          onNavigate={setActiveTab}
        />;
    }
  };

  if (authLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-50 dark:bg-dark-950 text-primary-500">
        <Loader2 className="animate-spin" size={48} />
      </div>
    );
  }

  if (isSupabaseConfigured && !session) {
    return (
       <div className={isDark ? 'dark' : ''}>
         <Auth />
       </div>
    );
  }

  return (
    <Layout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab}
      toggleTheme={toggleTheme}
      isDark={isDark}
      onOpenTransactionModal={() => {
        setEditingTransaction(null);
        setIsTransactionModalOpen(true);
      }}
      notifications={notifications}
      onClearNotifications={handleClearNotifications}
      userName={userProfile?.full_name}
      userAvatar={userProfile?.avatar_url}
    >
      {loading ? (
        <div className="flex h-full w-full items-center justify-center text-primary-500">
          <Loader2 className="animate-spin" size={48} />
        </div>
      ) : (
        renderContent()
      )}
      
      <TransactionModal 
        isOpen={isTransactionModalOpen}
        onClose={() => {
          setIsTransactionModalOpen(false);
          setEditingTransaction(null);
        }}
        onSaveTransaction={handleSaveTransaction}
        transactionToEdit={editingTransaction}
        categories={categories}
        accounts={accounts}
        creditCards={creditCards}
      />
      
      <SavingsGoalModal 
        isOpen={isSavingsModalOpen}
        onClose={() => {
          setIsSavingsModalOpen(false);
          setEditingSavingsGoal(null);
        }}
        onSave={handleAddSavingsGoal}
        initialData={editingSavingsGoal}
      />

      <SavingsDepositModal
         isOpen={isDepositModalOpen}
         onClose={() => {
            setIsDepositModalOpen(false);
            setSelectedGoalForDeposit(null);
         }}
         onConfirm={handleDepositSavings}
         goal={selectedGoalForDeposit}
         accounts={accounts}
      />
      
      <ConfirmModal 
        isOpen={!!deleteConfirmation}
        onClose={() => setDeleteConfirmation(null)}
        onConfirm={executeDelete}
        title={deleteConfirmation?.title || ''}
        message={deleteConfirmation?.message || ''}
      />
    </Layout>
  );
}

export default App;