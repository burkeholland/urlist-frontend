import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ListWithLinks } from '@/lib/types';
import { PublicListClient } from './client';

// Force dynamic rendering (no caching)
export const dynamic = 'force-dynamic';

const API_URL = process.env.NEXT_PUBLIC_API_URL;
if (!API_URL) {
  throw new Error('NEXT_PUBLIC_API_URL environment variable is required for server-side API calls.');
}

interface PageProps {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug: slugSegments } = await params;
  const slug = slugSegments.join('/');

  // Server-side fetch to API to resolve slug
  try {
    const res = await fetch(`${API_URL}/api/slugs/${encodeURIComponent(slug)}/resolve`);
    if (!res.ok) return { title: 'List Not Found — The Urlist' };
    const data = await res.json();
    if (!data.listId) return { title: 'List Not Found — The Urlist' };
    
    const listRes = await fetch(`${API_URL}/api/lists/${data.listId}`);
    if (!listRes.ok) return { title: 'List Not Found — The Urlist' };
    const list: ListWithLinks = await listRes.json();

    return {
      title: `${slug} — The Urlist`,
      description: list.description || `A curated list of ${list.links.length} links`,
      openGraph: {
        title: `${slug} — The Urlist`,
        description: list.description || `A curated list of ${list.links.length} links`,
        url: `/${slug}`,
      },
    };
  } catch {
    return { title: 'List Not Found — The Urlist' };
  }
}

export default async function PublicListPage({ params, searchParams }: PageProps) {
  const { slug: slugSegments } = await params;
  const slug = slugSegments.join('/');
  const search = await searchParams;
  const justPublished = search.published === 'true';

  try {
    const resolveRes = await fetch(`${API_URL}/api/slugs/${encodeURIComponent(slug)}/resolve`);
    if (!resolveRes.ok) notFound();
    const { listId } = await resolveRes.json();
    if (!listId) notFound();

    const listRes = await fetch(`${API_URL}/api/lists/${listId}`);
    if (!listRes.ok) notFound();
    const list: ListWithLinks = await listRes.json();

    return <PublicListClient list={list} slug={slug} justPublished={justPublished} />;
  } catch {
    notFound();
  }
}
