export interface User {
  id: number;
  username: string;
  created_at: string;
}

export interface Page {
  id: number;
  slug: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}