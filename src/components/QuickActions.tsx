'use client';

import { useState } from 'react';
import {
  FileText,
  BookOpen,
  MessageSquare,
  Users,
  Calendar,
  Loader2,
  Check,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { IntegrationSettings, GoogleOAuthConfig } from '@/types';
import {
  sendToIntegration,
  getEnabledIntegrations,
  type IntegrationTarget,
} from '@/lib/integrations';

interface QuickActionsProps {
  integrations: IntegrationSettings;
  title: string;
  content: string;
  googleOAuth?: GoogleOAuthConfig;
  apiKey?: string;
}

type ActionStatus = 'idle' | 'sending' | 'success' | 'error';

const ICONS: Record<IntegrationTarget, React.ElementType> = {
  notion: FileText,
  obsidian: BookOpen,
  slack: MessageSquare,
  teams: Users,
  calendar: Calendar,
};

const LABELS: Record<IntegrationTarget, string> = {
  notion: 'Notion',
  obsidian: 'Obsidian',
  slack: 'Slack',
  teams: 'Teams',
  calendar: 'Calendar',
};

export function QuickActions({
  integrations,
  title,
  content,
  googleOAuth,
  apiKey,
}: QuickActionsProps) {
  const [status, setStatus] = useState<Record<IntegrationTarget, ActionStatus>>({
    notion: 'idle',
    obsidian: 'idle',
    slack: 'idle',
    teams: 'idle',
    calendar: 'idle',
  });

  const enabledIntegrations = getEnabledIntegrations(integrations);

  if (enabledIntegrations.length === 0) {
    return null;
  }

  const handleSend = async (target: IntegrationTarget) => {
    setStatus((prev) => ({ ...prev, [target]: 'sending' }));

    try {
      const result = await sendToIntegration(integrations, target, title, content, googleOAuth, apiKey);

      if (result.success) {
        setStatus((prev) => ({ ...prev, [target]: 'success' }));
        toast.success(result.message || `Sent to ${LABELS[target]}`);

        // Reset status after 3 seconds
        setTimeout(() => {
          setStatus((prev) => ({ ...prev, [target]: 'idle' }));
        }, 3000);
      } else {
        setStatus((prev) => ({ ...prev, [target]: 'error' }));
        toast.error(result.message || `Failed to send to ${LABELS[target]}`);
      }
    } catch {
      setStatus((prev) => ({ ...prev, [target]: 'error' }));
      toast.error(`Failed to send to ${LABELS[target]}`);
    }
  };

  return (
    <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-dark-700">
      <span className="text-xs text-dark-500 self-center mr-1">Send to:</span>
      {enabledIntegrations.map((target) => {
        const Icon = ICONS[target];
        const currentStatus = status[target];

        return (
          <button
            key={target}
            onClick={() => handleSend(target)}
            disabled={currentStatus === 'sending'}
            className={`
              inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
              transition-colors disabled:opacity-50
              ${
                currentStatus === 'success'
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                  : currentStatus === 'error'
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'bg-dark-700 hover:bg-dark-600 text-dark-200 border border-dark-600'
              }
            `}
          >
            {currentStatus === 'sending' ? (
              <Loader2 size={14} className="animate-spin" />
            ) : currentStatus === 'success' ? (
              <Check size={14} />
            ) : currentStatus === 'error' ? (
              <X size={14} />
            ) : (
              <Icon size={14} />
            )}
            {LABELS[target]}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Compact version for inline use
 */
export function QuickActionsInline({
  integrations,
  title,
  content,
  googleOAuth,
  apiKey,
}: QuickActionsProps) {
  const [status, setStatus] = useState<Record<IntegrationTarget, ActionStatus>>({
    notion: 'idle',
    obsidian: 'idle',
    slack: 'idle',
    teams: 'idle',
    calendar: 'idle',
  });

  const enabledIntegrations = getEnabledIntegrations(integrations);

  if (enabledIntegrations.length === 0) {
    return null;
  }

  const handleSend = async (target: IntegrationTarget) => {
    setStatus((prev) => ({ ...prev, [target]: 'sending' }));

    try {
      const result = await sendToIntegration(integrations, target, title, content, googleOAuth, apiKey);

      if (result.success) {
        setStatus((prev) => ({ ...prev, [target]: 'success' }));
        toast.success(result.message);

        setTimeout(() => {
          setStatus((prev) => ({ ...prev, [target]: 'idle' }));
        }, 3000);
      } else {
        setStatus((prev) => ({ ...prev, [target]: 'error' }));
        toast.error(result.message);
      }
    } catch {
      setStatus((prev) => ({ ...prev, [target]: 'error' }));
      toast.error(`Failed to send`);
    }
  };

  return (
    <div className="flex gap-1">
      {enabledIntegrations.map((target) => {
        const Icon = ICONS[target];
        const currentStatus = status[target];

        return (
          <button
            key={target}
            onClick={() => handleSend(target)}
            disabled={currentStatus === 'sending'}
            title={`Send to ${LABELS[target]}`}
            className={`
              p-1.5 rounded transition-colors disabled:opacity-50
              ${
                currentStatus === 'success'
                  ? 'text-green-400'
                  : currentStatus === 'error'
                    ? 'text-red-400'
                    : 'text-dark-400 hover:text-dark-200 hover:bg-dark-700'
              }
            `}
          >
            {currentStatus === 'sending' ? (
              <Loader2 size={16} className="animate-spin" />
            ) : currentStatus === 'success' ? (
              <Check size={16} />
            ) : currentStatus === 'error' ? (
              <X size={16} />
            ) : (
              <Icon size={16} />
            )}
          </button>
        );
      })}
    </div>
  );
}
