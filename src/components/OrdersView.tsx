import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  Trash2,
  X,
  MapPin,
  Phone,
  Plus,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Order, OrderStatus, PaymentStatus, Platform } from '../types';
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  formatCurrency,
  formatDateShort,
} from '../utils/format';
import { PlatformBadge } from './PlatformIcon';

interface OrdersViewProps {
  searchQuery: string;
  onOpenNewOrder: () => void;
}

const ALL_STATUSES: OrderStatus[] = [
  'nouvelle',
  'confirmee',
  'preparation',
  'expediee',
  'livree',
  'annulee',
];

export const OrdersView: React.FC<OrdersViewProps> = ({
  searchQuery,
  onOpenNewOrder,
}) => {
  const {
    orders,
    updateOrderStatus,
    updateOrderPayment,
    updateOrderNote,
    deleteOrder,
    pushToast,
  } = useStore();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [platformFilter, setPlatformFilter] = useState<Platform | 'all'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (platformFilter !== 'all' && o.platform !== platformFilter)
        return false;
      if (q) {
        const itemsText = o.items.map((i) => i.productName).join(' ');
        const hay = `${o.orderNumber} ${o.customerName} ${o.phone} ${o.city} ${itemsText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, platformFilter, searchQuery]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length };
    ALL_STATUSES.forEach((s) => {
      map[s] = orders.filter((o) => o.status === s).length;
    });
    return map;
  }, [orders]);

  const totalFilteredCA = useMemo(
    () =>
      filteredOrders
        .filter((o) => o.status !== 'annulee')
        .reduce((s, o) => s + o.total, 0),
    [filteredOrders]
  );

  const handleExportCSV = () => {
    const header = [
      'Numero',
      'Client',
      'Telephone',
      'Ville',
      'Canal',
      'Articles',
      'Total (TND)',
      'Statut',
      'Paiement',
      'Date',
    ];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      o.customerName,
      o.phone,
      o.city,
      o.platform,
      o.items.map((i) => `${i.quantity}x ${i.productName}`).join(' | '),
      o.total.toString(),
      ORDER_STATUS_META[o.status].label,
      PAYMENT_STATUS_META[o.paymentStatus].label,
      formatDateShort(o.createdAt),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `commandes-socialhub-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(`${filteredOrders.length} commande(s) exportée(s) en CSV`);
  };

  // Sync selectedOrder with latest store state
  const activeOrder = selectedOrder
    ? orders.find((o) => o.id === selectedOrder.id) || null
    : null;

  return (
    <div className="space-y-4">
      {/* Summary & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                statusFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Toutes ({counts.all})
            </button>
            {ALL_STATUSES.map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                  statusFilter === st
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {ORDER_STATUS_META[st].label} ({counts[st] || 0})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={platformFilter}
              onChange={(e) =>
                setPlatformFilter(e.target.value as Platform | 'all')
              }
              className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-xl bg-white"
            >
              <option value="all">Tous les canaux</option>
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook</option>
              <option value="tiktok">TikTok</option>
              <option value="whatsapp">WhatsApp</option>
            </select>
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              onClick={onOpenNewOrder}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              Ajouter
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <span>{filteredOrders.length} commande(s) affichée(s)</span>
          <span>
            Volume valide :{' '}
            <strong className="text-slate-900">
              {formatCurrency(totalFilteredCA)}
            </strong>
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Commande</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Canal</th>
                <th className="py-3 px-4">Produits</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Statut</th>
                <th className="py-3 px-4">Paiement</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-sm text-slate-400"
                  >
                    Aucune commande trouvée.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const st = ORDER_STATUS_META[order.status];
                  const pay = PAYMENT_STATUS_META[order.paymentStatus];
                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900 text-xs">
                          {order.orderNumber}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {formatDateShort(order.createdAt)}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900 text-xs">
                          {order.customerName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {order.city} · {order.phone}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <PlatformBadge platform={order.platform} compact />
                      </td>
                      <td className="py-3 px-4 max-w-[220px]">
                        <p className="text-xs text-slate-700 truncate">
                          {order.items
                            .map((i) => `${i.quantity}× ${i.productName}`)
                            .join(', ')}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 text-xs whitespace-nowrap">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            updateOrderStatus(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border-0 cursor-pointer focus:ring-2 focus:ring-indigo-500/30 ${st.bg} ${st.text}`}
                        >
                          {ALL_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {ORDER_STATUS_META[s].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${pay.bg} ${pay.text}`}
                        >
                          {pay.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title="Voir les détails"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            deleteOrder(order.id);
                            if (selectedOrder?.id === order.id) {
                              setSelectedOrder(null);
                            }
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order detail drawer */}
      {activeOrder && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={() => setSelectedOrder(null)}
          />
          <div className="relative bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {activeOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {formatDateShort(activeOrder.createdAt)}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="flex items-center justify-between">
                <PlatformBadge platform={activeOrder.platform} />
                <span className="text-lg font-bold text-slate-900">
                  {formatCurrency(activeOrder.total)}
                </span>
              </div>

              <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-2">
                <p className="text-xs font-bold text-slate-900">
                  {activeOrder.customerName}
                </p>
                <p className="text-xs text-slate-600 flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {activeOrder.phone}
                </p>
                <p className="text-xs text-slate-600 flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5" />
                  <span>
                    {activeOrder.city} — {activeOrder.address}
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Statut commande
                  </label>
                  <select
                    value={activeOrder.status}
                    onChange={(e) =>
                      updateOrderStatus(
                        activeOrder.id,
                        e.target.value as OrderStatus
                      )
                    }
                    className="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white"
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {ORDER_STATUS_META[s].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Paiement
                  </label>
                  <select
                    value={activeOrder.paymentStatus}
                    onChange={(e) =>
                      updateOrderPayment(
                        activeOrder.id,
                        e.target.value as PaymentStatus
                      )
                    }
                    className="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="cod">À la livraison</option>
                    <option value="paye">Payé</option>
                    <option value="en_attente">En attente</option>
                  </select>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-900 mb-2">
                  Articles ({activeOrder.items.length})
                </p>
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {activeOrder.items.map((item, idx) => (
                    <div
                      key={`${item.productId}-${idx}`}
                      className="p-3 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {item.productName}
                        </p>
                        <p className="text-slate-500">
                          {item.quantity} × {formatCurrency(item.unitPrice)}
                        </p>
                      </div>
                      <span className="font-bold text-slate-900">
                        {formatCurrency(item.quantity * item.unitPrice)}
                      </span>
                    </div>
                  ))}
                  <div className="p-3 flex justify-between text-xs text-slate-600 bg-slate-50">
                    <span>Livraison</span>
                    <span>
                      {activeOrder.shippingFee === 0
                        ? 'Offerte'
                        : formatCurrency(activeOrder.shippingFee)}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1.5">
                  Notes internes
                </label>
                <textarea
                  rows={3}
                  value={activeOrder.note}
                  onChange={(e) =>
                    updateOrderNote(activeOrder.id, e.target.value)
                  }
                  placeholder="Ajouter un détail de livraison ou de suivi..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
