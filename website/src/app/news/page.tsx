import React from 'react';
import type { Metadata } from 'next';
import { fetchNews, NewsItem } from '@/services/directoryService';
import NewsClient from './NewsClient';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Kurnool City Updates & Local News | Kurnool One',
  description:
    'Latest Kurnool City updates, civic announcements, traffic alerts, local development projects, weather, and community news across Kurnool, Andhra Pradesh.',
  alternates: {
    canonical: 'https://kurnoolone.com/news',
  },
  openGraph: {
    title: 'Kurnool City Updates & Local News | Kurnool One',
    description:
      'Stay updated with verified Kurnool City civic news, traffic alerts, infrastructure development, and community stories.',
    url: 'https://kurnoolone.com/news',
    siteName: 'Kurnool One',
    type: 'website',
  },
};

export default async function NewsPage() {
  let initialNews: NewsItem[] = [];
  try {
    const fetched = (await fetchNews()) || [];
    initialNews = JSON.parse(JSON.stringify(fetched));
  } catch {
    initialNews = [];
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Kurnool City Updates & Local News',
    url: 'https://kurnoolone.com/news',
    description:
      'Latest civic updates, traffic alerts, infrastructure development, and local community stories from Kurnool, Andhra Pradesh.',
    inLanguage: ['en-IN', 'te-IN'],
    publisher: {
      '@type': 'Organization',
      name: 'Kurnool One (Virtual Net Hub)',
      url: 'https://kurnoolone.com',
    },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: initialNews.slice(0, 10).map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.title_en,
        description: (item.content_en || '').slice(0, 180),
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <NewsClient initialNews={initialNews} />
    </>
  );
}
