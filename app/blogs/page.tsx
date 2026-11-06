import BlogsView from './BlogsView';
import { getPublishedArticles } from '@/lib/content/articles';

// Re-check published owner articles at most once a minute.
export const revalidate = 60;

export default async function Page() {
  const articles = await getPublishedArticles();
  return <BlogsView articles={articles} />;
}
