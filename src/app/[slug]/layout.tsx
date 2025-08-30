import { getDb, pageQueries, Page } from '@/lib/db';

export async function generateStaticParams() {
  try {
    // Get pages from database at build time for static generation
    const pages = pageQueries.getAll().all() as Page[];
    return pages.map((page) => ({ slug: page.slug }));
  } catch (error) {
    console.warn('Could not generate static params from database:', error);
    // Return empty array if database is not accessible during build
    // Pages will be generated on-demand during runtime
    return [];
  }
}

export default function SlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}