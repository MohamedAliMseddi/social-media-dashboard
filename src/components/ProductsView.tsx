import React, { useMemo, useState } from 'react';
import {
  Plus,
  Minus,
  BarChart3,
  Package,
  AlertTriangle,
  Star,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useStore } from '../context/StoreContext';
import { Platform, Product } from '../types';
import {
  formatCurrency,
  formatNumber,
  PLATFORM_META,
  SENTIMENT_META,
} from '../utils/format';
import { PlatformIcon } from './PlatformIcon';

interface ProductsViewProps {
  searchQuery: string;
}

const CATEGORIES = ['Skincare', 'Mode', 'Tech', 'Maison', 'Beauté', 'Autre'];
const EMOJI_CHOICES = ['✨', '👜', '🎧', '🌅', '⌚', '🌿', '🧴', '👟', '📱', '🎁'];

export const ProductsView: React.FC<ProductsViewProps> = ({ searchQuery }) => {
  const {
    products,
    orders,
    comments,
    addProduct,
    updateProduct,
    adjustStock,
    deleteProduct,
  } = useStore();

  const [subTab, setSubTab] = useState<'analytics' | 'catalog'>('analytics');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('Skincare');
  const [price, setPrice] = useState('79');
  const [cost, setCost] = useState('35');
  const [stock, setStock] = useState('20');
  const [minStock, setMinStock] = useState('10');
  const [emoji, setEmoji] = useState('✨');
  const [description, setDescription] = useState('');

  const validOrders = useMemo(
    () => orders.filter((o) => o.status !== 'annulee'),
    [orders]
  );

  const enrichedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .map((p) => {
        let units = 0;
        let revenue = 0;
        const ordersByPlatform: Record<Platform, number> = {
          instagram: 0,
          facebook: 0,
          tiktok: 0,
          whatsapp: 0,
        };

        validOrders.forEach((o) => {
          o.items.forEach((item) => {
            if (item.productId === p.id) {
              units += item.quantity;
              revenue += item.quantity * item.unitPrice;
              ordersByPlatform[o.platform] += item.quantity;
            }
          });
        });

        const totalCost = units * p.cost;
        const profit = revenue - totalCost;
        const marginPct =
          p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : 0;

        const pComments = comments.filter((c) => c.productId === p.id);
        const positive = pComments.filter(
          (c) => c.sentiment === 'positif'
        ).length;
        const intent = pComments.filter(
          (c) => c.sentiment === 'intention_achat'
        ).length;
        const negative = pComments.filter(
          (c) => c.sentiment === 'negatif'
        ).length;
        const neutral = pComments.filter(
          (c) => c.sentiment === 'neutre'
        ).length;

        const totalViews = Object.values(p.viewsByPlatform).reduce(
          (a, b) => a + b,
          0
        );

        return {
          ...p,
          units,
          revenue,
          profit,
          marginPct,
          ordersByPlatform,
          comments: pComments,
          positive,
          intent,
          negative,
          neutral,
          totalViews,
        };
      })
      .filter((p) => {
        if (categoryFilter !== 'all' && p.category !== categoryFilter)
          return false;
        if (q) {
          const hay = `${p.name} ${p.sku} ${p.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [products, validOrders, comments, categoryFilter, searchQuery]);

  const totalCatalogValue = useMemo(
    () => products.reduce((s, p) => s + p.stock * p.price, 0),
    [products]
  );

  const avgMargin = useMemo(() => {
    if (!products.length) return 0;
    const sum = products.reduce(
      (s, p) => s + (p.price > 0 ? ((p.price - p.cost) / p.price) * 100 : 0),
      0
    );
    return Math.round(sum / products.length);
  }, [products]);

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= p.minStock),
    [products]
  );

  const revenueChartData = useMemo(
    () =>
      enrichedProducts
        .slice()
        .sort((a, b) => b.revenue - a.revenue)
        .map((p) => ({
          name: p.name.length > 18 ? `${p.name.slice(0, 18)}…` : p.name,
          Revenu: p.revenue,
          Bénéfice: p.profit,
        })),
    [enrichedProducts]
  );

  const sentimentChartData = useMemo(
    () =>
      enrichedProducts.map((p) => ({
        name: p.name.length > 14 ? `${p.name.slice(0, 14)}…` : p.name,
        Positif: p.positive,
        "Intention d'achat": p.intent,
        Neutre: p.neutral,
        Négatif: p.negative,
      })),
    [enrichedProducts]
  );

  const openCreateModal = () => {
    setEditingProduct(null);
    setName('');
    setSku(`SKU-${Math.floor(100 + Math.random() * 900)}`);
    setCategory('Skincare');
    setPrice('79');
    setCost('35');
    setStock('20');
    setMinStock('10');
    setEmoji('✨');
    setDescription('');
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setSku(p.sku);
    setCategory(p.category);
    setPrice(String(p.price));
    setCost(String(p.cost));
    setStock(String(p.stock));
    setMinStock(String(p.minStock));
    setEmoji(p.emoji);
    setDescription(p.description);
    setModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      sku: sku.trim() || 'SKU-000',
      category,
      price: Math.max(0, parseFloat(price) || 0),
      cost: Math.max(0, parseFloat(cost) || 0),
      stock: Math.max(0, parseInt(stock, 10) || 0),
      minStock: Math.max(0, parseInt(minStock, 10) || 0),
      emoji,
      color: editingProduct?.color || '#4F46E5',
      description: description.trim(),
      active: true,
    };
    if (editingProduct) {
      updateProduct(editingProduct.id, payload);
    } else {
      addProduct(payload);
    }
    setModalOpen(false);
  };

  const inspectedProduct = selectedProductId
    ? enrichedProducts.find((p) => p.id === selectedProductId) || null
    : null;

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Total produits</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {products.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Marge brute moy.</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            {avgMargin}%
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Valeur du stock</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {formatCurrency(totalCatalogValue)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs text-slate-500 font-medium">Alertes stock</p>
          <p
            className={`text-2xl font-bold mt-1 flex items-center gap-2 ${
              lowStockProducts.length > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {lowStockProducts.length}
            {lowStockProducts.length > 0 && (
              <AlertTriangle className="w-5 h-5" />
            )}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setSubTab('analytics')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              subTab === 'analytics'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Analyse performance
          </button>
          <button
            onClick={() => setSubTab('catalog')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              subTab === 'catalog'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            Catalogue & stock
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-xl bg-white"
          >
            <option value="all">Toutes catégories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            Nouveau produit
          </button>
        </div>
      </div>

      {/* Analytics view */}
      {subTab === 'analytics' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              Chiffre d&apos;affaires vs Bénéfice par produit
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Calculé à partir de vos commandes actives et du coût d&apos;achat
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={revenueChartData}
                  margin={{ top: 8, right: 8, left: -12, bottom: 20 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    angle={-15}
                    textAnchor="end"
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: number) => formatCurrency(val)}
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #E2E8F0',
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
                  <Bar
                    dataKey="Revenu"
                    fill="#4F46E5"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="Bénéfice"
                    fill="#10B981"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              Analyse des commentaires par produit
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Sentiment des retours clients sur Instagram, Facebook, TikTok &
              WhatsApp
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={sentimentChartData}
                  margin={{ top: 8, right: 8, left: -20, bottom: 20 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    angle={-15}
                    textAnchor="end"
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #E2E8F0',
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 12 }} />
                  <Bar dataKey="Positif" stackId="a" fill="#10B981" />
                  <Bar dataKey="Intention d'achat" stackId="a" fill="#4F46E5" />
                  <Bar dataKey="Neutre" stackId="a" fill="#CBD5E1" />
                  <Bar
                    dataKey="Négatif"
                    stackId="a"
                    fill="#F43F5E"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Product cards / table */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {enrichedProducts.map((p) => {
          const isLow = p.stock <= p.minStock;
          return (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col hover:border-indigo-200 transition-colors"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
                    style={{ backgroundColor: `${p.color}20` }}
                  >
                    {p.emoji}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {p.name}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {p.sku} · {p.category}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-semibold shrink-0">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {p.rating.toFixed(1)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-xl p-2.5 mb-3">
                <div>
                  <p className="text-[10px] text-slate-500">Prix</p>
                  <p className="text-xs font-bold text-slate-900">
                    {formatCurrency(p.price)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500">Marge</p>
                  <p className="text-xs font-bold text-emerald-600">
                    {p.marginPct}%
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500">Vendus</p>
                  <p className="text-xs font-bold text-indigo-600">
                    {p.units}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs mb-3">
                <span className="text-slate-500">
                  Revenu :{' '}
                  <strong className="text-slate-900">
                    {formatCurrency(p.revenue)}
                  </strong>
                </span>
                <span className="text-slate-500">
                  Vues : <strong>{formatNumber(p.totalViews)}</strong>
                </span>
              </div>

              {/* Stock adjuster */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-auto">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-semibold ${
                      isLow ? 'text-rose-600' : 'text-slate-700'
                    }`}
                  >
                    Stock : {p.stock}
                  </span>
                  <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                    <button
                      onClick={() => adjustStock(p.id, -1)}
                      className="p-1 hover:bg-slate-100 text-slate-600"
                      title="Retirer 1"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => adjustStock(p.id, 1)}
                      className="p-1 hover:bg-slate-100 text-slate-600 border-l border-slate-200"
                      title="Ajouter 1"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setSelectedProductId(p.id)}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-semibold"
                  >
                    Analyser
                  </button>
                  <button
                    onClick={() => openEditModal(p)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    title="Modifier"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteProduct(p.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Supprimer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Product Detail Drawer */}
      {inspectedProduct && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={() => setSelectedProductId(null)}
          />
          <div className="relative bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-2xl">{inspectedProduct.emoji}</span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {inspectedProduct.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {inspectedProduct.sku} · {inspectedProduct.category}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedProductId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <p className="text-xs text-slate-600 leading-relaxed">
                {inspectedProduct.description}
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-[11px] text-slate-500">Chiffre d&apos;affaires</p>
                  <p className="text-base font-bold text-slate-900">
                    {formatCurrency(inspectedProduct.revenue)}
                  </p>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  <p className="text-[11px] text-emerald-700">Bénéfice brut</p>
                  <p className="text-base font-bold text-emerald-700">
                    {formatCurrency(inspectedProduct.profit)}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-900 mb-2.5">
                  Performance par réseau social
                </h4>
                <div className="space-y-2">
                  {(
                    [
                      'instagram',
                      'facebook',
                      'tiktok',
                      'whatsapp',
                    ] as Platform[]
                  ).map((pl) => (
                    <div
                      key={pl}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 text-xs"
                    >
                      <span className="flex items-center gap-2 font-medium text-slate-700">
                        <PlatformIcon platform={pl} size={15} />
                        {PLATFORM_META[pl].label}
                      </span>
                      <div className="flex items-center gap-3 text-[11px]">
                        <span className="text-slate-400">
                          {formatNumber(inspectedProduct.viewsByPlatform[pl])}{' '}
                          vues
                        </span>
                        <span className="font-bold text-slate-900">
                          {inspectedProduct.ordersByPlatform[pl]} vendus
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-900 mb-2.5">
                  Commentaires associés ({inspectedProduct.comments.length})
                </h4>
                {inspectedProduct.comments.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Aucun commentaire lié à ce produit pour le moment.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {inspectedProduct.comments.map((c) => {
                      const sm = SENTIMENT_META[c.sentiment];
                      return (
                        <div
                          key={c.id}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-slate-900">
                              {c.author}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${sm.bg} ${sm.text}`}
                            >
                              {sm.label}
                            </span>
                          </div>
                          <p className="text-slate-600">{c.text}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                {editingProduct ? 'Modifier le produit' : 'Nouveau produit'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Icône
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {EMOJI_CHOICES.map((em) => (
                    <button
                      type="button"
                      key={em}
                      onClick={() => setEmoji(em)}
                      className={`w-9 h-9 rounded-xl text-lg border transition-colors ${
                        emoji === em
                          ? 'border-indigo-500 bg-indigo-50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nom du produit *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    SKU
                  </label>
                  <input
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Catégorie
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Prix de vente (TND)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Coût d&apos;achat (TND)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Stock actuel
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Seuil d&apos;alerte
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
