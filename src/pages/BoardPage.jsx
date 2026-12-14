import { usePublicInformation } from '../context/PublicContentContext';
import React from 'react';
import { Building, Landmark } from 'lucide-react';

import SafeImage from '../components/common/SafeImage';
import './BoardPage.css';

// Public display wording only; the stored CMS position is not changed.
function publicPosition(position) {
  return String(position || '')
    .replace('รองประธานสหกรณ์', 'รองประธาน')
    .replace(/กรรมการและ(?=เลขานุการ|เหรัญญิก)/, '');
}

// Staff photos come in two proportions; mark the shorter ones so CSS can frame the head.
function markPhotoShape(event) {
  const { naturalWidth, naturalHeight } = event.currentTarget;
  event.currentTarget.dataset.shape = naturalWidth / naturalHeight > 0.7 ? 'short' : 'tall';
}

function PeopleGrid({ members, type }) {
  const isBoard = type === 'board';

  return (
    <div className={isBoard ? 'board-org-chart' : 'grid-3 staff-directory'}>
      {members.map((member) => {
        const isFeaturedLeader =
          (isBoard && member.position === 'ประธานกรรมการ') ||
          (!isBoard && ['ผู้จัดการ', 'ผู้จัดการสหกรณ์'].includes(member.position));

        const isOfficer = isBoard && /^รองประธาน|เลขานุการ|เหรัญญิก/.test(member.position || '');

        return (
          <article
            key={member.id}
            className={isBoard ? `board-person-card ${isFeaturedLeader ? 'board-person-chair' : ''} ${isOfficer ? 'board-person-officer' : ''}` : `surface-card staff-person-card ${isFeaturedLeader ? 'staff-person-manager' : ''}`}
            style={!isBoard ? {
              padding: '2rem',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              ...(isFeaturedLeader && {
                gridColumn: '1 / -1',
                width: 'min(100%, 380px)',
                justifySelf: 'center',
              }),
            } : undefined}
          >
            <div className={isBoard ? 'board-person-portrait' : 'staff-person-portrait'}>
              <SafeImage
                src={member.image}
                alt={`ภาพ ${member.name}`}
                loading="lazy"
                onLoad={isBoard ? undefined : markPhotoShape}
              />
            </div>
            {!isBoard && member.department && (
              <span className="badge badge-teal" style={{ marginBottom: '0.5rem' }}>
                {member.department}
              </span>
            )}
            <h3 className={isBoard ? 'board-person-name' : undefined}
              style={!isBoard ? {fontSize:'1.15rem',color:'var(--primary-900)',marginBottom:'0.35rem'} : undefined}>
              {member.name}
            </h3>
            <p className={isBoard ? 'board-person-position' : undefined}
              style={!isBoard ? {fontSize:'1rem',fontWeight:750,color:'#163B70',lineHeight:1.55,marginBottom:'0.75rem'} : undefined}>
              {isBoard ? publicPosition(member.position) : member.position}
            </p>
            {member.workplace && (
              <p className={isBoard ? 'board-person-workplace' : undefined}
                style={!isBoard ? {fontSize:'0.82rem',color:'var(--text-muted)',display:'flex',alignItems:'center',gap:'0.35rem'} : undefined}>
                <Building size={14} aria-hidden="true"/>
                <span>{member.workplace}</span>
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function PeopleDirectoryPage({ badge, title, subtitle, heading, Icon, members, type, toolbar, children, hideIntro = false }) {
  return (
    <div className="section">
      <div className="container">
        {!hideIntro && <div className="section-title-wrap">
          <span className="section-badge">{badge}</span>
          <h1 className="section-title">{title}</h1>
          <p className="section-subtitle">{subtitle}</p>
          <div className="section-line" />
        </div>}

        {hideIntro && type === 'board' && (
          <div className="section-title-wrap">
            <h1 id="board-directory-title" className="section-title">{title}</h1>
            <div className="section-line" />
          </div>
        )}
        {toolbar}
        <section aria-labelledby={hideIntro ? (type === 'board' ? 'board-directory-title' : undefined) : 'directory-heading'} aria-label={hideIntro && type !== 'board' ? heading : undefined}>
          {!hideIntro && <div className="board-directory-section-heading" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.65rem', marginBottom: '1.5rem' }}>
            <Icon size={25} color={type === 'board' ? 'var(--primary-600)' : 'var(--accent-teal-dark)'} aria-hidden="true" />
            <h2 id="directory-heading" style={{ fontSize: '1.5rem', color: 'var(--primary-900)' }}>{heading}</h2>
          </div>}
          <PeopleGrid members={members} type={type} />
        </section>
        {children}
      </div>
    </div>
  );
}

export default function BoardPage() {
  const { COOP_INFO, BOARD_MEMBERS, legacyReference } = usePublicInformation();
  const members = Array.isArray(BOARD_MEMBERS) ? BOARD_MEMBERS.filter(person=>person && typeof person === 'object') : [];
  const boardGroups = Array.isArray(legacyReference?.boardGroups) ? legacyReference.boardGroups.filter(Boolean) : [];
  const publishedSources = legacyReference?.sources?.board;
  // Public directory is intentionally fixed to term 39; earlier terms stay in CMS.
  const activeTerm = 'ชุดที่ 39';
  const selectedMembers = members.filter(person => person.term === activeTerm && person.status !== 'former');
  const formerMembers = members.filter(person => person.term === activeTerm && person.status === 'former');
  const activeGroups = boardGroups.filter(group => {
    if (group.term) return group.term === activeTerm;
    // Older groups have no explicit term; inherit it from their original members.
    const first = members.find(person => person.id === Number(group.members?.[0]?.[0]));
    return first?.term === activeTerm;
  });
  return (
    <PeopleDirectoryPage
      badge="คณะผู้บริหาร"
      hideIntro
      title="คณะกรรมการดำเนินการ ชุดที่ 39"
      subtitle={`ทำเนียบคณะกรรมการดำเนินการ ${COOP_INFO.nameTh}`}
      heading="คณะกรรมการดำเนินการ ชุดที่ 39"
      Icon={Landmark}
      members={selectedMembers}
      type="board"
      toolbar={selectedMembers.length === 0
        ? <p className="board-term-empty" role="status">ยังไม่มีรายชื่อกรรมการที่ดำรงตำแหน่งในชุดที่ 39 ที่เผยแพร่</p>
        : null}
    >
      {typeof publishedSources?.url==='string' && /^https:\/\//i.test(publishedSources.url) && <p className="board-source-note">แหล่งข้อมูลที่เผยแพร่: <a href={publishedSources.url} target="_blank" rel="noopener noreferrer">เอกสารอ้างอิงสหกรณ์</a>{publishedSources.checkedOn && <> · ตรวจเทียบ {publishedSources.checkedOn}</>}</p>}
      {activeGroups.map(group => (
        <section key={group.title} className="surface-card" style={{ padding: '1.5rem', marginBottom: '1rem' }}>
          <h2>{group.title}</h2>
          <div className="board-subcommittee-grid">{(Array.isArray(group.members) ? group.members : []).filter(([id]) => selectedMembers.some(member => member.id === Number(id))).map(([id, position]) => {
            const person=selectedMembers.find(member=>member.id===Number(id));
            return <article key={id} className="board-subcommittee-person">
              <div className="board-subcommittee-photo"><SafeImage src={person?.image} alt={`ภาพ ${person?.name||''}`} loading="lazy"/></div>
              <div><strong>{person?.name}</strong><span>{publicPosition(position)}</span></div>
            </article>;
          })}</div>
        </section>
      ))}
      {formerMembers.length > 0 && (
        <section className="surface-card" style={{padding:'1.5rem',marginBottom:'1rem'}}>
          <h2>ทำเนียบกรรมการพ้นตำแหน่ง {activeTerm}</h2>
          <div className="board-subcommittee-grid">{formerMembers.map(person=><article key={person.id} className="board-subcommittee-person"><div className="board-subcommittee-photo"><SafeImage src={person.image} alt={`ภาพ ${person.name}`} loading="lazy"/></div><div><strong>{person.name}</strong><span>{publicPosition(person.position)} · พ้นตำแหน่ง</span></div></article>)}</div>
        </section>
      )}
      {[["ที่ปรึกษาสหกรณ์", legacyReference?.advisors || []], ["คณะผู้ตรวจสอบกิจการสหกรณ์", legacyReference?.auditors || []]].map(([title, people]) => (
        <section key={title} className="surface-card" style={{ padding: '1.5rem', marginBottom: '1rem' }}>
          <h2>{title}</h2>
          {(Array.isArray(people) ? people : []).some(person => person?.[2])
            ? <div className="board-subcommittee-grid">{people.map(([name, position, photo], index) => <article key={index} className="board-subcommittee-person">
                {photo && <div className="board-subcommittee-photo"><SafeImage src={photo} alt={`ภาพ ${name}`} loading="lazy"/></div>}
                <div><strong>{name}</strong><span>{position}</span></div>
              </article>)}</div>
            : <ul>{(Array.isArray(people) ? people : []).map((person,index) => <li key={index}>{Array.isArray(person) ? person.slice(0, 2).join(' — ') : (person?.name || '') + ' — ' + (person?.position || '')}</li>)}</ul>}
        </section>
      ))}
    </PeopleDirectoryPage>
  );
}
