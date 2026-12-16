import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { BlogPost } from '@/utils/blogsData';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=800&q=80';

interface ArticleRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  category: BlogPost['category'];
  author_name: string;
  published_at: string | null;
  created_at: string;
}

function formatDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
}

/**
 * Published articles written in the owner dashboard (content_articles).
 * Read on the server only, restricted to published rows and to the fields the public blog displays.
 * Returns [] when Supabase is not configured or the query fails, so the page falls back to its static guides.
 */
export async function getPublishedArticles(): Promise<BlogPost[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return [];

  try {
    const admin = createClient(url, secret, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const { data, error } = await admin
      .from('content_articles')
      .select('id,title,slug,excerpt,content,category,author_name,published_at,created_at')
      .eq('status', 'published')
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(24);
    if (error || !data) return [];

    return (data as ArticleRow[]).map((a) => ({
      id: `db-${a.id}`,
      title: a.title,
      slug: a.slug,
      excerpt: a.excerpt?.trim() || a.content.slice(0, 160),
      content: a.content,
      authorName: a.author_name.trim() && !a.author_name.includes('@') ? a.author_name.trim() : 'Showroom team',
      authorType: 'Editorial Team',
      publishDate: formatDate(a.published_at ?? a.created_at),
      category: a.category,
      imageUrl: FALLBACK_IMAGE,
      readTime: `${Math.max(1, Math.round(a.content.split(/\s+/).length / 200))} min read`,
      likes: 0,
    }));
  } catch {
    return [];
  }
}
