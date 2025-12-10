

export type TransactionType = 'income' | 'expense';
export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
export type AppRole = 'admin' | 'user';

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  phone?: string | null;
  notifications_enabled?: boolean;
  webhook_url?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppNotification {
  id: string;
  type: 'bill' | 'card' | 'system';
  title: string;
  message: string;
  date: string;
  read: boolean;
  priority: 'high' | 'normal';
  amount?: number; // Optional context
  dueDate?: string; // Optional context
}

export interface Category {
  id: string;
  user_id?: string;
  name: string;
  icon: string | null; 
  color: string | null; 
  is_default: boolean;
  budget_limit?: number;
  created_at?: string;
}

export interface Account {
  id: string;
  user_id?: string;
  name: string;
  balance: number;
  icon: string | null; 
  color: string | null;
  created_at?: string;
}

export interface CreditCard {
  id: string;
  user_id?: string;
  name: string;
  credit_limit: number;
  closing_day: number;
  due_day: number;
  color: string | null;
  created_at?: string;
  current_invoice_amount?: number;
  available_limit?: number;
}

export interface CreditCardInvoice {
  id: string;
  credit_card_id: string;
  user_id?: string;
  reference_month: string; 
  due_date: string; 
  total_amount: number;
  is_paid: boolean;
  paid_at: string | null;
  created_at?: string;
}

export interface Transaction {
  id: string;
  user_id?: string;
  account_id: string | null;
  category_id: string | null;
  credit_card_id: string | null;
  invoice_id: string | null;
  description: string;
  amount: number;
  type: TransactionType;
  transaction_date: string; 
  recurrence: RecurrenceType;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
  
  installment_count?: number | null;
  current_installment?: number | null;
  parent_transaction_id?: string | null;
  is_paid?: boolean;
}

export interface RecurringBill {
  id: string;
  user_id?: string;
  name: string;
  amount: number;
  due_day: number;
  category_id: string | null;
  account_id: string | null; 
  is_active: boolean;
  created_at?: string;
}

export interface RecurringIncome {
  id: string;
  user_id?: string;
  name: string; // Matched to SQL
  amount: number;
  day_of_month: number;
  category_id: string | null;
  account_id: string | null;
  is_active: boolean; // Matched to SQL
  notes?: string | null; // Matched to SQL
  created_at?: string;
}

export interface BillPayment {
  id: string;
  user_id?: string;
  recurring_bill_id: string;
  reference_month: string; 
  amount_paid: number;
  paid_at: string;
  transaction_id: string | null;
}

export interface SavingsGoal {
  id: string;
  user_id?: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null; 
  icon: string | null;
  color: string | null;
  created_at?: string;
}

export interface MonthlySummary {
  month: string;
  income: number;
  expense: number;
  savings: number;
}