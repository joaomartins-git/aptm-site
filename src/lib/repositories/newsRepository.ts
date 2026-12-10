import { db } from '@/db';
import { news, newsImages } from '@/db/schema';
import { eq, asc, desc } from 'drizzle-orm'


export class NewsRepository {
  // Public: retrieve published articles only.
  async getPublishedNews() {
    return db
      .select()
      .from(news)
      .where(eq(news.isPublished, true))
      .orderBy(desc(news.publishedAt));
  }

  // Admin: retrieve all articles, including drafts.
  async getAllNews() {
    return db
      .select()
      .from(news)
      .orderBy(desc(news.createdAt));
  }

  // Retrieve an article and its gallery images.
  async getNewsById(id: string) {
    const result = await db
      .select()
      .from(news)
      .where(eq(news.id, id));

    const article = result[0];

    if (!article) {
      return null;
    }

    const images = await db
      .select()
      .from(newsImages)
      .where(eq(newsImages.newsId, id))
      .orderBy(asc(newsImages.sortOrder));

    return {
      ...article,
      images,
    };
  }

  // Public: retrieve a published article and its gallery.
  async getPublishedNewsById(id: string) {
    const result = await db
      .select()
      .from(news)
      .where(eq(news.id, id));

    const article = result[0];

    if (!article || !article.isPublished) {
      return null;
    }

    const images = await db
      .select()
      .from(newsImages)
      .where(eq(newsImages.newsId, id))
      .orderBy(asc(newsImages.sortOrder));

    return {
      ...article,
      images,
    };
  }
}

export const newsRepository = new NewsRepository();