'use client';

import { Page } from '@/types';

interface PageListProps {
  pages: Page[];
  onEdit: (page: Page) => void;
  onDelete: (id: number) => Promise<void>;
  onNew: () => void;
}

export default function PageList({ pages, onEdit, onDelete, onNew }: PageListProps) {
  const handleDelete = async (id: number, title: string) => {
    if (window.confirm(`Are you sure you want to delete "${title}"?`)) {
      await onDelete(id);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Pages</h2>
        <button
          onClick={onNew}
          className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
        >
          New Page
        </button>
      </div>

      {pages.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No pages yet. Create your first page!
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            {pages.map((page) => (
              <li key={page.id} className="px-6 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-medium text-gray-900">{page.title}</h3>
                      <div className="flex space-x-2">
                        <a
                          href={`/${page.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-900 text-sm"
                        >
                          View
                        </a>
                        <button
                          onClick={() => onEdit(page)}
                          className="text-indigo-600 hover:text-indigo-900 text-sm"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(page.id, page.title)}
                          className="text-red-600 hover:text-red-900 text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      /{page.slug} • Updated {new Date(page.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}