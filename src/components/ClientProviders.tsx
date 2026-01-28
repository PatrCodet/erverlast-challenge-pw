'use client';

import { ErrorBoundary } from './ErrorBoundary';

interface ClientProvidersProps {
  children: React.ReactNode;
}

export function ClientProviders({ children }: ClientProvidersProps) {
  return <ErrorBoundary>{children}</ErrorBoundary>;
}
