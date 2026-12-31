export type Platform = 'instagram' | 'facebook' | 'tiktok' | 'whatsapp';

export type OrderStatus =
  | 'nouvelle'
  | 'confirmee'
  | 'preparation'
  | 'expediee'
  | 'livree'
  | 'annulee';

export type PaymentStatus = 'cod' | 'paye' | 'en_attente';

export type CommentStatus = 'non_repondu' | 'repondu' | 'urgent' | 'converti';

export type Sentiment = 'positif' | 'neutre' | 'negatif' | 'intention_achat';

export interface ReplyMessage {
  id: string;
  sender: 'merchant' | 'customer';
  text: string;
  createdAt: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  color: string;
  emoji: string;
  description: string;
  active: boolean;
  rating: number;
  viewsByPlatform: Record<Platform, number>;
}

export interface CommentItem {
  id: string;
  platform: Platform;
  type: 'commentaire' | 'message';
  externalId?: string | null;
  author: string;
  handle: string;
  text: string;
  productId: string | null;
  postTitle: string;
  sentiment: Sentiment;
  status: CommentStatus;
  createdAt: string;
  replies: ReplyMessage[];
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  platform: Platform;
  items: OrderItem[];
  shippingFee: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  note: string;
  createdAt: string;
  sourceCommentId?: string;
}

export interface SocialChannel {
  id: Platform;
  name: string;
  handle: string;
  connected: boolean;
  followers: number;
  autoReply: boolean;
  autoReplyMessage: string;
  lastSync: string;
  responseTimeMin: number;
}

export interface QuickReplyTemplate {
  id: string;
  label: string;
  text: string;
}

export type ActiveTab =
  | 'dashboard'
  | 'comments'
  | 'orders'
  | 'products'
  | 'channels';

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
}
