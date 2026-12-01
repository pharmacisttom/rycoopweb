import { usePublicInformation } from '../context/PublicContentContext';
import React from 'react';
import { UsersRound } from 'lucide-react';
import { PeopleDirectoryPage } from './BoardPage';


export default function BoardOfficerPage() {
  const { COOP_INFO, STAFF_MEMBERS, legacyReference } = usePublicInformation();
  const staff = Array.isArray(STAFF_MEMBERS)
    ? STAFF_MEMBERS.filter(person => person && typeof person === 'object')
      .map((person, index) => ({ ...person, _originalOrder: index }))
      .sort((a, b) => {
        const isManager = (person) => ['ผู้จัดการ', 'ผู้จัดการสหกรณ์'].includes(String(person.position || '').trim());
        return Number(isManager(b)) - Number(isManager(a)) || a._originalOrder - b._originalOrder;
      })
    : [];
  return (
    <PeopleDirectoryPage
      badge="ฝ่ายจัดการ"
      hideIntro
      title="ฝ่ายจัดการและเจ้าหน้าที่"
      subtitle={`รายชื่อฝ่ายจัดการและเจ้าหน้าที่ ${COOP_INFO.nameTh}`}
      heading="ฝ่ายจัดการและเจ้าหน้าที่"
      Icon={UsersRound}
      members={staff}
      type="staff"
    >
      <p style={{ marginTop: '1.5rem' }}>ข้อมูลอ้างอิงจาก <a href={legacyReference.sources.staff.url}>เว็บไซต์เดิมของสหกรณ์</a> ตรวจเทียบ {legacyReference.sources.staff.checkedOn}</p>
    </PeopleDirectoryPage>
  );
}
