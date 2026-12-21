/**
 * Picks the chairperson shown on the homepage from the board list that staff edit in the admin
 * ("ข้อมูลสาธารณะ" > กรรมการ). The role is read from `position`, because `is_chairperson` is a legacy field.
 * Returns { name, position, image } or null (the page then keeps its built-in photo and name).
 */
const CHAIR_POSITION = 'ประธานกรรมการ';

const isSafeImage = (value) => typeof value === 'string'
  && ['/storage/uploads/', '/uploads/', '/assets/'].some((prefix) => value.startsWith(prefix))
  && /^[a-zA-Z0-9_./-]+$/.test(value)
  && /\.(jpe?g|png|webp)$/i.test(value)
  && !value.includes('..')
  && !value.includes('//');

// "ชุดที่ 39" -> 39 (0 when there is no number)
const termNumber = (term) => Number((String(term ?? '').match(/\d+/) || [0])[0]);

export function pickCurrentChair(members) {
  if (!Array.isArray(members)) return null;
  const chairs = members.filter((m) => m && typeof m === 'object'
    && String(m.position ?? '').trim() === CHAIR_POSITION
    && String(m.name ?? '').trim() !== ''
    && m.status !== 'former'
    && isSafeImage(m.image));
  if (!chairs.length) return null;
  const rank = (m) => [m.status === 'active' ? 1 : 0, termNumber(m.term)];
  chairs.sort((a, b) => {
    const [aActive, aTerm] = rank(a);
    const [bActive, bTerm] = rank(b);
    return (bActive - aActive) || (bTerm - aTerm);
  });
  const chair = chairs[0];
  return { name: String(chair.name).trim().replace(/\s+/g, ' '), position: CHAIR_POSITION, image: chair.image };
}
