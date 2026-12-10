import { newsRepository } from "@/lib/repositories/newsRepository";

export class NewsService {
  // Used by the public news listing.
  async getLatestNews() {
    return newsRepository.getPublishedNews();
  }

  // Used by the public article page.
  async getNewsById(id: string) {
    return newsRepository.getPublishedNewsById(id);
  }

  // Used by the admin area.
  async getAllNewsForAdmin() {
    return newsRepository.getAllNews();
  }

  // Used when an administrator needs to inspect an article.
  async getNewsByIdForAdmin(id: string) {
    return newsRepository.getNewsById(id);
  }
}

export const newsService = new NewsService();
