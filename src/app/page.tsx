'use client';

import { useState, useEffect } from 'react';
import { Page } from '@/types';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import Link from 'next/link';

export default function HomePage() {
  const [pages, setPages] = useState<Page[]>([]);
  const [homeContent, setHomeContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      // Try API first (server-side database)
      try {
        const response = await fetch('/api/pages/');
        if (response.ok) {
          const data = await response.json();
          const homePageData = data.find((p: Page) => p.slug === 'home');
          if (homePageData) {
            setHomeContent(homePageData.content);
            setPages(data.filter((p: Page) => p.slug !== 'home'));
          } else {
            setPages(data);
          }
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
          const homePageData = staticPages.find((p: Page) => p.slug === 'home');
          if (homePageData) {
            setHomeContent(homePageData.content);
            setPages(staticPages.filter((p: Page) => p.slug !== 'home'));
          } else {
            setPages(staticPages);
          }
        }
      } catch (error) {
        console.error('Failed to load any data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadData();
  }, []);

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
                {pages.map((page) => (
                  <Link
                    key={page.id}
                    href={`/${page.slug}`}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    {page.title}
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
                {pages.map((page) => (
                  <Link
                    key={page.id}
                    href={`/${page.slug}`}
                    className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-md"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {page.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="space-y-8">
          {homeContent ? (
            <div className="bg-white rounded-lg shadow p-8">
              <div className="prose max-w-none">
                <MarkdownRenderer content={homeContent} />
              </div>
            </div>
          ) : (
            <div className="text-center py-16">
              <h1 className="text-4xl font-bold text-gray-900 mb-4">
                Welcome to Flerwin Website
              </h1>
              <p className="text-xl text-gray-600 mb-8">
                {pages.length === 0 ? 'No pages have been created yet.' : 'Browse the pages using the navigation above.'}
              </p>
              <Link
                href="/admin"
                className="inline-block px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Go to Admin Panel
              </Link>
            </div>
          )}
        </div>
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