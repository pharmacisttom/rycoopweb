import { NOTICE_CATEGORY, newsCategoryPath } from './newsCategories';

/** Document categories that have their own place on the site and are left out of the document centre. */
export const GOVERNANCE_CATEGORY = 'นโยบาย';
/** The category's old name. Kept so the site works while the stored name is being renamed. */
export const LEGACY_GOVERNANCE_CATEGORY = 'ธรรมาภิบาล';
export const isGovernanceCategoryName = (name) => name === GOVERNANCE_CATEGORY || name === LEGACY_GOVERNANCE_CATEGORY;
export const GOVERNANCE_PATH = '/governance';
export const ANNOUNCEMENT_CATEGORY = 'ประกาศสหกรณ์';
/** The announcement files are listed on the news page under the category "ประกาศ". */
export const ANNOUNCEMENTS_PATH = newsCategoryPath(NOTICE_CATEGORY);

export const isGovernanceDoc = (doc) => isGovernanceCategoryName(doc?.category);
export const isAnnouncementDoc = (doc) => doc?.category === ANNOUNCEMENT_CATEGORY;
export const isCentreDoc = (doc) => !isGovernanceDoc(doc) && !isAnnouncementDoc(doc);

/** Where old links to a moved category should go. */
export const movedCategoryPath = (category) => ({
  [GOVERNANCE_CATEGORY]: GOVERNANCE_PATH,
  [LEGACY_GOVERNANCE_CATEGORY]: GOVERNANCE_PATH,
  [ANNOUNCEMENT_CATEGORY]: ANNOUNCEMENTS_PATH,
}[category] || null);

export const documentUrl = (id) => `/api/public/documents/${encodeURIComponent(id)}/download`;

/** Buddhist year written in a title, e.g. "ประกาศหลักเกณฑ์เงินกู้รถยนต์ 2568". */
export const titleYear = (title) => (/(25\d{2})(?!\d)/.exec(String(title || '')) || [])[1] || '';
