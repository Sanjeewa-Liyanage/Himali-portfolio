'use client';

// Portfolio content for the whole archive. Loaded on the server per request and passed in,
// so edits saved from the control panel show up without a rebuild.

import { createContext, useContext } from 'react';
import type { PortfolioContent } from '@/content/types';

const PortfolioContext = createContext<PortfolioContent | null>(null);

export const PortfolioProvider = PortfolioContext.Provider;

export function usePortfolio(): PortfolioContent {
  const content = useContext(PortfolioContext);
  if (!content) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return content;
}
