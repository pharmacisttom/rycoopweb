import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { memberAdminApi } from '../../services/memberAdminApi';
import { AdminCard, AdminDataTable, AdminErrorState, AdminStatusBadge } from './AdminUI';

export default function PrOfficerWorkspace() {
  const { can }=useAuth(); const readNews=can('news.view'); const [news,setNews]=useState([]),[mfa,setMfa]=useState(null);
  const [loading,setLoading]=useState(true),[error,setError]=useState(''),[busy]=useState(false),[revision,setRevision]=useState(0);
  useEffect(()=>{const c=new AbortController();setLoading(true);setError('');
    Promise.all([readNews?memberAdminApi('/api/admin/news',{signal:c.signal}):Promise.resolve({data:[]}),memberAdminApi('/api/auth/mfa/status',{signal:c.signal})])
      .then(([n,m])=>{if(!Array.isArray(n.data))throw new Error('ข้อมูลเนื้อหาจาก API ไม่ครบถ้วน');setNews(n.data);setMfa(m);})
      .catch(e=>{if(e.name!=='AbortError')setError(e.message);}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();
  },[revision,readNews]);
  const recent=[...news.map(n=>({...n,activity_key:`news-${n.id}`,kind:'ข่าว / กิจกรรม',state:n.workflow_status||n.status}))].sort((a,b)=>String(b.updated_at||b.created_at||'').localeCompare(String(a.updated_at||a.created_at||''))).slice(0,10);
  return <>
    <AdminCard title="พื้นที่ประชาสัมพันธ์" description="ข่าว อัลบั้มกิจกรรม และสไลด์โชว์ใช้รายการข่าวและภาพชุดเดียวกัน">
      <div className="admin-actions">{can('news.view')&&<Link className="acc-btn primary" to="/admin/content?tab=news">ข่าว / อัลบั้มกิจกรรม / สไลด์โชว์</Link>}{can('faqs.view')&&<Link className="acc-btn" to="/admin/content?tab=faqs">คำถามที่พบบ่อย</Link>}{(can('coop_info.view')||can('people.view'))&&<Link className="acc-btn" to="/admin/public-content">ข้อมูลเว็บไซต์ที่ได้รับอนุมัติ</Link>}<button className="acc-btn" disabled={busy||loading} onClick={()=>setRevision(v=>v+1)}>โหลดข้อมูลล่าสุด</button></div>
      {mfa&&<p>2FA: {mfa.enrolled?'ลงทะเบียนแล้ว':'ต้องลงทะเบียน'} · รหัสกู้คืนคงเหลือ {mfa.recovery_codes_remaining} · เก็บรหัสกู้คืนส่วนตัว ห้ามส่ง OTP หรือ secret ให้ผู้อื่น</p>}
    </AdminCard>
    {error&&<AdminErrorState message={error} onRetry={()=>setRevision(v=>v+1)}/>}
    {loading&&<p role="status">กำลังโหลดข้อมูลจริง…</p>}
    {!loading&&!error&&<>
      <AdminCard title="ข่าวและกิจกรรม" description={`ฉบับร่าง ${news.filter(n=>n.workflow_status==='draft').length} · ส่งตรวจ ${news.filter(n=>n.workflow_status==='submitted').length} · เผยแพร่ ${news.filter(n=>n.workflow_status==='published').length} (นับจากรายการ API)`}>
        <AdminDataTable label="ข่าวประชาสัมพันธ์ล่าสุด" rows={news.slice(0,10)} columns={[{key:'title',label:'ชื่อเรื่อง'},{key:'workflow_status',label:'สถานะ',render:n=><AdminStatusBadge status={n.workflow_status}/>}]}/>
      </AdminCard>
      <AdminCard title="กิจกรรมเนื้อหาล่าสุด" description="วันที่จากรายการข่าว ไม่ใช่บันทึกความปลอดภัยของระบบ"><AdminDataTable label="กิจกรรมเนื้อหาล่าสุด" rowKey="activity_key" rows={recent} columns={[{key:'title',label:'เนื้อหา'},{key:'kind',label:'ประเภท'},{key:'state',label:'สถานะ',render:r=><AdminStatusBadge status={r.state}/>},{key:'updated_at',label:'วันที่',render:r=>r.updated_at||r.created_at||'—'}]}/></AdminCard>
    </>}
  </>;
}
