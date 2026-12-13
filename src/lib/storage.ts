import { getStore } from '@netlify/blobs';
import fs from 'fs/promises';
import path from 'path';
import { bundledData, type RawPortfolio } from '@/content/portfolio';

const LOCAL_DATA_PATH = path.join(process.cwd(), 'data', 'portfolio.json');

// We use an environment variable to determine if we should use local FS or Blobs.
// Typically Netlify injects NETLIFY=true
const IS_NETLIFY = process.env.NETLIFY === 'true' || process.env.NETLIFY_BLOBS_CONTEXT;

export async function updatePortfolioData(data: unknown) {
  if (IS_NETLIFY) {
    try {
      const store = getStore('portfolio-data');
      await store.setJSON('portfolio.json', data);
      return true;
    } catch (error) {
      console.error("Failed to write to Netlify Blobs:", error);
      return false;
    }
  }

  // Local development
  try {
    await fs.writeFile(LOCAL_DATA_PATH, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error("Failed to write local portfolio.json", error);
    return false;
  }
}

/** Minimal shape check so a damaged save can never take the site down. */
export function isPortfolio(value: unknown): value is RawPortfolio {
  const v = value as Partial<RawPortfolio> | null;
  return Boolean(
    v &&
      typeof v === 'object' &&
      v.profile &&
      typeof v.profile === 'object' &&
      Array.isArray(v.projects) &&
      Array.isArray(v.skills) &&
      Array.isArray(v.experience),
  );
}

/**
 * The current portfolio data, read on each request: the copy saved from the control panel
 * (Netlify Blobs in production, data/portfolio.json locally), falling back to the bundled
 * data/portfolio.json when nothing valid has been saved.
 */
export async function getPortfolioData(): Promise<RawPortfolio> {
  try {
    if (IS_NETLIFY) {
      const saved = await getStore('portfolio-data').get('portfolio.json', { type: 'json' });
      if (isPortfolio(saved)) return { ...saved, profile: { ...saved.profile, education: saved.profile.education ?? [] } };
      return bundledData;
    }
    const saved = JSON.parse(await fs.readFile(LOCAL_DATA_PATH, 'utf-8'));
    return isPortfolio(saved) ? saved : bundledData;
  } catch (error) {
    console.error('Failed to read portfolio data, using bundled copy:', error);
    return bundledData;
  }
}
