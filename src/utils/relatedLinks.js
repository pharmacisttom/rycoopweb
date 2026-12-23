import loanSchedule from '../assets/loan-schedule-2569.png';

/** Built-in list for the homepage card "สสธท. / หน่วยงานที่เกี่ยวข้อง", used until an admin saves their own. */
export const DEFAULT_RELATED_GROUPS = [
  { title: 'ตรวจสอบข้อมูล', links: [
    { label: 'ตรวจสอบข้อมูล สสธท. (ล้านที่ 1)', url: 'https://cpct.icoopsiam.com/login' },
    { label: 'ตรวจสอบข้อมูล กสธท. (ล้านที่ 2)', url: 'https://cpct.icoopsiam.com/login' },
    { label: 'ตรวจสอบข้อมูล สส.ชสอ. (6 แสน)', url: 'http://203.154.140.191/cmt/webportal/d/index.php' },
  ] },
  { title: 'แบบฟอร์ม', links: [
    { label: 'แบบฟอร์ม สสธท.', url: 'http://www.cpct.or.th/?cid=2128956' },
    { label: 'แบบฟอร์ม กสธท.', url: 'https://www.mtpf.or.th/' },
  ] },
  { title: 'ข้อมูลสหกรณ์', links: [
    { label: 'การถือหุ้นของสมาชิก', url: '/shareholding' },
    { label: 'จรรยาบรรณคณะกรรมการ', url: '/ethics#eth-board' },
    { label: 'จรรยาบรรณเจ้าหน้าที่สหกรณ์', url: '/ethics#eth-staff' },
    { label: 'กำหนดการยื่นคำขอกู้', url: loanSchedule },
  ] },
  { title: 'หน่วยงานที่เกี่ยวข้อง', links: [
    { label: 'กรมส่งเสริมสหกรณ์', url: 'https://cpd.go.th/index.php' },
    { label: 'กรมตรวจบัญชีสหกรณ์', url: 'https://www.cad.go.th/main.php?filename=index' },
    { label: 'สำนักงานสาธารณสุข จังหวัดระยอง', url: 'https://rayong.moph.go.th' },
  ] },
];

const IMAGE_URL = /\.(png|jpe?g|webp|gif|svg)(\?.*)?(#.*)?$/i;
/** A link to a picture file: it opens in a new tab like any other file. */
export const isImageUrl = (url) => typeof url === 'string' && IMAGE_URL.test(url.trim());

/** A page of this site (opened by the router) versus a web address or a file (opened in a new tab). */
export const isRouterPath = (url) => typeof url === 'string' && url.startsWith('/') && !url.startsWith('//')
  && !/^\/(app|api|storage|assets|src)\//.test(url);

export const LOAN_SCHEDULE_LABEL = 'กำหนดการยื่นคำขอกู้';
/** The picture of the loan schedule: the admin's saved link wins over the built-in picture. */
export function loanScheduleImage(groups) {
  const saved = (groups || []).flatMap((g) => g.links || [])
    .find((l) => l.label === LOAN_SCHEDULE_LABEL && isImageUrl(l.url));
  return saved ? saved.url.trim() : loanSchedule;
}

/** Keeps only well-formed groups from the API; null when nothing usable is saved. */
export function usableGroups(groups) {
  if (!Array.isArray(groups)) return null;
  const clean = groups
    .filter((g) => g && typeof g.title === 'string' && Array.isArray(g.links))
    .map((g) => ({ title: g.title, links: g.links.filter((l) => l && typeof l.label === 'string' && typeof l.url === 'string') }))
    .filter((g) => g.links.length);
  return clean.length ? clean : null;
}
