import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { Platform, OrderItem, PaymentStatus } from '../types';
import { useStore } from '../context/StoreContext';
import { formatCurrency, TUNISIAN_CITIES } from '../utils/format';

export interface PrefillOrderData {
  customerName?: string;
  phone?: string;
  platform?: Platform;
  productId?: string | null;
  note?: string;
  sourceCommentId?: string;
}

interface NewOrderModalProps {
  open: boolean;
  onClose: () => void;
  prefill?: PrefillOrderData | null;
}

export const NewOrderModal: React.FC<NewOrderModalProps> = ({
  open,
  onClose,
  prefill,
}) => {
  const { products, addOrder } = useStore();
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Tunis');
  const [address, setAddress] = useState('');
  const [platform, setPlatform] = useState<Platform>('instagram');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('cod');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<OrderItem[]>([]);

  useEffect(() => {
    if (!open) return;
    setCustomerName(prefill?.customerName || '');
    setPhone(prefill?.phone || '');
    setCity('Tunis');
    setAddress('');
    setPlatform(prefill?.platform || 'instagram');
    setPaymentStatus('cod');
    setNote(prefill?.note || '');

    const initialProd =
      products.find((p) => p.id === prefill?.productId) || products[0];
    if (initialProd) {
      setItems([
        {
          productId: initialProd.id,
          productName: initialProd.name,
          quantity: 1,
          unitPrice: initialProd.price,
        },
      ]);
    } else {
      setItems([]);
    }
  }, [open, prefill, products]);

  if (!open) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );
  const shippingFee = subtotal >= 200 || subtotal === 0 ? 0 : 7;
  const total = subtotal + shippingFee;

  const handleAddLine = () => {
    const prod = products[0];
    if (!prod) return;
    setItems((prev) => [
      ...prev,
      {
        productId: prod.id,
        productName: prod.name,
        quantity: 1,
        unitPrice: prod.price,
      },
    ]);
  };

  const handleUpdateLineProduct = (idx: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    setItems((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              productId: prod.id,
              productName: prod.name,
              unitPrice: prod.price,
            }
          : item
      )
    );
  };

  const handleUpdateLineQty = (idx: number, qty: number) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === idx ? { ...item, quantity: Math.max(1, qty) } : item
      )
    );
  };

  const handleRemoveLine = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim() || items.length === 0) return;

    addOrder({
      customerName: customerName.trim(),
      phone: phone.trim(),
      city,
      address: address.trim() || 'À confirmer par téléphone',
      platform,
      items,
      shippingFee,
      total,
      status: 'nouvelle',
      paymentStatus,
      note: note.trim(),
      sourceCommentId: prefill?.sourceCommentId,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {prefill?.sourceCommentId
                ? 'Convertir le commentaire en commande'
                : 'Nouvelle commande'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Livraison offerte automatiquement dès 200 TND
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nom du client *
              </label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ex: Yasmine Ben Ali"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Téléphone *
              </label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+216 XX XXX XXX"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Canal source
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as Platform)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                <option value="instagram">Instagram</option>
                <option value="facebook">Facebook</option>
                <option value="tiktok">TikTok</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ville
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                {TUNISIAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Paiement
              </label>
              <select
                value={paymentStatus}
                onChange={(e) =>
                  setPaymentStatus(e.target.value as PaymentStatus)
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                <option value="cod">À la livraison</option>
                <option value="paye">Payé</option>
                <option value="en_attente">En attente</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Adresse de livraison
            </label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Rue, immeuble, repère..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Produits commandés
              </label>
              <button
                type="button"
                onClick={handleAddLine}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                <Plus className="w-3.5 h-3.5" /> Ajouter un article
              </button>
            </div>

            {items.map((item, idx) => (
              <div
                key={`${item.productId}-${idx}`}
                className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200"
              >
                <select
                  value={item.productId}
                  onChange={(e) => handleUpdateLineProduct(idx, e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.emoji} {p.name} ({formatCurrency(p.price)})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={item.quantity}
                  onChange={(e) =>
                    handleUpdateLineQty(idx, parseInt(e.target.value, 10) || 1)
                  }
                  className="w-16 px-2 py-1.5 text-sm text-center border border-slate-200 rounded-lg bg-white"
                />
                <span className="w-20 text-right text-xs font-semibold text-slate-800 shrink-0">
                  {formatCurrency(item.quantity * item.unitPrice)}
                </span>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveLine(idx)}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Note interne
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex: Appeler avant livraison, emballage cadeau..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Sous-total</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Livraison</span>
              <span className={shippingFee === 0 ? 'text-emerald-600 font-medium' : ''}>
                {shippingFee === 0 ? 'Offerte' : formatCurrency(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-slate-200 text-base">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm"
            >
              Créer la commande
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
