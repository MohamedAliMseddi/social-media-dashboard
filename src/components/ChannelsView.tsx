import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Clock,
  Users,
  Bot,
  Copy,
  Check,
  Server,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Platform } from '../types';
import { formatNumber, formatRelativeTime } from '../utils/format';
import { PlatformIcon } from './PlatformIcon';

interface ApiHealth {
  ok: boolean;
  integrations: Record<Platform, boolean> & {
    webhookVerifyConfigured?: boolean;
    signatureVerificationEnabled?: boolean;
  };
  receivedEventsCount: number;
}

export const ChannelsView: React.FC = () => {
  const {
    channels,
    comments,
    orders,
    toggleChannelConnection,
    toggleChannelAutoReply,
    updateChannelAutoReplyMessage,
    syncChannel,
    resetDemoData,
    pushToast,
  } = useStore();
  const [health, setHealth] = useState<ApiHealth | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const webhookUrl = `${window.location.origin}/api/webhooks/meta`;

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ok) setHealth(data);
      })
      .catch(() => {
        // Running frontend-only dev server without Express backend
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopyWebhook = () => {
    navigator.clipboard?.writeText(webhookUrl);
    setCopiedWebhook(true);
    pushToast('URL du Webhook copiée');
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Live Backend & Webhook Status */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              {health ? (
                <Server className="w-5 h-5" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold text-indigo-950">
                {health
                  ? 'Backend SocialHub actif (prêt pour les APIs officielles)'
                  : 'Mode démonstration local (aucun backend détecté)'}
              </p>
              <p className="text-xs text-indigo-800/80 mt-0.5">
                {health
                  ? `Événements webhook reçus : ${health.receivedEventsCount} · Ajoute tes clés API dans Render → Environment Variables pour activer la synchronisation réelle.`
                  : 'Les actions sont sauvegardées dans votre navigateur. Démarrez avec npm start pour activer les webhooks Meta.'}
              </p>
            </div>
          </div>
          <button
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser démo
          </button>
        </div>

        <div className="bg-white/90 border border-indigo-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-500">
              URL Webhook Meta (Facebook / Instagram / WhatsApp)
            </p>
            <p className="text-xs font-mono text-slate-900 truncate mt-0.5">
              {webhookUrl}
            </p>
          </div>
          <button
            onClick={handleCopyWebhook}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0"
          >
            {copiedWebhook ? (
              <>
                <Check className="w-3.5 h-3.5" /> Copiée
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copier
              </>
            )}
          </button>
        </div>
      </div>

      {/* Channels grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {channels.map((ch) => {
          const chComments = comments.filter((c) => c.platform === ch.id);
          const chOrders = orders.filter(
            (o) => o.platform === ch.id && o.status !== 'annulee'
          );

          return (
            <div
              key={ch.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                    <PlatformIcon platform={ch.id} size={24} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-slate-900">
                        {ch.name}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          ch.connected
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {ch.connected ? 'Connecté' : 'Déconnecté'}
                      </span>
                      {health && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            health.integrations[ch.id]
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {health.integrations[ch.id]
                            ? 'API prête'
                            : 'Clés API manquantes'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{ch.handle}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => syncChannel(ch.id)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                    title="Synchroniser maintenant"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => toggleChannelConnection(ch.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                      ch.connected
                        ? 'bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {ch.connected ? 'Déconnecter' : 'Connecter'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                  <p className="text-[10px] text-slate-500 flex items-center justify-center gap-1">
                    <Users className="w-3 h-3" /> Abonnés
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {formatNumber(ch.followers)}
                  </p>
                </div>
                <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                  <p className="text-[10px] text-slate-500">Interactions</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {chComments.length} msg · {chOrders.length} cmd
                  </p>
                </div>
                <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                  <p className="text-[10px] text-slate-500 flex items-center justify-center gap-1">
                    <Clock className="w-3 h-3" /> Rép. moy.
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {ch.responseTimeMin} min
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <Bot className="w-4 h-4 text-indigo-600" />
                    Réponse automatique aux commentaires
                  </span>
                  <button
                    onClick={() => toggleChannelAutoReply(ch.id)}
                    className={`w-10 h-5 rounded-full transition-colors relative ${
                      ch.autoReply ? 'bg-indigo-600' : 'bg-slate-300'
                    }`}
                    aria-label="Activer réponse automatique"
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        ch.autoReply ? 'left-5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={ch.autoReplyMessage}
                  onChange={(e) =>
                    updateChannelAutoReplyMessage(ch.id, e.target.value)
                  }
                  disabled={!ch.autoReply}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl disabled:bg-slate-50 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />

                <p className="text-[11px] text-slate-400">
                  Dernière synchronisation : {formatRelativeTime(ch.lastSync)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
