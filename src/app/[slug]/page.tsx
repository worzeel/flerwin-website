'use client';

import { useState, useEffect } from 'react';
import { Page } from '@/types';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import Link from 'next/link';
import { useParams } from 'next/navigation';

export default function PageView() {
  const params = useParams();
  const slug = params.slug as string;
  const [page, setPage] = useState<Page | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetchPage();
    fetchPages();
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchPage = async () => {
    // Try API first (server-side database)
    try {
      const response = await fetch(`/api/pages/slug/${slug}/`);
      if (response.ok) {
        const data = await response.json();
        setPage(data);
        setIsLoading(false);
        return;
      } else if (response.status === 404) {
        setNotFound(true);
        setIsLoading(false);
        return;
      }
    } catch (error) {
      console.log('API not available, trying static fallback');
    }
    
    // Fall back to static data if API is not available
    try {
      const { loadPagesData } = await import('@/lib/static-data');
      const staticPages = await loadPagesData();
      if (staticPages && staticPages.length > 0) {
        const foundPage = staticPages.find(p => p.slug === slug);
        if (foundPage) {
          setPage(foundPage);
          setIsLoading(false);
          return;
        }
      }
      setNotFound(true);
    } catch (error) {
      console.error('Failed to load page data:', error);
      setNotFound(true);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPages = async () => {
    // Try API first (server-side database)
    try {
      const response = await fetch('/api/pages/');
      if (response.ok) {
        const data = await response.json();
        setPages(data.filter((p: Page) => p.slug !== 'home'));
        return;
      }
    } catch (error) {
      console.log('API not available, trying static fallback');
    }
    
    // Fall back to static data if API is not available
    try {
      const { loadPagesData } = await import('@/lib/static-data');
      const staticPages = await loadPagesData();
      if (staticPages && staticPages.length > 0) {
        setPages(staticPages.filter((p: Page) => p.slug !== 'home'));
      }
    } catch (error) {
      console.error('Failed to load pages data:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (notFound || !page) {
    return (
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white shadow">
          <div className="max-w-6xl mx-auto px-4">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center space-x-8">
                <Link href="/" className="text-xl font-bold text-gray-900">
                  Flerwin Website
                </Link>
                <div className="hidden md:flex space-x-6">
                  {pages.map((p) => (
                    <Link
                      key={p.id}
                      href={`/${p.slug}`}
                      className="text-gray-600 hover:text-gray-900"
                    >
                      {p.title}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="flex items-center space-x-4">
                {process.env.NODE_ENV === 'development' && (
                  <Link
                    href="/admin"
                    className="text-sm text-gray-500 hover:text-gray-700"
                  >
                    Admin
                  </Link>
                )}
                {pages.length > 0 && (
                  <button
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    className="md:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  >
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      {isMobileMenuOpen ? (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      ) : (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                      )}
                    </svg>
                  </button>
                )}
              </div>
            </div>
            {isMobileMenuOpen && pages.length > 0 && (
              <div className="md:hidden border-t border-gray-200">
                <div className="px-2 pt-2 pb-3 space-y-1">
                  {pages.map((p) => (
                    <Link
                      key={p.id}
                      href={`/${p.slug}`}
                      className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-md"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {p.title}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </nav>

        <main className="max-w-6xl mx-auto px-4 py-16">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Page Not Found
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              The page you&apos;re looking for doesn&apos;t exist.
            </p>
            <Link
              href="/"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Go Home
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-8">
              <Link href="/" className="text-xl font-bold text-gray-900">
                Flerwin Website
              </Link>
              <div className="hidden md:flex space-x-6">
                {pages.map((p) => (
                  <Link
                    key={p.id}
                    href={`/${p.slug}`}
                    className={`${
                      p.slug === slug 
                        ? 'text-blue-600 font-medium' 
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {p.title}
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {process.env.NODE_ENV === 'development' && (
                <Link
                  href="/admin"
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  Admin
                </Link>
              )}
              {pages.length > 0 && (
                <button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="md:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    {isMobileMenuOpen ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    )}
                  </svg>
                </button>
              )}
            </div>
          </div>
          {isMobileMenuOpen && pages.length > 0 && (
            <div className="md:hidden border-t border-gray-200">
              <div className="px-2 pt-2 pb-3 space-y-1">
                {pages.map((p) => (
                  <Link
                    key={p.id}
                    href={`/${p.slug}`}
                    className={`block px-3 py-2 text-base font-medium rounded-md ${
                      p.slug === slug 
                        ? 'text-blue-600 bg-blue-50 font-medium' 
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {p.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <article className="bg-white rounded-lg shadow p-8">
          <div className="text-sm text-gray-500 mb-8">
            Last updated: {new Date(page.updated_at).toLocaleDateString()}
          </div>
          
          <div className="prose max-w-none">
            <MarkdownRenderer content={page.content} />
          </div>
        </article>
      </main>

      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="text-center text-gray-600">
            <p>&copy; 2025 Flerwin Website. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}