import React from 'react';
import {
  LayoutDashboard,
  MessageSquareText,
  ShoppingBag,
  PackageSearch,
  Share2,
  X,
  Store,
} from 'lucide-react';
import { ActiveTab } from '../types';
import { useStore } from '../context/StoreContext';
import { PlatformIcon } from './PlatformIcon';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
}) => {
  const { comments, orders, channels, products } = useStore();

  const unreadComments = comments.filter(
    (c) => c.status === 'non_repondu' || c.status === 'urgent'
  ).length;
  const newOrders = orders.filter((o) => o.status === 'nouvelle').length;
  const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ElementType;
    badge?: number;
    badgeColor?: string;
  }> = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    {
      id: 'comments',
      label: 'Commentaires & DM',
      icon: MessageSquareText,
      badge: unreadComments || undefined,
      badgeColor: 'bg-rose-500 text-white',
    },
    {
      id: 'orders',
      label: 'Commandes',
      icon: ShoppingBag,
      badge: newOrders || undefined,
      badgeColor: 'bg-indigo-600 text-white',
    },
    {
      id: 'products',
      label: 'Produits & Analyse',
      icon: PackageSearch,
      badge: lowStockCount || undefined,
      badgeColor: 'bg-amber-500 text-white',
    },
    { id: 'channels', label: 'Réseaux sociaux', icon: Share2 },
  ];

  const handleClick = (id: ActiveTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-64">
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm">
            <Store className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-slate-900 leading-none text-[15px]">
              SocialHub
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Maison Azur</p>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Fermer le menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Navigation
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleClick(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] shrink-0 ${
                  isActive ? 'text-indigo-600' : 'text-slate-400'
                }`}
              />
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-full ${item.badgeColor}`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-5">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Canaux actifs
          </p>
          <div className="space-y-1.5 px-2">
            {channels.map((ch) => (
              <button
                key={ch.id}
                onClick={() => handleClick('channels')}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <span className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <PlatformIcon platform={ch.id} size={15} />
                  {ch.id.charAt(0).toUpperCase() + ch.id.slice(1)}
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    ch.connected ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                  title={ch.connected ? 'Connecté' : 'Déconnecté'}
                />
              </button>
            ))}
          </div>
        </div>
      </nav>

      <div className="p-3 border-t border-slate-200 shrink-0">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold text-slate-800">Mode Démo</span>
            <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 font-medium text-[10px]">
              Local
            </span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Vos modifications sont sauvegardées automatiquement dans votre
            navigateur.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-50 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
