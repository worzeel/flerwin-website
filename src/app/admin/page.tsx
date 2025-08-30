'use client';

import { useState, useEffect } from 'react';
import { Page } from '@/types';
import PageList from '@/components/PageList';
import PageEditor from '@/components/PageEditor';

type View = 'list' | 'edit' | 'new';

export default function AdminPage() {
  const [pages, setPages] = useState<Page[]>([]);
  const [currentView, setCurrentView] = useState<View>('list');
  const [editingPage, setEditingPage] = useState<Page | undefined>();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchPages();
  }, []);

  const fetchPages = async () => {
    try {
      const response = await fetch('/api/pages/');
      if (response.ok) {
        const data = await response.json();
        setPages(data);
      }
    } catch (error) {
      console.error('Failed to fetch pages:', error);
    }
  };

  const handleSave = async (pageData: { slug: string; title: string; content: string }) => {
    setIsLoading(true);
    try {
      const url = editingPage ? `/api/pages/${editingPage.id}` : '/api/pages/';
      const method = editingPage ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pageData),
      });

      if (response.ok) {
        await fetchPages();
        setCurrentView('list');
        setEditingPage(undefined);
      } else {
        const error = await response.json();
        alert(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Failed to save page:', error);
      alert('Failed to save page');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const response = await fetch(`/api/pages/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        await fetchPages();
      } else {
        const error = await response.json();
        alert(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Failed to delete page:', error);
      alert('Failed to delete page');
    }
  };

  const handleEdit = (page: Page) => {
    setEditingPage(page);
    setCurrentView('edit');
  };

  const handleNew = () => {
    setEditingPage(undefined);
    setCurrentView('new');
  };

  const handleCancel = () => {
    setEditingPage(undefined);
    setCurrentView('list');
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Website Administration</h1>
            <p className="text-sm text-gray-600 mt-1">Local Development Mode</p>
          </div>
          <nav className="mt-4">
            <button
              onClick={() => setCurrentView('list')}
              className={`mr-4 px-4 py-2 rounded-md ${
                currentView === 'list' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Pages
            </button>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
            >
              View Site
            </a>
          </nav>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          {currentView === 'list' && (
            <PageList
              pages={pages}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onNew={handleNew}
            />
          )}

          {(currentView === 'edit' || currentView === 'new') && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                {currentView === 'edit' ? 'Edit Page' : 'New Page'}
              </h2>
              <PageEditor
                page={editingPage}
                onSave={handleSave}
                onCancel={handleCancel}
                isLoading={isLoading}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}