import { NextRequest, NextResponse } from 'next/server';
import { pageQueries } from '@/lib/db';

export async function GET() {
  try {
    const pages = pageQueries.getAll().all();
    return NextResponse.json(pages);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch pages' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { slug, title, content } = await request.json();
    
    if (!slug || !title || !content) {
      return NextResponse.json(
        { error: 'Slug, title, and content are required' },
        { status: 400 }
      );
    }

    const result = pageQueries.create().run(slug, title, content);
    const newPage = pageQueries.getBySlug().get(slug);
    
    return NextResponse.json(newPage, { status: 201 });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return NextResponse.json(
        { error: 'A page with this slug already exists' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create page' },
      { status: 500 }
    );
  }
}