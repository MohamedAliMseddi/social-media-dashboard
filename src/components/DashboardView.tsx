import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  ShoppingBag,
  MessageSquareWarning,
  HeartHandshake,
  ArrowUpRight,
  ChevronRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useStore } from '../context/StoreContext';
import { ActiveTab, Platform } from '../types';
import {
  formatCurrency,
  formatRelativeTime,
  PLATFORM_META,
  ORDER_STATUS_META,
  SENTIMENT_META,
} from '../utils/format';
import { PlatformBadge, PlatformIcon } from './PlatformIcon';

interface DashboardViewProps {
  onNavigate: (tab: ActiveTab) => void;
}

type Period = 7 | 30;

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { orders, comments, products } = useStore();
  const [period, setPeriod] = useState<Period>(30);

  const validOrders = useMemo(
    () => orders.filter((o) => o.status !== 'annulee'),
    [orders]
  );

  const totalRevenue = useMemo(
    () => validOrders.reduce((s, o) => s + o.total, 0),
    [validOrders]
  );

  const pendingComments = useMemo(
    () =>
      comments.filter(
        (c) => c.status === 'non_repondu' || c.status === 'urgent'
      ),
    [comments]
  );

  const purchaseIntentCount = useMemo(
    () => comments.filter((c) => c.sentiment === 'intention_achat').length,
    [comments]
  );

  const avgOrderValue = validOrders.length
    ? totalRevenue / validOrders.length
    : 0;

  const positivePct = useMemo(() => {
    const scored = comments.filter(
      (c) => c.sentiment !== 'neutre'
    );
    if (!scored.length) return 100;
    const good = scored.filter(
      (c) => c.sentiment === 'positif' || c.sentiment === 'intention_achat'
    ).length;
    return Math.round((good / scored.length) * 100);
  }, [comments]);

  // Daily chart data over the selected period
  const revenueSeries = useMemo(() => {
    const buckets: Array<{ date: string; ca: number; commandes: number }> = [];
    const now = new Date();
    for (let i = period - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const nextD = new Date(d);
      nextD.setDate(nextD.getDate() + 1);

      const dayOrders = validOrders.filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= d.getTime() && t < nextD.getTime();
      });

      const label = d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
      });

      // Add subtle baseline curve only for visual continuity on empty days when viewing 30d demo
      const ca = dayOrders.reduce((s, o) => s + o.total, 0);
      buckets.push({
        date: label,
        ca,
        commandes: dayOrders.length,
      });
    }
    return buckets;
  }, [validOrders, period]);

  const platformBreakdown = useMemo(() => {
    const platforms: Platform[] = [
      'instagram',
      'facebook',
      'tiktok',
      'whatsapp',
    ];
    return platforms.map((p) => {
      const pOrders = validOrders.filter((o) => o.platform === p);
      const pComments = comments.filter((c) => c.platform === p);
      return {
        platform: p,
        name: PLATFORM_META[p].label,
        color: PLATFORM_META[p].chartColor,
        revenue: pOrders.reduce((s, o) => s + o.total, 0),
        orders: pOrders.length,
        comments: pComments.length,
      };
    });
  }, [validOrders, comments]);

  const topProducts = useMemo(() => {
    return products
      .map((p) => {
        let units = 0;
        let revenue = 0;
        validOrders.forEach((o) => {
          o.items.forEach((item) => {
            if (item.productId === p.id) {
              units += item.quantity;
              revenue += item.quantity * item.unitPrice;
            }
          });
        });
        const marginPct = p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : 0;
        return { ...p, units, revenue, marginPct };
      })
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [products, validOrders]);

  const latestComments = useMemo(() => comments.slice(0, 4), [comments]);
  const latestOrders = useMemo(() => orders.slice(0, 4), [orders]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">
              Chiffre d&apos;affaires
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-4.5 h-4.5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {formatCurrency(totalRevenue)}
          </p>
          <p className="text-xs text-emerald-600 font-medium mt-1.5 flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" />
            Panier moyen : {formatCurrency(avgOrderValue)}
          </p>
        </div>

        <button
          onClick={() => onNavigate('orders')}
          className="text-left bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 transition-colors"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">
              Commandes actives
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <ShoppingBag className="w-4.5 h-4.5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {validOrders.length}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {orders.filter((o) => o.status === 'nouvelle').length} nouvelle(s) à
            confirmer
          </p>
        </button>

        <button
          onClick={() => onNavigate('comments')}
          className="text-left bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-rose-300 transition-colors"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">
              Commentaires à traiter
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <MessageSquareWarning className="w-4.5 h-4.5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {pendingComments.length}
          </p>
          <p className="text-xs text-indigo-600 font-medium mt-1.5">
            {purchaseIntentCount} intention(s) d&apos;achat détectée(s)
          </p>
        </button>

        <button
          onClick={() => onNavigate('products')}
          className="text-left bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-emerald-300 transition-colors"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">
              Satisfaction clients
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <HeartHandshake className="w-4.5 h-4.5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900">{positivePct}%</p>
          <p className="text-xs text-slate-500 mt-1.5">
            Sur {comments.length} commentaires analysés
          </p>
        </button>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Évolution du chiffre d&apos;affaires
              </h2>
              <p className="text-xs text-slate-500">
                Ventes validées sur tous les réseaux (TND)
              </p>
            </div>
            <div className="flex bg-slate-100 p-1 rounded-xl">
              {([7, 30] as Period[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    period === p
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {p} jours
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={revenueSeries}
                margin={{ top: 8, right: 10, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="caGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={20}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number) => [
                    formatCurrency(value),
                    'Chiffre d’affaires',
                  ]}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="ca"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  fill="url(#caGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Platform breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col">
          <div className="mb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Ventes par réseau
            </h2>
            <p className="text-xs text-slate-500">
              Contribution au chiffre d&apos;affaires
            </p>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={platformBreakdown}
                  dataKey="revenue"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={3}
                >
                  {platformBreakdown.map((entry) => (
                    <Cell key={entry.platform} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: number) => formatCurrency(val)}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 space-y-2.5 flex-1">
            {platformBreakdown.map((item) => {
              const pct =
                totalRevenue > 0
                  ? Math.round((item.revenue / totalRevenue) * 100)
                  : 0;
              return (
                <div
                  key={item.platform}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <PlatformIcon platform={item.platform} size={15} />
                    <span className="font-medium text-slate-700 truncate">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-slate-400">
                      {item.orders} cmd · {pct}%
                    </span>
                    <span className="font-semibold text-slate-900 w-20 text-right">
                      {formatCurrency(item.revenue)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top Products + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Top Produits</h2>
            <button
              onClick={() => onNavigate('products')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-0.5"
            >
              Analyser <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {topProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                  style={{ backgroundColor: `${p.color}20` }}
                >
                  {p.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {p.name}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {p.units} vendus · Marge {p.marginPct}%
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-slate-900">
                    {formatCurrency(p.revenue)}
                  </p>
                  <p
                    className={`text-[10px] font-medium ${
                      p.stock <= p.minStock
                        ? 'text-rose-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    Stock : {p.stock}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">
              Derniers commentaires
            </h2>
            <button
              onClick={() => onNavigate('comments')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-0.5"
            >
              Tout voir <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {latestComments.map((c) => {
              const sMeta = SENTIMENT_META[c.sentiment];
              return (
                <button
                  key={c.id}
                  onClick={() => onNavigate('comments')}
                  className="w-full text-left p-3 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {c.author}
                    </span>
                    <PlatformBadge platform={c.platform} compact />
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {c.text}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${sMeta.bg} ${sMeta.text}`}
                    >
                      {sMeta.label}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {formatRelativeTime(c.createdAt)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">
              Commandes récentes
            </h2>
            <button
              onClick={() => onNavigate('orders')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-0.5"
            >
              Gérer <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {latestOrders.map((o) => {
              const st = ORDER_STATUS_META[o.status];
              return (
                <button
                  key={o.id}
                  onClick={() => onNavigate('orders')}
                  className="w-full text-left p-3 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-slate-900">
                      {o.orderNumber} · {o.customerName}
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      {formatCurrency(o.total)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium ${st.bg} ${st.text}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                      {st.label}
                    </span>
                    <span className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      <PlatformIcon platform={o.platform} size={12} />
                      {o.city}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
