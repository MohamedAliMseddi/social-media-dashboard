import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  Product,
  CommentItem,
  Order,
  OrderStatus,
  PaymentStatus,
  CommentStatus,
  SocialChannel,
  Platform,
  ToastMessage,
} from '../types';
import {
  INITIAL_PRODUCTS,
  INITIAL_COMMENTS,
  INITIAL_ORDERS,
  INITIAL_CHANNELS,
} from '../data/seed';

const STORAGE_KEY = 'socialhub_commerce_v1';

interface PersistedState {
  products: Product[];
  comments: CommentItem[];
  orders: Order[];
  channels: SocialChannel[];
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        products: INITIAL_PRODUCTS,
        comments: INITIAL_COMMENTS,
        orders: INITIAL_ORDERS,
        channels: INITIAL_CHANNELS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      products: parsed.products?.length ? parsed.products : INITIAL_PRODUCTS,
      comments: parsed.comments?.length ? parsed.comments : INITIAL_COMMENTS,
      orders: parsed.orders?.length ? parsed.orders : INITIAL_ORDERS,
      channels: parsed.channels?.length ? parsed.channels : INITIAL_CHANNELS,
    };
  } catch {
    return {
      products: INITIAL_PRODUCTS,
      comments: INITIAL_COMMENTS,
      orders: INITIAL_ORDERS,
      channels: INITIAL_CHANNELS,
    };
  }
}

interface StoreContextValue {
  products: Product[];
  comments: CommentItem[];
  orders: Order[];
  channels: SocialChannel[];
  toasts: ToastMessage[];
  pushToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  // Comments
  replyToComment: (commentId: string, text: string) => void;
  updateCommentStatus: (commentId: string, status: CommentStatus) => void;
  simulateIncomingComment: () => void;
  // Orders
  addOrder: (order: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  updateOrderPayment: (orderId: string, paymentStatus: PaymentStatus) => void;
  updateOrderNote: (orderId: string, note: string) => void;
  deleteOrder: (orderId: string) => void;
  // Products
  addProduct: (product: Omit<Product, 'id' | 'viewsByPlatform' | 'rating'>) => void;
  updateProduct: (productId: string, updates: Partial<Product>) => void;
  adjustStock: (productId: string, delta: number) => void;
  deleteProduct: (productId: string) => void;
  // Channels
  toggleChannelConnection: (platform: Platform) => void;
  toggleChannelAutoReply: (platform: Platform) => void;
  updateChannelAutoReplyMessage: (platform: Platform, message: string) => void;
  syncChannel: (platform: Platform) => void;
  syncLiveInbox: () => Promise<number>;
  // Reset
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, type: ToastMessage['type'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const replyToComment = useCallback(
    (commentId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const target = state.comments.find((c) => c.id === commentId);
      setState((prev) => ({
        ...prev,
        comments: prev.comments.map((c) => {
          if (c.id !== commentId) return c;
          return {
            ...c,
            status: c.status === 'converti' ? 'converti' : 'repondu',
            replies: [
              ...c.replies,
              {
                id: `rep-${Date.now()}`,
                sender: 'merchant',
                text: trimmed,
                createdAt: new Date().toISOString(),
              },
            ],
          };
        }),
      }));

      // If this message came from a real Meta/WhatsApp webhook, forward the reply to the API
      if (target?.externalId && target.id.startsWith('meta-')) {
        fetch('/api/meta/reply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            platform: target.platform,
            externalId: target.externalId,
            message: trimmed,
          }),
        })
          .then(async (res) => {
            if (!res.ok) {
              const err = await res.json().catch(() => ({}));
              pushToast(
                err.error || 'Réponse enregistrée localement (API non configurée)',
                'warning'
              );
            } else {
              pushToast(`Réponse envoyée en direct sur ${target.platform}`);
            }
          })
          .catch(() => {
            pushToast('Réponse enregistrée localement', 'info');
          });
      } else {
        pushToast('Réponse envoyée avec succès');
      }
    },
    [pushToast, state.comments]
  );

  const updateCommentStatus = useCallback(
    (commentId: string, status: CommentStatus) => {
      setState((prev) => ({
        ...prev,
        comments: prev.comments.map((c) =>
          c.id === commentId ? { ...c, status } : c
        ),
      }));
      pushToast('Statut du commentaire mis à jour', 'info');
    },
    [pushToast]
  );

  const simulateIncomingComment = useCallback(() => {
    const samples: Array<{
      platform: Platform;
      type: 'commentaire' | 'message';
      author: string;
      handle: string;
      text: string;
      productId: string;
      postTitle: string;
      sentiment: CommentItem['sentiment'];
      status: CommentStatus;
    }> = [
      {
        platform: 'instagram',
        type: 'commentaire',
        author: 'Sonia Ben Mahmoud',
        handle: '@sonia.bm',
        text: 'Fama dispo le sérum vitamine C ? Combien avec livraison à Nabeul ?',
        productId: 'prod-1',
        postTitle: 'Reel : Routine matinale éclat ✨',
        sentiment: 'intention_achat',
        status: 'non_repondu',
      },
      {
        platform: 'tiktok',
        type: 'commentaire',
        author: 'Skander Gharbi',
        handle: '@skander.g',
        text: 'Incroyable la qualité des AirPulse Pro, je peux payer à la livraison ?',
        productId: 'prod-3',
        postTitle: 'TikTok : Test audio en studio 🎧',
        sentiment: 'intention_achat',
        status: 'non_repondu',
      },
      {
        platform: 'whatsapp',
        type: 'message',
        author: 'Emna Khelil',
        handle: '+216 51 203 498',
        text: 'Bonjour, je voudrais commander 1 sac bandoulière noir pour Ariana svp.',
        productId: 'prod-2',
        postTitle: 'Support WhatsApp Business',
        sentiment: 'intention_achat',
        status: 'non_repondu',
      },
      {
        platform: 'facebook',
        type: 'commentaire',
        author: 'Rami Mansour',
        handle: 'Rami Mansour',
        text: 'Super boutique ! Colis reçu en 24h à Sfax et très bien emballé.',
        productId: 'prod-5',
        postTitle: 'Post : Avis clients vérifiés',
        sentiment: 'positif',
        status: 'non_repondu',
      },
    ];
    const pick = samples[Math.floor(Math.random() * samples.length)];
    const newComment: CommentItem = {
      id: `cmt-${Date.now()}`,
      ...pick,
      createdAt: new Date().toISOString(),
      replies: [],
    };
    setState((prev) => ({
      ...prev,
      comments: [newComment, ...prev.comments],
    }));
    pushToast(`Nouveau message ${pick.platform} reçu de ${pick.author}`, 'info');
  }, [pushToast]);

  const addOrder = useCallback(
    (orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>): Order => {
      const nextNum = 2401 + state.orders.length + Math.floor(Math.random() * 5);
      const newOrder: Order = {
        ...orderData,
        id: `ord-${Date.now()}`,
        orderNumber: `CMD-${nextNum}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        products: prev.products.map((p) => {
          const orderedItem = orderData.items.find((i) => i.productId === p.id);
          if (!orderedItem) return p;
          return {
            ...p,
            stock: Math.max(0, p.stock - orderedItem.quantity),
          };
        }),
        comments: orderData.sourceCommentId
          ? prev.comments.map((c) =>
              c.id === orderData.sourceCommentId
                ? { ...c, status: 'converti' }
                : c
            )
          : prev.comments,
      }));
      pushToast(`Commande ${newOrder.orderNumber} créée`);
      return newOrder;
    },
    [state.orders.length, pushToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, status } : o
        ),
      }));
      pushToast('Statut de la commande mis à jour');
    },
    [pushToast]
  );

  const updateOrderPayment = useCallback(
    (orderId: string, paymentStatus: PaymentStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, paymentStatus } : o
        ),
      }));
      pushToast('Statut de paiement mis à jour');
    },
    [pushToast]
  );

  const updateOrderNote = useCallback((orderId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, note } : o)),
    }));
  }, []);

  const deleteOrder = useCallback(
    (orderId: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.filter((o) => o.id !== orderId),
      }));
      pushToast('Commande supprimée', 'warning');
    },
    [pushToast]
  );

  const addProduct = useCallback(
    (data: Omit<Product, 'id' | 'viewsByPlatform' | 'rating'>) => {
      const newProduct: Product = {
        ...data,
        id: `prod-${Date.now()}`,
        rating: 4.5,
        viewsByPlatform: {
          instagram: 0,
          facebook: 0,
          tiktok: 0,
          whatsapp: 0,
        },
      };
      setState((prev) => ({
        ...prev,
        products: [newProduct, ...prev.products],
      }));
      pushToast(`Produit « ${newProduct.name} » ajouté`);
    },
    [pushToast]
  );

  const updateProduct = useCallback(
    (productId: string, updates: Partial<Product>) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, ...updates } : p
        ),
      }));
      pushToast('Produit mis à jour');
    },
    [pushToast]
  );

  const adjustStock = useCallback((productId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, stock: Math.max(0, p.stock + delta) } : p
      ),
    }));
  }, []);

  const deleteProduct = useCallback(
    (productId: string) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== productId),
      }));
      pushToast('Produit supprimé', 'warning');
    },
    [pushToast]
  );

  const toggleChannelConnection = useCallback(
    (platform: Platform) => {
      setState((prev) => ({
        ...prev,
        channels: prev.channels.map((ch) =>
          ch.id === platform
            ? {
                ...ch,
                connected: !ch.connected,
                lastSync: new Date().toISOString(),
              }
            : ch
        ),
      }));
      pushToast('État de connexion mis à jour', 'info');
    },
    [pushToast]
  );

  const toggleChannelAutoReply = useCallback(
    (platform: Platform) => {
      setState((prev) => ({
        ...prev,
        channels: prev.channels.map((ch) =>
          ch.id === platform ? { ...ch, autoReply: !ch.autoReply } : ch
        ),
      }));
      pushToast('Règle de réponse automatique mise à jour', 'info');
    },
    [pushToast]
  );

  const updateChannelAutoReplyMessage = useCallback(
    (platform: Platform, message: string) => {
      setState((prev) => ({
        ...prev,
        channels: prev.channels.map((ch) =>
          ch.id === platform ? { ...ch, autoReplyMessage: message } : ch
        ),
      }));
      pushToast('Message automatique sauvegardé');
    },
    [pushToast]
  );

  const syncChannel = useCallback(
    (platform: Platform) => {
      setState((prev) => ({
        ...prev,
        channels: prev.channels.map((ch) =>
          ch.id === platform
            ? { ...ch, lastSync: new Date().toISOString() }
            : ch
        ),
      }));
      pushToast(`Synchronisation ${platform} terminée`);
    },
    [pushToast]
  );

  const syncLiveInbox = useCallback(async (): Promise<number> => {
    try {
      const res = await fetch('/api/inbox');
      if (!res.ok) return 0;
      const data = (await res.json()) as { items?: CommentItem[] };
      const incoming = Array.isArray(data.items) ? data.items : [];
      if (incoming.length === 0) return 0;

      let addedCount = 0;
      setState((prev) => {
        const known = new Set(prev.comments.map((c) => c.id));
        const fresh = incoming.filter((item) => !known.has(item.id));
        addedCount = fresh.length;
        if (fresh.length === 0) return prev;
        return {
          ...prev,
          comments: [...fresh, ...prev.comments],
        };
      });
      if (addedCount > 0) {
        pushToast(`${addedCount} nouveau(x) message(s) synchronisé(s) depuis Meta`, 'info');
      }
      return addedCount;
    } catch {
      return 0;
    }
  }, [pushToast]);

  useEffect(() => {
    syncLiveInbox();
  }, [syncLiveInbox]);

  const resetDemoData = useCallback(() => {
    const fresh: PersistedState = {
      products: INITIAL_PRODUCTS,
      comments: INITIAL_COMMENTS,
      orders: INITIAL_ORDERS,
      channels: INITIAL_CHANNELS,
    };
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    pushToast('Données de démonstration réinitialisées', 'info');
  }, [pushToast]);

  return (
    <StoreContext.Provider
      value={{
        products: state.products,
        comments: state.comments,
        orders: state.orders,
        channels: state.channels,
        toasts,
        pushToast,
        dismissToast,
        replyToComment,
        updateCommentStatus,
        simulateIncomingComment,
        addOrder,
        updateOrderStatus,
        updateOrderPayment,
        updateOrderNote,
        deleteOrder,
        addProduct,
        updateProduct,
        adjustStock,
        deleteProduct,
        toggleChannelConnection,
        toggleChannelAutoReply,
        updateChannelAutoReplyMessage,
        syncChannel,
        syncLiveInbox,
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
};
