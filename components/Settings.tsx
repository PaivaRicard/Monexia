
import React, { useState, useEffect, useRef } from 'react';
import { 
  User, Lock, Bell, Palette, Tag, LogOut, Save, Plus, Trash2, Check, Moon, Sun, DollarSign, Edit2, Shield, Camera, Phone, Webhook, Link, PlayCircle,
  Home, Car, Utensils, ShoppingBag, Heart, Zap, GraduationCap, Plane, Gift, Smartphone, Briefcase, Coffee, Music, LayoutGrid, Circle, X
} from 'lucide-react';
import { supabaseService, supabase, isSupabaseConfigured } from '../services/supabase';
import { Category } from '../types';

interface SettingsProps {
  userEmail: string | undefined;
  userName: string | undefined;
  categories: Category[];
  isDark: boolean;
  toggleTheme: () => void;
  onUpdateCategories: () => void;
  onUpdateProfile: (name: string) => void;
}

// Icon Mapping
const ICON_MAP: { [key: string]: React.ElementType } = {
  Home, Car, Utensils, ShoppingBag, Heart, Zap, GraduationCap, Plane, Gift, Smartphone, Briefcase, DollarSign, Coffee, Music, Shield, Tag, LayoutGrid, Circle
};

const AVAILABLE_ICONS = [
  'Tag', 'Home', 'Car', 'Utensils', 'ShoppingBag', 'Heart', 'Zap', 'GraduationCap', 'Briefcase', 'DollarSign', 'Smartphone', 'Plane', 'Gift', 'Coffee', 'Music', 'Shield', 'LayoutGrid', 'Circle'
];

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1', '#6b7280', '#000000'];

const Settings: React.FC<SettingsProps> = ({ 
  userEmail, 
  userName, 
  categories, 
  isDark, 
  toggleTheme,
  onUpdateCategories,
  onUpdateProfile
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'categories' | 'preferences' | 'security' | 'integrations'>('profile');
  
  // Profile State
  const [fullName, setFullName] = useState(userName || '');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Integrations State
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookLoading, setWebhookLoading] = useState(false);

  // Security State
  const [newPassword, setNewPassword] = useState('');
  const [passLoading, setPassLoading] = useState(false);

  // Categories State
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#10b981');
  const [newCatIcon, setNewCatIcon] = useState('Tag');
  const [newCatBudget, setNewCatBudget] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  // Fetch full profile data on mount
  useEffect(() => {
    const fetchProfile = async () => {
      if (isSupabaseConfigured) {
        const profile = await supabaseService.getUserProfile();
        if (profile) {
          setFullName(profile.full_name || '');
          setPhone(profile.phone || '');
          setAvatarUrl(profile.avatar_url);
          setNotificationsEnabled(profile.notifications_enabled !== false);
          setWebhookUrl(profile.webhook_url || '');
        }
      }
    };
    fetchProfile();
  }, []);

  useEffect(() => {
    // Keep local state in sync if parent updates userName (fallback)
    if (userName && !fullName) setFullName(userName);
  }, [userName]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      if (isSupabaseConfigured) {
        await supabaseService.updateUserProfile({ 
           full_name: fullName,
           phone: phone,
           avatar_url: avatarUrl || undefined
        });
      }
      onUpdateProfile(fullName);
      alert('Perfil atualizado com sucesso!');
    } catch (error) {
      alert('Erro ao atualizar perfil.');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSaveWebhook = async (e: React.FormEvent) => {
     e.preventDefault();
     setWebhookLoading(true);
     try {
       if (isSupabaseConfigured) {
         await supabaseService.updateUserProfile({ webhook_url: webhookUrl });
       }
       alert('Configuração de Webhook salva com sucesso!');
     } catch (error) {
       alert('Erro ao salvar webhook.');
     } finally {
       setWebhookLoading(false);
     }
  };

  const handleTestWebhook = async () => {
    if (!webhookUrl) {
       alert("Salve uma URL primeiro.");
       return;
    }
    
    try {
       const response = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
             event: 'test_ping',
             message: 'Webhook do Monexia funcionando!',
             timestamp: new Date().toISOString()
          })
       });
       
       if (response.ok) alert("Teste enviado com sucesso!");
       else alert(`Erro no envio: ${response.status}`);
    } catch (e) {
       alert("Erro ao conectar com a URL.");
    }
  };

  const handleToggleNotifications = async () => {
    const newValue = !notificationsEnabled;
    setNotificationsEnabled(newValue);
    if (isSupabaseConfigured) {
      try {
        await supabaseService.updateUserProfile({ notifications_enabled: newValue });
      } catch (error) {
        console.error("Erro ao atualizar notificação", error);
        // Revert on error
        setNotificationsEnabled(!newValue); 
      }
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
       alert("A imagem deve ter no máximo 2MB.");
       return;
    }

    setProfileLoading(true);
    try {
       const publicUrl = await supabaseService.uploadAvatar(file);
       if (publicUrl) {
          setAvatarUrl(publicUrl);
          // Auto-save the new avatar URL
          if (isSupabaseConfigured) {
             await supabaseService.updateUserProfile({ avatar_url: publicUrl });
          }
       }
    } catch (error) {
       console.error(error);
       alert("Erro ao fazer upload da imagem.");
    } finally {
       setProfileLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassLoading(true);
    try {
      await supabaseService.changePassword(newPassword);
      setNewPassword('');
      alert('Senha alterada com sucesso!');
    } catch (error: any) {
      alert('Erro ao alterar senha: ' + error.message);
    } finally {
      setPassLoading(false);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      window.location.reload();
    }
  };

  const openNewCategoryModal = () => {
    setEditingCatId(null);
    setNewCatName('');
    setNewCatColor('#10b981');
    setNewCatIcon('Tag');
    setNewCatBudget('');
    setIsCatModalOpen(true);
  };

  const startEditCategory = (cat: Category) => {
    setEditingCatId(cat.id);
    setNewCatName(cat.name);
    setNewCatColor(cat.color || '#10b981');
    setNewCatIcon(cat.icon || 'Tag');
    setNewCatBudget(cat.budget_limit ? cat.budget_limit.toString() : '');
    setIsCatModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    
    const budgetVal = newCatBudget ? parseFloat(newCatBudget) : 0;

    if (editingCatId) {
      // Edit
      if (isSupabaseConfigured) {
        await supabaseService.updateCategory(editingCatId, { 
           name: newCatName, 
           color: newCatColor, 
           icon: newCatIcon,
           budget_limit: budgetVal
        });
      }
    } else {
      // Create
      if (isSupabaseConfigured) {
        await supabaseService.createCategory({ 
           name: newCatName, 
           color: newCatColor, 
           is_default: false, 
           icon: newCatIcon,
           budget_limit: budgetVal
        });
      }
    }
    
    setIsCatModalOpen(false);
    onUpdateCategories();
  };

  const handleDeleteCategory = async (id: string) => {
    if (confirm('Tem certeza? Isso pode afetar transações existentes.')) {
      if (isSupabaseConfigured) {
        await supabaseService.deleteCategory(id);
        onUpdateCategories();
      }
    }
  };

  const renderContent = () => {
    switch(activeTab) {
      case 'profile':
        return (
          <div className="space-y-6 max-w-xl animate-fadeIn">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Informações Pessoais</h3>
            
            <div className="flex items-center gap-4 mb-6">
              <div className="relative group cursor-pointer" onClick={handleAvatarClick}>
                 <div className="w-24 h-24 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 dark:text-primary-400 text-3xl font-bold border-2 border-white dark:border-dark-800 shadow-lg overflow-hidden">
                   {avatarUrl ? (
                     <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                   ) : (
                     fullName.charAt(0).toUpperCase()
                   )}
                 </div>
                 <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera size={24} className="text-white" />
                 </div>
              </div>
              <div>
                <button 
                  onClick={handleAvatarClick}
                  className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                >
                  Alterar Avatar
                </button>
                <p className="text-xs text-gray-500 mt-1">JPG ou PNG. Max 2MB.</p>
                <input 
                   type="file" 
                   ref={fileInputRef} 
                   onChange={handleFileChange} 
                   accept="image/*" 
                   className="hidden" 
                />
              </div>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nome Completo</label>
                <input 
                  type="text" 
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2 bg-white dark:bg-dark-900 border border-gray-200 dark:border-gray-800 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Celular / WhatsApp</label>
                <div className="relative">
                   <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                   <input 
                     type="tel" 
                     value={phone}
                     onChange={(e) => setPhone(e.target.value)}
                     placeholder="(00) 00000-0000"
                     className="w-full pl-10 pr-4 py-2 bg-white dark:bg-dark-900 border border-gray-200 dark:border-gray-800 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                   />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                <input 
                  type="email" 
                  value={userEmail}
                  disabled
                  className="w-full px-4 py-2 bg-gray-100 dark:bg-dark-800 border border-gray-200 dark:border-gray-800 rounded-lg text-gray-500 cursor-not-allowed"
                />
              </div>

              <button 
                type="submit" 
                disabled={profileLoading}
                className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-colors disabled:opacity-70 mt-4"
              >
                <Save size={18} />
                {profileLoading ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </form>
          </div>
        );
      
      case 'categories':
        return (
          <div className="space-y-6 max-w-2xl animate-fadeIn">
             <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Gerenciar Categorias</h3>
                <button 
                  onClick={openNewCategoryModal}
                  className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-colors"
                >
                  <Plus size={18} /> Nova Categoria
                </button>
             </div>
             
             {/* List */}
             <div className="space-y-2">
                {categories.map(cat => {
                   const CatIcon = ICON_MAP[cat.icon || 'Tag'] || Tag;
                   return (
                     <div key={cat.id} className="flex items-center justify-between p-3 bg-white dark:bg-dark-900 rounded-lg border border-gray-100 dark:border-gray-800">
                        <div className="flex items-center gap-3">
                           {/* Color Circle with Icon */}
                           <div 
                              className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm" 
                              style={{ backgroundColor: cat.color || '#ccc' }}
                           >
                              <CatIcon size={18} className="text-white" />
                           </div>
                           
                           <div className="flex flex-col">
                              <span className="text-gray-900 dark:text-white font-medium">{cat.name}</span>
                              <div className="flex items-center gap-2">
                                 {cat.is_default && <span className="text-[10px] text-gray-500">Padrão</span>}
                                 {cat.budget_limit && cat.budget_limit > 0 && (
                                    <span className="text-[10px] text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/20 px-1.5 py-0.5 rounded">
                                       Orçamento: R$ {cat.budget_limit}
                                    </span>
                                 )}
                              </div>
                           </div>
                        </div>
                        
                        <div className="flex gap-2">
                           {/* Edit Button - Allowed for ALL categories */}
                           <button onClick={() => startEditCategory(cat)} className="p-2 text-gray-400 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors">
                              <Edit2 size={16} />
                           </button>
                           
                           {/* Delete Button - Allowed only for CUSTOM categories */}
                           {!cat.is_default && (
                              <button onClick={() => handleDeleteCategory(cat.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                                 <Trash2 size={16} />
                              </button>
                           )}
                        </div>
                     </div>
                   );
                })}
             </div>
          </div>
        );
      
      case 'preferences':
        return (
          <div className="space-y-6 max-w-xl animate-fadeIn">
             <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Preferências do Sistema</h3>
             
             <div className="flex items-center justify-between p-4 bg-white dark:bg-dark-900 rounded-xl border border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-3">
                   <div className="p-2 bg-gray-100 dark:bg-dark-800 rounded-lg">
                      {isDark ? <Moon size={20} className="text-purple-500"/> : <Sun size={20} className="text-orange-500"/>}
                   </div>
                   <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">Tema</h4>
                      <p className="text-sm text-gray-500">Alternar entre modo claro e escuro</p>
                   </div>
                </div>
                <button 
                  onClick={toggleTheme}
                  className={`w-12 h-6 rounded-full p-1 transition-colors ${isDark ? 'bg-primary-600' : 'bg-gray-300'}`}
                >
                   <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform ${isDark ? 'translate-x-6' : ''}`}></div>
                </button>
             </div>

             <div className="flex items-center justify-between p-4 bg-white dark:bg-dark-900 rounded-xl border border-gray-100 dark:border-gray-800 opacity-60 cursor-not-allowed" title="Em breve">
                <div className="flex items-center gap-3">
                   <div className="p-2 bg-gray-100 dark:bg-dark-800 rounded-lg">
                      <DollarSign size={20} className="text-green-500"/>
                   </div>
                   <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">Moeda Principal</h4>
                      <p className="text-sm text-gray-500">Real Brasileiro (BRL)</p>
                   </div>
                </div>
                <span className="text-xs font-bold px-2 py-1 bg-gray-200 dark:bg-dark-800 rounded text-gray-500">BRL</span>
             </div>

             <div className="flex items-center justify-between p-4 bg-white dark:bg-dark-900 rounded-xl border border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-3">
                   <div className="p-2 bg-gray-100 dark:bg-dark-800 rounded-lg">
                      <Bell size={20} className="text-blue-500"/>
                   </div>
                   <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">Notificações</h4>
                      <p className="text-sm text-gray-500">Alertas de contas próximas do vencimento</p>
                   </div>
                </div>
                <button 
                  onClick={handleToggleNotifications}
                  className={`w-12 h-6 rounded-full p-1 transition-colors ${notificationsEnabled ? 'bg-primary-600' : 'bg-gray-300'}`}
                >
                   <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform ${notificationsEnabled ? 'translate-x-6' : ''}`}></div>
                </button>
             </div>
          </div>
        );

      case 'integrations':
         return (
            <div className="space-y-6 max-w-xl animate-fadeIn">
               <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Integrações & Webhooks</h3>
               
               <div className="p-6 bg-white dark:bg-dark-900 rounded-xl border border-gray-100 dark:border-gray-800">
                  <div className="flex items-center gap-3 mb-4">
                     <div className="p-2 bg-purple-100 dark:bg-purple-900/20 text-purple-600 rounded-lg">
                        <Webhook size={24} />
                     </div>
                     <div>
                        <h4 className="font-bold text-gray-900 dark:text-white">Lembretes de Vencimento</h4>
                        <p className="text-sm text-gray-500">Envie dados para n8n, Zapier ou Typebot quando uma conta estiver vencendo.</p>
                     </div>
                  </div>

                  <form onSubmit={handleSaveWebhook} className="space-y-4">
                     <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                           Webhook URL (POST)
                        </label>
                        <div className="relative">
                           <Link size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                           <input 
                              type="url" 
                              value={webhookUrl}
                              onChange={(e) => setWebhookUrl(e.target.value)}
                              placeholder="https://sua-automacao.com/webhook/..."
                              className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-dark-950 border border-gray-200 dark:border-gray-800 rounded-lg outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 dark:text-white text-sm font-mono"
                           />
                        </div>
                     </div>

                     <div className="flex gap-3">
                        <button 
                           type="submit"
                           disabled={webhookLoading}
                           className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                           <Save size={16} />
                           {webhookLoading ? 'Salvando...' : 'Salvar URL'}
                        </button>
                        <button 
                           type="button"
                           onClick={handleTestWebhook}
                           className="px-4 py-2 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-800 transition-colors flex items-center gap-2"
                        >
                           <PlayCircle size={16} />
                           Testar
                        </button>
                     </div>
                  </form>
                  
                  <div className="mt-6 bg-gray-50 dark:bg-dark-950 p-4 rounded-lg border border-gray-200 dark:border-gray-800">
                     <p className="text-xs font-mono text-gray-500 mb-2">Payload Enviado (JSON):</p>
                     <pre className="text-[10px] text-gray-600 dark:text-gray-400 overflow-x-auto">
{`{
  "type": "bill",
  "title": "Conta de Luz",
  "amount": 150.00,
  "dueDate": "2024-12-15",
  "priority": "high",
  "timestamp": "2024-12-10T10:00:00Z"
}`}
                     </pre>
                  </div>
               </div>
            </div>
         );

      case 'security':
         return (
            <div className="space-y-6 max-w-xl animate-fadeIn">
               <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Segurança da Conta</h3>
               
               <div className="p-4 bg-white dark:bg-dark-900 rounded-xl border border-gray-100 dark:border-gray-800">
                  <h4 className="font-medium text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                     <Lock size={18} className="text-primary-500"/> Alterar Senha
                  </h4>
                  <form onSubmit={handleChangePassword} className="space-y-3">
                     <input 
                        type="password" 
                        placeholder="Nova senha (min. 6 caracteres)"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        minLength={6}
                        className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-950 border border-gray-200 dark:border-gray-800 rounded-lg outline-none focus:border-primary-500 text-gray-900 dark:text-white"
                     />
                     <button 
                        type="submit"
                        disabled={!newPassword || passLoading} 
                        className="w-full bg-gray-900 dark:bg-gray-700 text-white py-2 rounded-lg hover:bg-black dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
                     >
                        {passLoading ? 'Atualizando...' : 'Atualizar Senha'}
                     </button>
                  </form>
               </div>

               <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/30">
                  <h4 className="font-medium text-red-700 dark:text-red-400 mb-2 flex items-center gap-2">
                     <Shield size={18}/> Zona de Perigo
                  </h4>
                  <p className="text-sm text-red-600 dark:text-red-400/80 mb-4">
                     Desconectar sua conta encerrará a sessão atual neste dispositivo.
                  </p>
                  <button 
                     onClick={handleLogout}
                     className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-lg shadow-red-500/20"
                  >
                     <LogOut size={18} />
                     Sair da Conta
                  </button>
               </div>
            </div>
         );
    }
  };

  const SelectedIcon = ICON_MAP[newCatIcon] || Tag;

  return (
    <div className="max-w-6xl mx-auto pb-10">
      <div className="flex flex-col gap-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Configurações</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Gerencie seu perfil e preferências do sistema</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
           {/* Sidebar Navigation */}
           <div className="w-full lg:w-64 flex-shrink-0">
              <nav className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
                 <button 
                   onClick={() => setActiveTab('profile')}
                   className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors whitespace-nowrap ${activeTab === 'profile' ? 'bg-white dark:bg-dark-900 text-primary-600 shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-dark-900/50'}`}
                 >
                    <User size={20} />
                    <span className="font-medium">Perfil</span>
                 </button>
                 <button 
                   onClick={() => setActiveTab('categories')}
                   className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors whitespace-nowrap ${activeTab === 'categories' ? 'bg-white dark:bg-dark-900 text-primary-600 shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-dark-900/50'}`}
                 >
                    <Tag size={20} />
                    <span className="font-medium">Categorias</span>
                 </button>
                 <button 
                   onClick={() => setActiveTab('preferences')}
                   className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors whitespace-nowrap ${activeTab === 'preferences' ? 'bg-white dark:bg-dark-900 text-primary-600 shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-dark-900/50'}`}
                 >
                    <Palette size={20} />
                    <span className="font-medium">Preferências</span>
                 </button>
                 <button 
                   onClick={() => setActiveTab('integrations')}
                   className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors whitespace-nowrap ${activeTab === 'integrations' ? 'bg-white dark:bg-dark-900 text-primary-600 shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-dark-900/50'}`}
                 >
                    <Webhook size={20} />
                    <span className="font-medium">Integrações</span>
                 </button>
                 <button 
                   onClick={() => setActiveTab('security')}
                   className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors whitespace-nowrap ${activeTab === 'security' ? 'bg-white dark:bg-dark-900 text-primary-600 shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-dark-900/50'}`}
                 >
                    <Lock size={20} />
                    <span className="font-medium">Segurança</span>
                 </button>
              </nav>
           </div>

           {/* Content Area */}
           <div className="flex-1">
              {renderContent()}
           </div>
        </div>
      </div>

      {/* CATEGORY MODAL */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fadeIn">
           <div className="bg-white dark:bg-dark-900 w-full max-w-md rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              
              <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-white dark:bg-dark-900">
                 <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    {editingCatId ? 'Editar Categoria' : 'Nova Categoria'}
                 </h3>
                 <button onClick={() => setIsCatModalOpen(false)} className="text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
                    <X size={20} />
                 </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto custom-scrollbar space-y-6">
                 
                 {/* Preview */}
                 <div className="flex justify-center mb-4">
                    <div 
                      className="w-16 h-16 rounded-full flex items-center justify-center shadow-md transition-all duration-300"
                      style={{ backgroundColor: newCatColor }}
                    >
                       <SelectedIcon size={32} className="text-white" />
                    </div>
                 </div>

                 <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Nome da Categoria</label>
                    <input 
                       type="text" 
                       value={newCatName}
                       onChange={(e) => setNewCatName(e.target.value)}
                       placeholder="Ex: Assinaturas"
                       className="w-full px-4 py-2.5 bg-gray-50 dark:bg-dark-950 border border-gray-200 dark:border-gray-800 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-gray-900 dark:text-white"
                    />
                 </div>

                 <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Teto de Gastos Mensal (R$)</label>
                    <input 
                       type="number" 
                       step="0.01"
                       value={newCatBudget}
                       onChange={(e) => setNewCatBudget(e.target.value)}
                       placeholder="Ex: 500.00 (Opcional)"
                       className="w-full px-4 py-2.5 bg-gray-50 dark:bg-dark-950 border border-gray-200 dark:border-gray-800 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-gray-900 dark:text-white"
                    />
                    <p className="text-xs text-gray-500">Defina um limite para acompanhar seu orçamento nesta categoria.</p>
                 </div>

                 {/* Colors */}
                 <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Cor</label>
                    <div className="flex flex-wrap gap-3 items-center">
                       {/* Color Picker Native */}
                       <div className="relative w-10 h-10 rounded-full overflow-hidden shadow-sm ring-2 ring-gray-200 dark:ring-gray-700 cursor-pointer">
                          <input 
                             type="color" 
                             value={newCatColor}
                             onChange={(e) => setNewCatColor(e.target.value)}
                             className="absolute -top-2 -left-2 w-16 h-16 cursor-pointer p-0 border-0"
                          />
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                             <Edit2 size={14} className="text-white drop-shadow-md opacity-80" />
                          </div>
                       </div>
                       
                       <div className="w-px h-8 bg-gray-200 dark:bg-gray-700 mx-2"></div>

                       {COLORS.map(c => (
                          <button 
                            key={c}
                            onClick={() => setNewCatColor(c)}
                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform ${newCatColor === c ? 'scale-110 ring-2 ring-offset-2 ring-gray-400' : ''}`}
                            style={{ backgroundColor: c }}
                          >
                             {newCatColor === c && <Check size={14} className="text-white"/>}
                          </button>
                       ))}
                    </div>
                 </div>

                 {/* Icons */}
                 <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Ícone</label>
                    <div className="grid grid-cols-6 gap-2 bg-gray-50 dark:bg-dark-950 p-3 rounded-xl border border-gray-100 dark:border-gray-800">
                       {AVAILABLE_ICONS.map(iconName => {
                          const IconComp = ICON_MAP[iconName] || Tag;
                          const isSelected = newCatIcon === iconName;
                          return (
                             <button
                                key={iconName}
                                onClick={() => setNewCatIcon(iconName)}
                                className={`aspect-square rounded-lg flex items-center justify-center transition-all ${isSelected ? 'bg-primary-500 text-white shadow-md' : 'bg-white dark:bg-dark-900 text-gray-500 hover:bg-gray-200 dark:hover:bg-dark-800'}`}
                             >
                                <IconComp size={20} />
                             </button>
                          )
                       })}
                    </div>
                 </div>

              </div>

              {/* Footer */}
              <div className="p-6 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-dark-900 flex gap-3">
                 <button 
                   onClick={() => setIsCatModalOpen(false)}
                   className="flex-1 py-2.5 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-100 dark:hover:bg-dark-800 transition-colors"
                 >
                    Cancelar
                 </button>
                 <button 
                   onClick={handleSaveCategory}
                   className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-lg shadow-lg shadow-primary-500/20 transition-all flex items-center justify-center gap-2"
                 >
                    <Save size={18} />
                    Salvar
                 </button>
              </div>

           </div>
        </div>
      )}
    </div>
  );
};

export default Settings;