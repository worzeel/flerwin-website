import { Page } from '@/types';

// Static fallback data - now empty since we use live database
const pagesData: Page[] = [];

// Function to load pages data - now just returns empty array as ultimate fallback
// The main application should use API calls to get live data from the database
export async function loadPagesData(): Promise<Page[]> {
  // In a server environment, this should not be needed as API calls should work
  // This is kept as an ultimate fallback to prevent crashes
  console.warn('Using static fallback - API calls should be working in server environment');
  return pagesData;
}

export { pagesData };