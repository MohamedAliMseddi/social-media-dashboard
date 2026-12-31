import React, { useMemo, useState, useEffect } from 'react';
import {
  Send,
  ShoppingCart,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  MessageSquare,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CommentStatus, Platform } from '../types';
import { QUICK_REPLY_TEMPLATES } from '../data/seed';
import {
  COMMENT_STATUS_META,
  SENTIMENT_META,
  formatCurrency,
  formatRelativeTime,
} from '../utils/format';
import { PlatformBadge, PlatformIcon } from './PlatformIcon';
import { PrefillOrderData } from './NewOrderModal';

interface CommentsViewProps {
  searchQuery: string;
  onConvertToOrder: (prefill: PrefillOrderData) => void;
}

export const CommentsView: React.FC<CommentsViewProps> = ({
  searchQuery,
  onConvertToOrder,
}) => {
  const { comments, products, replyToComment, updateCommentStatus } =
    useStore();
  const [platformFilter, setPlatformFilter] = useState<Platform | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<CommentStatus | 'all'>(
    'all'
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    comments[0]?.id || null
  );
  const [replyText, setReplyText] = useState('');

  const filteredComments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return comments.filter((c) => {
      if (platformFilter !== 'all' && c.platform !== platformFilter)
        return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (q) {
        const hay = `${c.author} ${c.handle} ${c.text} ${c.postTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [comments, platformFilter, statusFilter, searchQuery]);

  useEffect(() => {
    if (
      filteredComments.length > 0 &&
      !filteredComments.some((c) => c.id === selectedId)
    ) {
      setSelectedId(filteredComments[0].id);
    }
  }, [filteredComments, selectedId]);

  const selectedComment = useMemo(
    () => comments.find((c) => c.id === selectedId) || null,
    [comments, selectedId]
  );

  const linkedProduct = useMemo(
    () =>
      selectedComment?.productId
        ? products.find((p) => p.id === selectedComment.productId) || null
        : null,
    [selectedComment, products]
  );

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComment || !replyText.trim()) return;
    replyToComment(selectedComment.id, replyText);
    setReplyText('');
  };

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'Tous' },
              { id: 'instagram', label: 'Instagram' },
              { id: 'facebook', label: 'Facebook' },
              { id: 'tiktok', label: 'TikTok' },
              { id: 'whatsapp', label: 'WhatsApp' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setPlatformFilter(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                platformFilter === item.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {item.id !== 'all' && (
                <PlatformIcon platform={item.id} size={13} />
              )}
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'Tous statuts' },
              { id: 'non_repondu', label: 'Non répondus' },
              { id: 'urgent', label: 'Urgents' },
              { id: 'repondu', label: 'Répondus' },
              { id: 'converti', label: 'Convertis' },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              onClick={() => setStatusFilter(s.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                statusFilter === s.id
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Split pane inbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[580px]">
        {/* Left list */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col max-h-[680px]">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              {filteredComments.length} conversation(s)
            </span>
            <span className="text-[11px] text-slate-400">
              Classé par récence
            </span>
          </div>

          <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
            {filteredComments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                Aucun commentaire ne correspond à vos filtres.
              </div>
            ) : (
              filteredComments.map((c) => {
                const isSelected = c.id === selectedId;
                const stMeta = COMMENT_STATUS_META[c.status];
                const sMeta = SENTIMENT_META[c.sentiment];
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className={`w-full text-left p-4 transition-colors ${
                      isSelected
                        ? 'bg-indigo-50/70 border-l-4 border-l-indigo-600'
                        : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <PlatformIcon platform={c.platform} size={14} />
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {c.author}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatRelativeTime(c.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2 mb-2">
                      {c.text}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${stMeta.bg} ${stMeta.text}`}
                      >
                        {stMeta.label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${sMeta.bg} ${sMeta.text}`}
                      >
                        {sMeta.label}
                      </span>
                      <span className="text-[10px] text-slate-400 ml-auto uppercase tracking-wide">
                        {c.type}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right detail view */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col overflow-hidden max-h-[680px]">
          {!selectedComment ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-slate-400">
              <MessageSquare className="w-10 h-10 mb-2 opacity-40" />
              <p className="text-sm">Sélectionnez un commentaire pour répondre.</p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-slate-900">
                      {selectedComment.author}
                    </h3>
                    <span className="text-xs text-slate-400">
                      {selectedComment.handle}
                    </span>
                    <PlatformBadge platform={selectedComment.platform} compact />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Publication :{' '}
                    <span className="font-medium text-slate-700">
                      {selectedComment.postTitle}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() =>
                      updateCommentStatus(
                        selectedComment.id,
                        selectedComment.status === 'urgent'
                          ? 'non_repondu'
                          : 'urgent'
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                      selectedComment.status === 'urgent'
                        ? 'bg-rose-50 border-rose-200 text-rose-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Urgent
                  </button>
                  <button
                    onClick={() =>
                      updateCommentStatus(selectedComment.id, 'repondu')
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Traité
                  </button>
                  <button
                    onClick={() =>
                      onConvertToOrder({
                        customerName: selectedComment.author,
                        phone:
                          selectedComment.platform === 'whatsapp'
                            ? selectedComment.handle
                            : '',
                        platform: selectedComment.platform,
                        productId: selectedComment.productId,
                        note: `Converti depuis ${selectedComment.platform} : "${selectedComment.text}"`,
                        sourceCommentId: selectedComment.id,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    Convertir en commande
                  </button>
                </div>
              </div>

              {/* Thread */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/50">
                {linkedProduct && (
                  <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                      style={{ backgroundColor: `${linkedProduct.color}20` }}
                    >
                      {linkedProduct.emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        Produit détecté : {linkedProduct.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatCurrency(linkedProduct.price)} · Stock :{' '}
                        <span
                          className={
                            linkedProduct.stock <= linkedProduct.minStock
                              ? 'text-rose-600 font-semibold'
                              : 'text-emerald-600 font-semibold'
                          }
                        >
                          {linkedProduct.stock} unités
                        </span>
                      </p>
                    </div>
                  </div>
                )}

                {/* Customer message */}
                <div className="flex justify-start">
                  <div className="max-w-[85%] bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-xs">
                    <p className="text-sm text-slate-800 leading-relaxed">
                      {selectedComment.text}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          SENTIMENT_META[selectedComment.sentiment].bg
                        } ${SENTIMENT_META[selectedComment.sentiment].text}`}
                      >
                        {SENTIMENT_META[selectedComment.sentiment].label}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {formatRelativeTime(selectedComment.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Replies */}
                {selectedComment.replies.map((rep) => (
                  <div
                    key={rep.id}
                    className={`flex ${
                      rep.sender === 'merchant'
                        ? 'justify-end'
                        : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                        rep.sender === 'merchant'
                          ? 'bg-indigo-600 text-white rounded-tr-sm'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'
                      }`}
                    >
                      <p>{rep.text}</p>
                      <p
                        className={`text-[10px] mt-1.5 ${
                          rep.sender === 'merchant'
                            ? 'text-indigo-200'
                            : 'text-slate-400'
                        }`}
                      >
                        Vous · {formatRelativeTime(rep.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Reply box + quick templates */}
              <div className="border-t border-slate-200 p-4 bg-white space-y-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 shrink-0 mr-1">
                    <Sparkles className="w-3.5 h-3.5" /> Réponses rapides :
                  </span>
                  {QUICK_REPLY_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setReplyText(tpl.text)}
                      className="shrink-0 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 text-[11px] font-medium transition-colors"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSendReply} className="flex gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Répondre à ${selectedComment.author} sur ${selectedComment.platform}...`}
                    className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    Envoyer
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
