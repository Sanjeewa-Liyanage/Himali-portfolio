import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { getPortfolioData } from '@/lib/storage';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await getPortfolioData();
  return [
    {
      url: SITE_URL,
      changeFrequency: 'weekly',
      priority: 1,
      images: [`${SITE_URL}${data.profile.photo || '/himali.jpeg'}`],
    },
  ];
}
