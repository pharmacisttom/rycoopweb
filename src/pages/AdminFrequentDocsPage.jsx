import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminPageHeader, AdminCard, AdminErrorState, AdminEmptyState } from '../components/admin/AdminUI';
import { memberAdminApi } from '../services/memberAdminApi';
import { showError } from '../utils/swal';
import './AdminHeroSlidesPage.css';
import './AdminFrequentDocsPage.css';

const LIMIT = 7;

export default function AdminFrequentDocsPage() {
  const [docs, setDocs] = useState([]);
  const [ids, setIds] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([memberAdminApi('/api/public/documents'), memberAdminApi('/api/public/frequent-documents')])
      .then(([d, f]) => { if (active) { setDocs(d.data); setIds(f.data.ids); } })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  // Deleted or hidden documents drop out of the list, and out of the next save.
  const chosen = ids.map((id) => docs.find((d) => d.id === id)).filter(Boolean);
  const chosenIds = chosen.map((d) => d.id);

  async function save(next) {
    setBusy(true);
    try {
      await memberAdminApi('/api/admin/frequent-documents', { data: { ids: next } });
      setIds(next);
    } catch (e) {
      showError('บันทึกไม่สำเร็จ', e.message);
    } finally {
      setBusy(false);
    }
  }

  function move(index, step) {
    const next = [...chosenIds];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    save(next);
  }

  const term = search.trim().toLowerCase();
  const matches = docs.filter((d) => !term || `${d.title} ${d.category}`.toLowerCase().includes(term));
  const categories = [...new Set(matches.map((d) => d.category))];

  return (
    <section className="admin-module hs-admin">
      <AdminPageHeader
        title="เอกสารใช้บ่อย"
        description="เลือกไฟล์จากศูนย์เอกสารให้ขึ้นในแท็บ “ใช้บ่อย” บนหน้าแรก ไม่ต้องอัปโหลดซ้ำ"
        actions={<Link className="acc-btn" to="/">ดูหน้าแรก</Link>}
      />
      {error && <AdminErrorState message={error} />}
      {loading && <p role="status">กำลังโหลดข้อมูล...</p>}

      {!loading && !error && (
        <>
          <AdminCard title={`ที่เลือกไว้ (${chosen.length}/${LIMIT}) บนสุดแสดงก่อน`}>
            {chosen.length === 0 ? <AdminEmptyState>ยังไม่ได้เลือก แท็บ “ใช้บ่อย” จะยังไม่ขึ้นบนหน้าแรก</AdminEmptyState> : (
              <ol className="fd-chosen">
                {chosen.map((d, i) => (
                  <li key={d.id}>
                    <span><strong>{d.title}</strong><small>{d.category}</small></span>
                    <div className="hs-actions">
                      <button type="button" className="acc-btn" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={`เลื่อน ${d.title} ขึ้น`}>▲</button>
                      <button type="button" className="acc-btn" disabled={busy || i === chosen.length - 1} onClick={() => move(i, 1)} aria-label={`เลื่อน ${d.title} ลง`}>▼</button>
                      <button type="button" className="acc-btn" disabled={busy} onClick={() => save(chosenIds.filter((id) => id !== d.id))}>เอาออก</button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </AdminCard>

          <AdminCard title="เอกสารทั้งหมด (ติ๊กเพื่อเพิ่มเข้าแท็บใช้บ่อย)">
            <input className="form-control" type="search" placeholder="ค้นหาชื่อเอกสาร" aria-label="ค้นหาชื่อเอกสาร" value={search} onChange={(e) => setSearch(e.target.value)} />
            {categories.map((category) => (
              <fieldset key={category} className="fd-group">
                <legend>{category}</legend>
                {matches.filter((d) => d.category === category).map((d) => {
                  const on = chosenIds.includes(d.id);
                  return (
                    <label key={d.id} className="hs-check">
                      <input type="checkbox" checked={on} disabled={busy || (!on && chosen.length >= LIMIT)}
                        onChange={() => save(on ? chosenIds.filter((id) => id !== d.id) : [...chosenIds, d.id])} />
                      {d.title}
                    </label>
                  );
                })}
              </fieldset>
            ))}
          </AdminCard>
        </>
      )}
    </section>
  );
}
