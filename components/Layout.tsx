

import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  CreditCard, 
  Wallet, 
  PieChart, 
  PiggyBank, 
  LogOut, 
  Menu, 
  X,
  Bell,
  Search,
  Plus,
  Settings,
  Sun,
  Moon,
  Zap,
  Check,
  ChevronLeft,
  ChevronRight,
  Calculator,
  TrendingUp // Added TrendingUp for Revenue
} from 'lucide-react';
import { supabase } from '../services/supabase';
import { AppNotification } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  toggleTheme: () => void;
  isDark: boolean;
  onOpenTransactionModal: () => void;
  notifications: AppNotification[];
  onClearNotifications: () => void;
  userName?: string | null;
  userAvatar?: string | null;
}

// Monexia Logo Component
const MonexiaLogo = ({ className = "w-8 h-8" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" className="fill-primary-500" />
    <path d="M12 28V16L20 22L28 16V28" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="20" cy="12" r="2" fill="white" />
  </svg>
);

const Layout: React.FC<LayoutProps> = ({ 
  children, 
  activeTab, 
  setActiveTab, 
  toggleTheme, 
  isDark, 
  onOpenTransactionModal,
  notifications = [],
  onClearNotifications,
  userName,
  userAvatar
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    } else {
      window.location.reload();
    }
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'accounts', label: 'Contas', icon: Wallet },
    { id: 'transactions', label: 'Transações', icon: PieChart },
    { id: 'cards', label: 'Cartões', icon: CreditCard },
    { id: 'recurring', label: 'Contas Fixas', icon: Zap },
    { id: 'recurring-incomes', label: 'Rendas Fixas', icon: TrendingUp }, // New Item
    { id: 'budgets', label: 'Orçamentos', icon: Calculator },
    { id: 'savings', label: 'Metas', icon: PiggyBank },
  ];

  const secondaryItems = [
     { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  const unreadCount = notifications.filter(n => !n.read).length;

  const userInitials = userName 
    ? userName.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
    : 'US';

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-dark-950 overflow-hidden font-sans">
      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30 bg-white dark:bg-dark-900 border-r border-gray-200 dark:border-gray-800 transform transition-all duration-300 ease-in-out flex flex-col
        ${isMobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'}
        ${isSidebarCollapsed ? 'lg:w-20' : 'lg:w-64'}
      `}>
        {/* Header da Sidebar */}
        <div className={`flex items-center h-20 border-b border-gray-100 dark:border-gray-800 relative ${isSidebarCollapsed ? 'justify-center px-0' : 'px-6 space-x-3'}`}>
          <MonexiaLogo className="shrink-0 w-8 h-8" />
          
          <div className={`flex flex-col overflow-hidden transition-all duration-300 ${isSidebarCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>
            <span className="text-xl font-bold tracking-tight text-gray-900 dark:text-white leading-none whitespace-nowrap">Monexia</span>
            <span className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 whitespace-nowrap">Gestão Financeira</span>
          </div>

          {/* Botão Fechar Mobile */}
          <button onClick={() => setIsMobileMenuOpen(false)} className="lg:hidden ml-auto text-gray-500">
            <X size={24} />
          </button>

          {/* Botão Collapse Desktop */}
          <button 
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-white dark:bg-dark-900 border border-gray-200 dark:border-gray-800 rounded-full items-center justify-center text-gray-400 hover:text-primary-500 shadow-sm z-50 transition-colors"
          >
            {isSidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>

        {/* Menu Items */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto overflow-x-hidden custom-scrollbar">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`
                  w-full flex items-center rounded-lg transition-all duration-200 group relative
                  ${isSidebarCollapsed ? 'justify-center py-3 px-2' : 'space-x-3 px-4 py-3'}
                  ${isActive 
                    ? 'bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400 font-medium' 
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-gray-200'}
                `}
                title={isSidebarCollapsed ? item.label : ''}
              >
                <Icon size={20} className={`shrink-0 ${isActive ? 'text-primary-600 dark:text-primary-400' : 'text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300'}`} />
                
                <span className={`whitespace-nowrap transition-all duration-300 ${isSidebarCollapsed ? 'w-0 opacity-0 hidden' : 'w-auto opacity-100'}`}>
                  {item.label}
                </span>

                {(item as any).highlight && !isSidebarCollapsed && (
                  <span className="ml-auto text-[10px] bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                    Novo
                  </span>
                )}
                {(item as any).highlight && isSidebarCollapsed && (
                   <span className="absolute top-2 right-2 w-2 h-2 bg-primary-500 rounded-full"></span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer Items */}
        <div className="p-3 border-t border-gray-100 dark:border-gray-800 space-y-1">
          {secondaryItems.map((item) => {
             const isActive = activeTab === item.id;
             return (
              <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`
                    w-full flex items-center rounded-lg transition-all duration-200 group
                    ${isSidebarCollapsed ? 'justify-center py-3 px-2' : 'space-x-3 px-4 py-3'}
                    ${isActive 
                      ? 'bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400 font-medium' 
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-gray-200'}
                  `}
                  title={isSidebarCollapsed ? item.label : ''}
                >
                  <item.icon size={20} className={`shrink-0 ${isActive ? 'text-primary-600 dark:text-primary-400' : 'text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300'}`} />
                  <span className={`whitespace-nowrap transition-all duration-300 ${isSidebarCollapsed ? 'w-0 opacity-0 hidden' : 'w-auto opacity-100'}`}>
                    {item.label}
                  </span>
                </button>
             );
          })}
          <button 
            onClick={handleLogout}
            className={`
               w-full flex items-center text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg transition-colors group
               ${isSidebarCollapsed ? 'justify-center py-3 px-2' : 'space-x-3 px-4 py-3'}
            `}
            title={isSidebarCollapsed ? 'Sair' : ''}
          >
            <LogOut size={20} className="shrink-0 group-hover:text-red-600" />
            <span className={`whitespace-nowrap font-medium transition-all duration-300 ${isSidebarCollapsed ? 'w-0 opacity-0 hidden' : 'w-auto opacity-100'}`}>
               Sair
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Header */}
        <header className="h-20 bg-white dark:bg-dark-950 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-4 lg:px-8 z-10">
          <div className="flex items-center flex-1">
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 text-gray-600 dark:text-gray-300 mr-4"
            >
              <Menu size={24} />
            </button>
            
            <div className="flex-1"></div>
          </div>
          
          <div className="flex items-center space-x-4">
            <button 
              onClick={toggleTheme}
              className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            
            {/* Notification Bell */}
            <div className="relative">
               <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className={`p-2 relative text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors ${showNotifications ? 'bg-gray-100 dark:bg-gray-800' : ''}`}
               >
                 <Bell size={20} />
                 {unreadCount > 0 && (
                   <span className="absolute top-1.5 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-dark-950 animate-pulse"></span>
                 )}
               </button>
               
               {/* Dropdown */}
               {showNotifications && (
                 <>
                   <div className="fixed inset-0 z-30" onClick={() => setShowNotifications(false)}></div>
                   <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-dark-900 rounded-xl shadow-2xl border border-gray-100 dark:border-gray-800 z-40 overflow-hidden animate-fadeIn">
                      <div className="p-3 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center">
                         <h4 className="text-sm font-bold text-gray-900 dark:text-white">Notificações</h4>
                         {notifications.length > 0 && (
                            <button onClick={onClearNotifications} className="text-xs text-primary-500 hover:text-primary-600 font-medium">
                               Limpar tudo
                            </button>
                         )}
                      </div>
                      <div className="max-h-80 overflow-y-auto custom-scrollbar">
                         {notifications.length > 0 ? (
                            notifications.map(notif => (
                               <div key={notif.id} className="p-3 border-b border-gray-50 dark:border-gray-800 last:border-0 hover:bg-gray-50 dark:hover:bg-dark-800 transition-colors">
                                  <div className="flex items-start gap-3">
                                     <div className={`p-2 rounded-lg shrink-0 ${
                                        notif.type === 'bill' ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/20' : 
                                        notif.type === 'card' ? 'bg-red-100 text-red-600 dark:bg-red-900/20' : 
                                        'bg-gray-100 text-gray-600 dark:bg-gray-800'
                                     }`}>
                                        {notif.type === 'bill' ? <Zap size={16} /> : notif.type === 'card' ? <CreditCard size={16} /> : <Bell size={16} />}
                                     </div>
                                     <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-900 dark:text-white leading-tight mb-1">{notif.title}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{notif.message}</p>
                                        <p className="text-[10px] text-gray-400 mt-1">{new Date(notif.date).toLocaleDateString('pt-BR')}</p>
                                     </div>
                                  </div>
                               </div>
                            ))
                         ) : (
                            <div className="p-8 text-center text-gray-500">
                               <Bell size={24} className="mx-auto mb-2 opacity-20" />
                               <p className="text-sm">Nenhuma notificação</p>
                            </div>
                         )}
                      </div>
                   </div>
                 </>
               )}
            </div>

            <button 
              onClick={onOpenTransactionModal}
              className="hidden sm:flex items-center space-x-2 bg-primary-500 hover:bg-primary-600 text-white px-4 py-2.5 rounded-lg transition-colors font-medium text-sm shadow-lg shadow-primary-500/20"
            >
              <Plus size={18} />
              <span>Nova Transação</span>
            </button>

            <button 
              onClick={() => setActiveTab('settings')}
              className="w-10 h-10 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center text-yellow-700 dark:text-yellow-500 font-bold border-2 border-white dark:border-dark-800 shadow-sm cursor-pointer overflow-hidden transition-transform hover:scale-105"
              title="Perfil e Configurações"
            >
              {userAvatar ? (
                <img src={userAvatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                userInitials
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Area - AUMENTADO O PADDING AQUI */}
        <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-dark-950 p-6 lg:p-10 custom-scrollbar">
           {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;