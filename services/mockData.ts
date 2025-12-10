

import { Account, Category, CreditCard, SavingsGoal, Transaction, MonthlySummary, RecurringBill, RecurringIncome } from '../types';

export const mockCategories: Category[] = [
  { id: 'c1', name: 'Salário', icon: 'DollarSign', color: '#10b981', is_default: true },
  { id: 'c2', name: 'Freelance', icon: 'Briefcase', color: '#34d399', is_default: true },
  { id: 'c3', name: 'Alimentação', icon: 'Utensils', color: '#f97316', is_default: true, budget_limit: 1200 },
  { id: 'c4', name: 'Transporte', icon: 'Car', color: '#3b82f6', is_default: true, budget_limit: 600 },
  { id: 'c5', name: 'Moradia', icon: 'Home', color: '#8b5cf6', is_default: true, budget_limit: 2500 },
  { id: 'c6', name: 'Lazer', icon: 'Film', color: '#ec4899', is_default: true, budget_limit: 400 },
  { id: 'c7', name: 'Saúde', icon: 'Heart', color: '#ef4444', is_default: true, budget_limit: 300 },
  { id: 'c8', name: 'Contas Fixas', icon: 'Zap', color: '#6366f1', is_default: true },
  { id: 'c9', name: 'Investimentos', icon: 'TrendingUp', color: '#0ea5e9', is_default: true },
];

export const mockAccounts: Account[] = [
  { id: 'a1', name: 'Conta Principal', balance: 5420.50, icon: 'landmark', color: 'bg-purple-600' },
  { id: 'a2', name: 'Carteira Física', balance: 150.00, icon: 'wallet', color: 'bg-green-600' },
  { id: 'a3', name: 'Investimentos', balance: 12500.00, icon: 'trending-up', color: 'bg-yellow-600' },
];

export const mockCreditCards: CreditCard[] = [
  { 
    id: 'cc1', 
    name: 'Mastercard Black', 
    credit_limit: 15000, 
    closing_day: 5, 
    due_day: 12, 
    color: 'from-gray-900 to-gray-700',
    current_invoice_amount: 3240.50, // Mocked UI helper
    available_limit: 11759.50
  },
  { 
    id: 'cc2', 
    name: 'Visa Platinum', 
    credit_limit: 8000, 
    closing_day: 20, 
    due_day: 28, 
    color: 'from-blue-800 to-blue-600',
    current_invoice_amount: 1200.00,
    available_limit: 6800.00
  },
];

export const mockSavings: SavingsGoal[] = [
  { id: 's1', name: 'Carro Novo', target_amount: 45000, current_amount: 12500, target_date: '2025-12-31', icon: 'Car', color: 'text-blue-500' },
  { id: 's2', name: 'Viagem Europa', target_amount: 15000, current_amount: 4500, target_date: '2024-08-15', icon: 'Plane', color: 'text-purple-500' },
  { id: 's3', name: 'Reserva de Emergência', target_amount: 20000, current_amount: 18000, target_date: null, icon: 'Shield', color: 'text-green-500' },
];

export const mockTransactions: Transaction[] = [
  { id: 't1', description: 'Salário Mensal', amount: 4500, transaction_date: '2024-05-01', type: 'income', category_id: 'c1', account_id: 'a1', credit_card_id: null, invoice_id: null, recurrence: 'monthly', notes: '' },
  { id: 't2', description: 'Supermercado Extra', amount: 350.25, transaction_date: '2024-05-02', type: 'expense', category_id: 'c3', account_id: null, credit_card_id: 'cc1', invoice_id: null, recurrence: 'none', notes: '' },
  { id: 't3', description: 'Uber', amount: 24.90, transaction_date: '2024-05-03', type: 'expense', category_id: 'c4', account_id: null, credit_card_id: 'cc1', invoice_id: null, recurrence: 'none', notes: '' },
  { id: 't4', description: 'Aluguel Maio', amount: 1800, transaction_date: '2024-05-05', type: 'expense', category_id: 'c5', account_id: 'a1', credit_card_id: null, invoice_id: null, recurrence: 'monthly', notes: '' },
  { id: 't5', description: 'Projeto Freelance X', amount: 1200, transaction_date: '2024-05-10', type: 'income', category_id: 'c2', account_id: 'a1', credit_card_id: null, invoice_id: null, recurrence: 'none', notes: '' },
  { id: 't6', description: 'Cinema & Pipoca', amount: 85.00, transaction_date: '2024-05-12', type: 'expense', category_id: 'c6', account_id: null, credit_card_id: 'cc2', invoice_id: null, recurrence: 'none', notes: '' },
  { id: 't7', description: 'Academia SmartFit', amount: 99.90, transaction_date: '2024-05-15', type: 'expense', category_id: 'c7', account_id: null, credit_card_id: 'cc1', invoice_id: null, recurrence: 'monthly', notes: '' },
  { id: 't8', description: 'Notebook Parcelado', amount: 350.00, transaction_date: '2024-05-16', type: 'expense', category_id: 'c4', account_id: null, credit_card_id: 'cc1', invoice_id: null, recurrence: 'none', notes: '', installment_count: 10, current_installment: 1 },
];

export const mockRecurringBills: RecurringBill[] = [
  { id: 'rb1', name: 'Netflix', amount: 55.90, due_day: 15, category_id: 'c6', account_id: 'cc1', is_active: true },
  { id: 'rb2', name: 'Internet Fibra', amount: 120.00, due_day: 10, category_id: 'c5', account_id: null, is_active: true },
  { id: 'rb3', name: 'Spotify', amount: 21.90, due_day: 5, category_id: 'c6', account_id: 'cc2', is_active: true },
];

export const mockRecurringIncomes: RecurringIncome[] = [
  { id: 'ri1', name: 'Salário Empresa X', amount: 4500.00, day_of_month: 5, category_id: 'c1', account_id: 'a1', is_active: true },
  { id: 'ri2', name: 'Aluguel Garagem', amount: 300.00, day_of_month: 10, category_id: 'c9', account_id: 'a1', is_active: true },
];

export const mockMonthlySummary: MonthlySummary[] = [
  { month: 'Jan', income: 4200, expense: 3100, savings: 1100 },
  { month: 'Fev', income: 4500, expense: 3400, savings: 1100 },
  { month: 'Mar', income: 4500, expense: 2900, savings: 1600 },
  { month: 'Abr', income: 4800, expense: 3600, savings: 1200 },
  { month: 'Mai', income: 5700, expense: 2360, savings: 3340 },
];