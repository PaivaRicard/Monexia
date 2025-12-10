

import { createClient } from '@supabase/supabase-js';
import { Transaction, Account, CreditCard, Category, SavingsGoal, RecurringBill, RecurringIncome, BillPayment, Profile } from '../types';

// ==============================================================================
// CONFIGURAÇÃO DO SUPABASE
// ==============================================================================

const SUPABASE_URL = 'https://bmssnkkrtoamsxppatie.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJtc3Nua2tydG9hbXN4cHBhdGllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ5NjM5MzEsImV4cCI6MjA4MDUzOTkzMX0.KJAtI9JTT8o2ZFrTfhaEgcCWmmSCpb8tSVGs8pU4NFE';

export const supabase = (SUPABASE_URL && SUPABASE_ANON_KEY) 
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

export const isSupabaseConfigured = !!supabase;

const isUUID = (id: string) => {
  const regex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return regex.test(id);
};

// Helper function to convert empty strings to null for optional UUID fields
const sanitizePayload = (payload: any) => {
  const newPayload = { ...payload };
  Object.keys(newPayload).forEach(key => {
    if (newPayload[key] === "") {
      // Description/Name is required in DB (NOT NULL), so keep it as empty string
      // For optional IDs (account_id, etc), we convert to null
      if (key !== 'description' && key !== 'name') {
        newPayload[key] = null;
      }
    }
  });
  return newPayload;
};

// Funções de Serviço
export const supabaseService = {
  
  async getAccounts(): Promise<Account[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.from('accounts').select('*');
    if (error) {
      console.error('Erro ao buscar contas:', error.message);
      return null;
    }
    return data;
  },

  async getCreditCards(): Promise<CreditCard[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.from('credit_cards').select('*');
    if (error) {
      console.error('Erro ao buscar cartões:', error.message);
      return null;
    }
    return data;
  },

  async getCategories(): Promise<Category[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.from('categories').select('*').order('name');
    if (error) {
      console.error('Erro ao buscar categorias:', error.message);
      return null;
    }
    return data;
  },

  async getTransactions(): Promise<Transaction[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('transaction_date', { ascending: false });
      
    if (error) {
      console.error('Erro ao buscar transações:', error.message);
      return null;
    }
    return data;
  },
  
  async getSavingsGoals(): Promise<SavingsGoal[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.from('savings_goals').select('*');
    if (error) {
       console.error('Erro ao buscar metas:', error.message);
       return null;
    }
    return data;
  },

  async getRecurringBills(): Promise<RecurringBill[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.from('recurring_bills').select('*').order('due_day', { ascending: true });
    if (error) {
      console.error('Erro ao buscar contas fixas:', error.message);
      return null;
    }
    return data;
  },
  
  async getRecurringIncomes(): Promise<RecurringIncome[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.from('recurring_incomes').select('*').order('day_of_month', { ascending: true });
    if (error) {
      console.error('Erro ao buscar rendas fixas:', error.message);
      return null;
    }
    return data;
  },

  async getBillPayments(): Promise<BillPayment[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.from('bill_payments').select('*');
    if (error) {
      console.error('Erro ao buscar pagamentos de contas:', error.message);
      return null;
    }
    return data;
  },

  // --- Transactions ---

  async createTransaction(transaction: Omit<Transaction, 'id'>): Promise<Transaction | null> {
    if (!supabase) return null;
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const cleanTransaction = sanitizePayload(transaction);

    if (cleanTransaction.installment_count && cleanTransaction.installment_count > 1 && cleanTransaction.credit_card_id) {
       const { data, error } = await supabase.rpc('create_installment_transactions', {
          p_user_id: user.id,
          p_description: cleanTransaction.description,
          p_amount: cleanTransaction.amount, 
          p_installment_count: cleanTransaction.installment_count,
          p_credit_card_id: cleanTransaction.credit_card_id,
          p_category_id: cleanTransaction.category_id,
          p_start_date: cleanTransaction.transaction_date,
          p_notes: cleanTransaction.notes
       });

       if (error) {
         console.error('Erro ao criar transação parcelada:', error.message);
         return null;
       }
       
       return { 
         ...cleanTransaction, 
         id: data, 
         amount: cleanTransaction.amount / cleanTransaction.installment_count, 
         current_installment: 1 
       } as Transaction;

    } else {
      const { data, error } = await supabase
        .from('transactions')
        .insert([{ ...cleanTransaction, user_id: user.id }])
        .select()
        .single();

      if (error) {
        console.error('Erro ao criar transação:', error.message);
        return null;
      }
      return data;
    }
  },

  async updateTransaction(id: string, transaction: Partial<Transaction>): Promise<Transaction | null> {
    if (!supabase) return null;
    if (!isUUID(id)) {
      console.warn('Tentativa de atualizar transação mock no Supabase ignorada:', id);
      return null;
    }
    const { id: _, created_at, updated_at, ...updateData } = transaction as any;
    const cleanUpdates = sanitizePayload(updateData);
    
    const { data, error } = await supabase.from('transactions').update(cleanUpdates).eq('id', id).select().single();
    if (error) {
      console.error('Erro ao atualizar transação:', error.message);
      return null;
    }
    return data;
  },

  async deleteTransaction(id: string): Promise<boolean> {
    if (!supabase) return false;
    if (!isUUID(id)) return true;
    const { error } = await supabase.from('transactions').delete().eq('id', id);
    if (error) {
      console.error('Erro ao excluir transação:', error.message);
      return false;
    }
    return true;
  },

  // --- Accounts ---

  async createAccount(account: Omit<Account, 'id'>): Promise<Account | null> {
    if (!supabase) return null;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    
    const cleanAccount = sanitizePayload(account);
    const { data, error } = await supabase.from('accounts').insert([{ ...cleanAccount, user_id: user.id }]).select().single();
    if (error) {
      console.error('Erro ao criar conta:', error.message);
      return null;
    }
    return data;
  },

  async updateAccount(id: string, updates: Partial<Account>): Promise<Account | null> {
    if (!supabase) return null;
    if (!isUUID(id)) return null;
    const { id: _, created_at, ...cleanUpdates } = updates as any;
    const sanitizedUpdates = sanitizePayload(cleanUpdates);

    const { data, error } = await supabase.from('accounts').update(sanitizedUpdates).eq('id', id).select().single();
    if (error) {
      console.error('Erro ao atualizar conta:', error.message);
      return null;
    }
    return data;
  },

  async deleteAccount(id: string): Promise<boolean> {
    if (!supabase) return false;
    if (!isUUID(id)) return true;
    const { error } = await supabase.from('accounts').delete().eq('id', id);
    if (error) {
      console.error('Erro ao excluir conta:', error.message);
      return false;
    }
    return true;
  },

  // --- Credit Cards ---

  async createCreditCard(card: Omit<CreditCard, 'id'>): Promise<CreditCard | null> {
    if (!supabase) return null;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    
    const cleanCard = sanitizePayload(card);
    const { data, error } = await supabase.from('credit_cards').insert([{ ...cleanCard, user_id: user.id }]).select().single();
    if (error) {
      console.error('Erro ao criar cartão:', error.message);
      return null;
    }
    return data;
  },

  async updateCreditCard(id: string, updates: Partial<CreditCard>): Promise<CreditCard | null> {
    if (!supabase) return null;
    if (!isUUID(id)) return null;
    const { id: _, created_at, current_invoice_amount, available_limit, ...cleanUpdates } = updates as any;
    const sanitizedUpdates = sanitizePayload(cleanUpdates);

    const { data, error } = await supabase.from('credit_cards').update(sanitizedUpdates).eq('id', id).select().single();
    if (error) {
      console.error('Erro ao atualizar cartão:', error.message);
      return null;
    }
    return data;
  },

  async deleteCreditCard(id: string): Promise<boolean> {
    if (!supabase) return false;
    if (!isUUID(id)) return true;
    const { error } = await supabase.from('credit_cards').delete().eq('id', id);
    if (error) {
      console.error('Erro ao excluir cartão:', error.message);
      return false;
    }
    return true;
  },

  // --- Recurring Bills ---

  async createRecurringBill(bill: Omit<RecurringBill, 'id'>): Promise<RecurringBill | null> {
    if (!supabase) return null;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    
    const cleanBill = sanitizePayload(bill);
    const { data, error } = await supabase.from('recurring_bills').insert([{ ...cleanBill, user_id: user.id }]).select().single();
    if (error) return null;
    return data;
  },
  
  async updateRecurringBill(id: string, updates: Partial<RecurringBill>): Promise<RecurringBill | null> {
    if (!supabase) return null;
    if (!isUUID(id)) return null;
    const { id: _, created_at, ...cleanUpdates } = updates as any;
    const sanitizedUpdates = sanitizePayload(cleanUpdates);

    const { data, error } = await supabase.from('recurring_bills').update(sanitizedUpdates).eq('id', id).select().single();
    if (error) return null;
    return data;
  },

  async deleteRecurringBill(id: string): Promise<boolean> {
    if (!supabase) return false;
    if (!isUUID(id)) return true;
    const { error } = await supabase.from('recurring_bills').delete().eq('id', id);
    return !error;
  },

  async createBillPayment(payment: Omit<BillPayment, 'id'>): Promise<BillPayment | null> {
     if (!supabase) return null;
     const { data: { user } } = await supabase.auth.getUser();
     if (!user) return null;
     const { data, error } = await supabase.from('bill_payments').insert([{ ...payment, user_id: user.id }]).select().single();
     if (error) return null;
     return data;
  },

  // --- Recurring Incomes ---

  async createRecurringIncome(income: Omit<RecurringIncome, 'id'>): Promise<RecurringIncome | null> {
    if (!supabase) return null;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    
    const cleanIncome = sanitizePayload(income);
    const { data, error } = await supabase.from('recurring_incomes').insert([{ ...cleanIncome, user_id: user.id }]).select().single();
    if (error) return null;
    return data;
  },

  async updateRecurringIncome(id: string, updates: Partial<RecurringIncome>): Promise<RecurringIncome | null> {
    if (!supabase) return null;
    if (!isUUID(id)) return null;
    const { id: _, created_at, ...cleanUpdates } = updates as any;
    const sanitizedUpdates = sanitizePayload(cleanUpdates);

    const { data, error } = await supabase.from('recurring_incomes').update(sanitizedUpdates).eq('id', id).select().single();
    if (error) return null;
    return data;
  },

  async deleteRecurringIncome(id: string): Promise<boolean> {
    if (!supabase) return false;
    if (!isUUID(id)) return true;
    const { error } = await supabase.from('recurring_incomes').delete().eq('id', id);
    return !error;
  },
  
  // --- Savings Goals ---
  
  async createSavingsGoal(goal: Omit<SavingsGoal, 'id'>): Promise<SavingsGoal | null> {
    if (!supabase) return null;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data, error } = await supabase.from('savings_goals').insert([{ ...goal, user_id: user.id }]).select().single();
    if (error) {
      console.error('Erro ao criar meta:', error.message);
      return null;
    }
    return data;
  },

  async updateSavingsGoal(id: string, updates: Partial<SavingsGoal>): Promise<SavingsGoal | null> {
    if (!supabase) return null;
    if (!isUUID(id)) return null;
    const { id: _, created_at, ...cleanUpdates } = updates as any;
    const { data, error } = await supabase.from('savings_goals').update(cleanUpdates).eq('id', id).select().single();
    if (error) {
       console.error('Erro ao atualizar meta:', error.message);
       return null;
    }
    return data;
  },

  async deleteSavingsGoal(id: string): Promise<boolean> {
    if (!supabase) return false;
    if (!isUUID(id)) return true;
    const { error } = await supabase.from('savings_goals').delete().eq('id', id);
    if (error) return false;
    return true;
  },

  // --- Categories CRUD ---

  async createCategory(category: Omit<Category, 'id'>): Promise<Category | null> {
    if (!supabase) return null;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data, error } = await supabase.from('categories').insert([{ ...category, user_id: user.id }]).select().single();
    if (error) {
      console.error('Erro ao criar categoria:', error.message);
      return null;
    }
    return data;
  },

  async updateCategory(id: string, updates: Partial<Category>): Promise<Category | null> {
    if (!supabase) return null;
    if (!isUUID(id)) return null;
    const { id: _, created_at, ...cleanUpdates } = updates as any;
    const { data, error } = await supabase.from('categories').update(cleanUpdates).eq('id', id).select().single();
    if (error) {
      console.error('Erro ao atualizar categoria:', error.message);
      return null;
    }
    return data;
  },

  async deleteCategory(id: string): Promise<boolean> {
    if (!supabase) return false;
    if (!isUUID(id)) return true;
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) {
      console.error('Erro ao excluir categoria:', error.message);
      return false;
    }
    return true;
  },

  // --- User Profile ---

  async getUserProfile(): Promise<Profile | null> {
    if (!supabase) return null;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    
    // Fetch from public.profiles table
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
      
    if (error) {
      console.error('Erro ao buscar perfil:', error.message);
      return null;
    }
    return data;
  },

  async updateUserProfile(updates: { full_name?: string, avatar_url?: string, phone?: string, notifications_enabled?: boolean, webhook_url?: string }): Promise<any> {
    if (!supabase) return null;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    
    const sanitizedUpdates = sanitizePayload(updates);

    // Update public.profiles
    const { error } = await supabase
      .from('profiles')
      .update(sanitizedUpdates)
      .eq('id', user.id);

    if (error) throw error;
    
    // Also update auth metadata for convenience if needed (only standard fields)
    if (updates.full_name || updates.avatar_url) {
       await supabase.auth.updateUser({
         data: {
            full_name: updates.full_name,
            avatar_url: updates.avatar_url
         }
       });
    }
  },

  async uploadAvatar(file: File): Promise<string | null> {
    if (!supabase) return null;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const fileExt = file.name.split('.').pop() || 'jpg';
    const timestamp = Date.now();
    // Simple sanitization for filename
    const sanitizedName = file.name.replace(/[^a-z0-9.]/gi, '_').toLowerCase();
    const filePath = `${user.id}/${timestamp}_${sanitizedName}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
          upsert: true
        });

      if (uploadError) {
        console.error('Erro ao fazer upload do avatar:', uploadError.message);
        if (uploadError.message.includes('security policy')) {
          alert('Erro de permissão no Storage. Verifique as políticas RLS do Supabase.');
        }
        return null;
      }

      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      return data.publicUrl;
    } catch (error) {
      console.error('Erro inesperado no upload:', error);
      return null;
    }
  },

  async changePassword(newPassword: string): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  }
};