import React, { useState } from 'react';
import { StoreProvider } from './context/StoreContext';
import { ActiveTab } from './types';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { CommentsView } from './components/CommentsView';
import { OrdersView } from './components/OrdersView';
import { ProductsView } from './components/ProductsView';
import { ChannelsView } from './components/ChannelsView';
import { NewOrderModal, PrefillOrderData } from './components/NewOrderModal';
import { ToastContainer } from './components/ToastContainer';

const AppShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderPrefill, setOrderPrefill] = useState<PrefillOrderData | null>(
    null
  );

  const openNewOrder = (prefill: PrefillOrderData | null = null) => {
    setOrderPrefill(prefill);
    setOrderModalOpen(true);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setSearchQuery('');
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activeTab={activeTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenNewOrder={() => openNewOrder(null)}
          onSelectTab={setActiveTab}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView onNavigate={setActiveTab} />
          )}
          {activeTab === 'comments' && (
            <CommentsView
              searchQuery={searchQuery}
              onConvertToOrder={(prefill) => openNewOrder(prefill)}
            />
          )}
          {activeTab === 'orders' && (
            <OrdersView
              searchQuery={searchQuery}
              onOpenNewOrder={() => openNewOrder(null)}
            />
          )}
          {activeTab === 'products' && (
            <ProductsView searchQuery={searchQuery} />
          )}
          {activeTab === 'channels' && <ChannelsView />}
        </main>
      </div>

      <NewOrderModal
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        prefill={orderPrefill}
      />
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}

export default App;
