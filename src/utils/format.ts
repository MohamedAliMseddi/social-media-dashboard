import {
  Platform,
  OrderStatus,
  PaymentStatus,
  CommentStatus,
  Sentiment,
} from '../types';

export const formatCurrency = (amount: number): string => {
  return `${amount.toLocaleString('fr-FR', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })} TND`;
};

export const formatNumber = (n: number): string => {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return n.toLocaleString('fr-FR');
};

export const formatRelativeTime = (iso: string): string => {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "À l'instant";
  if (min < 60) return `Il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'Hier';
  if (d < 30) return `Il y a ${d} j`;
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
  });
};

export const formatDateShort = (iso: string): string => {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const PLATFORM_META: Record<
  Platform,
  {
    label: string;
    color: string;
    bg: string;
    text: string;
    border: string;
    chartColor: string;
  }
> = {
  instagram: {
    label: 'Instagram',
    color: '#E1306C',
    bg: 'bg-pink-50',
    text: 'text-pink-700',
    border: 'border-pink-200',
    chartColor: '#E1306C',
  },
  facebook: {
    label: 'Facebook',
    color: '#1877F2',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    chartColor: '#1877F2',
  },
  tiktok: {
    label: 'TikTok',
    color: '#0F172A',
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-300',
    chartColor: '#0F172A',
  },
  whatsapp: {
    label: 'WhatsApp',
    color: '#16A34A',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    chartColor: '#16A34A',
  },
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  nouvelle: {
    label: 'Nouvelle',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    dot: 'bg-indigo-500',
  },
  confirmee: {
    label: 'Confirmée',
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    dot: 'bg-sky-500',
  },
  preparation: {
    label: 'En préparation',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    dot: 'bg-amber-500',
  },
  expediee: {
    label: 'Expédiée',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    dot: 'bg-purple-500',
  },
  livree: {
    label: 'Livrée',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: 'bg-emerald-500',
  },
  annulee: {
    label: 'Annulée',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    dot: 'bg-rose-500',
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; bg: string; text: string }
> = {
  cod: {
    label: 'À la livraison',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
  },
  paye: {
    label: 'Payé',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
  },
  en_attente: {
    label: 'En attente',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
  },
};

export const COMMENT_STATUS_META: Record<
  CommentStatus,
  { label: string; bg: string; text: string }
> = {
  non_repondu: {
    label: 'Non répondu',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
  },
  repondu: {
    label: 'Répondu',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
  },
  urgent: {
    label: 'Urgent',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
  },
  converti: {
    label: 'Converti',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
  },
};

export const SENTIMENT_META: Record<
  Sentiment,
  { label: string; bg: string; text: string }
> = {
  positif: {
    label: 'Positif',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
  },
  neutre: {
    label: 'Neutre',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
  },
  negatif: {
    label: 'Négatif',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
  },
  intention_achat: {
    label: "Intention d'achat",
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
  },
};

export const TUNISIAN_CITIES = [
  'Tunis',
  'Ariana',
  'Ben Arous',
  'La Marsa',
  'Sfax',
  'Sousse',
  'Nabeul',
  'Hammamet',
  'Monastir',
  'Bizerte',
  'Gabès',
  'Kairouan',
  'Djerba',
  'Gafsa',
];
