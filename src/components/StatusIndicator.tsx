'use client';

import { Mic, Loader2, Check, AlertCircle } from 'lucide-react';

export type StatusType = 'ready' | 'recording' | 'processing' | 'success' | 'error';

interface StatusIndicatorProps {
  status: StatusType;
  message?: string;
}

const statusConfig: Record<
  StatusType,
  {
    icon: React.ElementType;
    color: string;
    bgColor: string;
    defaultMessage: string;
    animate?: boolean;
  }
> = {
  ready: {
    icon: Mic,
    color: 'text-dark-400',
    bgColor: 'bg-dark-800',
    defaultMessage: 'Ready to record',
  },
  recording: {
    icon: Mic,
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
    defaultMessage: 'Recording...',
    animate: true,
  },
  processing: {
    icon: Loader2,
    color: 'text-accent-400',
    bgColor: 'bg-accent-500/10',
    defaultMessage: 'Processing...',
    animate: true,
  },
  success: {
    icon: Check,
    color: 'text-green-400',
    bgColor: 'bg-green-500/10',
    defaultMessage: 'Done!',
  },
  error: {
    icon: AlertCircle,
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
    defaultMessage: 'Error occurred',
  },
};

export function StatusIndicator({ status, message }: StatusIndicatorProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${config.bgColor} transition-all duration-300`}
    >
      <Icon
        size={14}
        className={`${config.color} ${config.animate ? 'animate-pulse' : ''} ${
          status === 'processing' ? 'animate-spin' : ''
        }`}
      />
      <span className={`text-xs font-medium ${config.color}`}>
        {message || config.defaultMessage}
      </span>
    </div>
  );
}
