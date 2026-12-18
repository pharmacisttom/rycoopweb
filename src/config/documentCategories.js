/** Document categories that have their own place on the site and are left out of the document centre. */
export const GOVERNANCE_CATEGORY = 'ธรรมาภิบาล';
export const GOVERNANCE_PATH = '/governance';
export const ANNOUNCEMENT_CATEGORY = 'ประกาศสหกรณ์';
export const ANNOUNCEMENTS_PATH = '/news?tab=announcements';
/** Notices staff write in the CMS menu "ประกาศสำคัญ". They are not files, so they have their own tab. */
export const IMPORTANT_PATH = '/news?tab=important';
export const importantPath = (id) => `${IMPORTANT_PATH}&id=${encodeURIComponent(id)}`;

export const isGovernanceDoc = (doc) => doc?.category === GOVERNANCE_CATEGORY;
export const isAnnouncementDoc = (doc) => doc?.category === ANNOUNCEMENT_CATEGORY;
export const isCentreDoc = (doc) => !isGovernanceDoc(doc) && !isAnnouncementDoc(doc);

/** Where old links to a moved category should go. */
export const movedCategoryPath = (category) => ({
  [GOVERNANCE_CATEGORY]: GOVERNANCE_PATH,
  [ANNOUNCEMENT_CATEGORY]: ANNOUNCEMENTS_PATH,
}[category] || null);

export const documentUrl = (id) => `/api/public/documents/${encodeURIComponent(id)}/download`;

/** Buddhist year written in a title, e.g. "ประกาศหลักเกณฑ์เงินกู้รถยนต์ 2568". */
export const titleYear = (title) => (/(25\d{2})(?!\d)/.exec(String(title || '')) || [])[1] || '';
