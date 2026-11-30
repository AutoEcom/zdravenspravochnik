export {
  getDoctorBySlug,
  getDoctorsBySpecialty,
  getSpecialtyDoctorCities,
  getDoctorsBySpecialtyAndCity,
  getDoctorsInCity,
  getFeaturedDoctors,
} from "@/lib/supabase/queries/doctors"
export {
  getFacilitiesInCity,
  getFacilityBySlug,
  getFeaturedFacilities,
} from "@/lib/supabase/queries/facilities"
export {
  ARTICLE_PAGE_SIZE,
  getArticleBySlug,
  getArticleCatalog,
  getArticleStats,
  getCategoryBySlug,
  getPublishedArticles,
  getPublishedArticlesPage,
  getPublishedCountsByCategory,
  getReadingDigest,
  getRelatedArticles,
} from "@/lib/supabase/queries/articles"
export { getLatestNews, getNewsBySlug, getPublishedNewsPage, getRelatedNews, NEWS_PAGE_SIZE } from "@/lib/supabase/queries/news"
export { getSpecialties } from "@/lib/supabase/queries/specialties"
export { getCities } from "@/lib/supabase/queries/cities"
export {
  getPublishedCounts,
  getPublishedDoctors,
  getPublishedFacilities,
  searchDirectory,
  searchDoctors,
  searchFacilities,
} from "@/lib/supabase/queries/search"
