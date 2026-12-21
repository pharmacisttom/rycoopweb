/** The four news categories, in display order. NewsWorkflowService.php keeps the same list. */
export const NEWS_CATEGORIES = ['ประชาสัมพันธ์', 'ประกาศ', 'สินเชื่อ', 'การเงินและเงินฝาก'];
export const DEFAULT_NEWS_CATEGORY = NEWS_CATEGORIES[0];
export const NOTICE_CATEGORY = NEWS_CATEGORIES[1];

/** Names used before the four categories, so older news needs no change in the database. */
const OLD_NAMES = {
  'ข่าวสารทางการเงินและเงินปันผล': 'การเงินและเงินฝาก',
  'สาระน่ารู้การออมและการลงทุน': 'การเงินและเงินฝาก',
};
export const newsCategory = (name) => (NEWS_CATEGORIES.includes(name) ? name : OLD_NAMES[name] || DEFAULT_NEWS_CATEGORY);
export const newsCategoryPath = (name) => `/news?category=${encodeURIComponent(name)}`;
