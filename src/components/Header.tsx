import React from 'react';
import { Menu, Plus, BellRing, Search } from 'lucide-react';
import { ActiveTab } from '../types';
import { useStore } from '../context/StoreContext';

interface HeaderProps {
  activeTab: ActiveTab;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobileMenu: () => void;
  onOpenNewOrder: () => void;
  onSelectTab: (tab: ActiveTab) => void;
}

const TAB_TITLES: Record<ActiveTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Tableau de bord',
    subtitle: 'Vue globale de vos ventes, commentaires et réseaux sociaux',
  },
  comments: {
    title: 'Commentaires & Messages',
    subtitle: 'Répondez vite et convertissez vos commentaires en commandes',
  },
  orders: {
    title: 'Gestion des commandes',
    subtitle: 'Suivez les achats provenant de tous vos réseaux sociaux',
  },
  products: {
    title: 'Produits & Analyse',
    subtitle: 'Catalogue, stock, marges et performance par canal',
  },
  channels: {
    title: 'Réseaux sociaux',
    subtitle: 'Comptes connectés, synchronisation et réponses automatiques',
  },
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onOpenNewOrder,
  onSelectTab,
}) => {
  const { comments, simulateIncomingComment } = useStore();
  const urgentCount = comments.filter((c) => c.status === 'urgent').length;
  const info = TAB_TITLES[activeTab];

  return (
    <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Ouvrir le menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
            {info.title}
          </h1>
          <p className="text-xs text-slate-500 truncate hidden sm:block">
            {info.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="relative hidden md:block">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Rechercher..."
            className="pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-xl w-48 lg:w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
          />
        </div>

        <button
          onClick={() => {
            simulateIncomingComment();
            if (activeTab !== 'comments') onSelectTab('comments');
          }}
          className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-medium transition-colors"
          title="Simuler un nouveau commentaire entrant"
        >
          <BellRing className="w-4 h-4 text-slate-500" />
          <span className="hidden sm:inline">Simuler</span>
          {urgentCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
              {urgentCount}
            </span>
          )}
        </button>

        <button
          onClick={onOpenNewOrder}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Nouvelle commande</span>
          <span className="sm:hidden">Commande</span>
        </button>
      </div>
    </header>
  );
};
