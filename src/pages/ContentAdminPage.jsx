import { AdminPageHeader, AdminCard, AdminEmptyState, AdminErrorState, AdminModal, AdminStatusBadge } from '../components/admin/AdminUI';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { memberAdminApi } from '../services/memberAdminApi';
import RichTextEditor from '../components/common/RichTextEditor';
import RichTextContent from '../components/common/RichTextContent';
import NewsGalleryEditor from '../components/common/NewsGalleryEditor';
import ActivitySlideshow from '../components/common/ActivitySlideshow';
import { normalizeGallery } from '../utils/news';
import { DEFAULT_NEWS_CATEGORY, NEWS_CATEGORIES, newsCategory } from '../config/newsCategories';
import './ContentAdminPage.css';
import { showConfirm, showDeleteConfirm, showSuccess, showError, showToast } from '../utils/swal';
const empty={title:'',category:DEFAULT_NEWS_CATEGORY,excerpt:'',content:'',image:'',workflow_status:'draft',gallery_images:[]};
export default function ContentAdminPage(){
 const [dragId,setDragId]=useState(null),[overId,setOverId]=useState(null);
 const {can}=useAuth();const [params,setParams]=useSearchParams();
 const tab=params.get('tab')==='faqs'?'faqs':'news';const allowed=can(`${tab}.view`);
 const [readingImages,setReadingImages]=useState(false),[items,setItems]=useState([]),[edit,setEdit]=useState(null),[preview,setPreview]=useState(null),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[message,setMessage]=useState(''),[revision,setRevision]=useState(0),[loadFailed,setLoadFailed]=useState(false);
 useEffect(()=>{setItems([]);},[tab]);
 useEffect(()=>{if(!allowed){setLoading(false);return;}const c=new AbortController();setLoading(true);setError('');setLoadFailed(false);setEdit(null);
 memberAdminApi(tab==='news'?'/api/admin/news':'/api/admin/faqs',{signal:c.signal}).then(r=>{if(!Array.isArray(r.data))throw new Error('ข้อมูลรายการไม่ครบถ้วน');setItems(r.data.map(item=>tab==='news'?{...item,category:newsCategory(item.category),gallery_images:normalizeGallery(item.gallery_images)}:item));}).catch(e=>{if(e.name!=='AbortError'){setError(e.message);setLoadFailed(true);}}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();},[tab,allowed,revision]);
 async function save(e){e.preventDefault();if(readingImages)return;setBusy(true);setError('');try{
 const path=`/api/admin/${tab}${edit.id?`/${edit.id}/update`:''}`;
 await memberAdminApi(path,{data:edit});setEdit(null);
 const successMsg = tab==='news'?'บันทึกร่าง / ส่งตรวจแล้ว ยังไม่เผยแพร่':'บันทึกคำถามแล้ว';
 setMessage(successMsg);
 showSuccess('บันทึกสำเร็จ!', successMsg);
 setRevision(v=>v+1);
 }catch(e){setError(e.message);showError('เกิดข้อผิดพลาด', e.message);}finally{setBusy(false);}}
 async function disable(item){
  const confirmed = await showDeleteConfirm('ยืนยันปิดรายการ?', `ต้องการปิดรายการ "${item.title || item.question}" หรือไม่?`);
  if(!confirmed)return;
  setBusy(true);setError('');try{
   await memberAdminApi(`/api/admin/${tab}/${item.id}/delete`,{data:{version:item.version}});
   setEdit(null);setPreview(null);
   setMessage('ปิดรายการแล้ว');
   showSuccess('ปิดรายการแล้ว', `รายการถูกปิดการแสดงผลเรียบร้อยแล้ว`);
   setRevision(v=>v+1);
  }catch(e){setError(e.message);showError('เกิดข้อผิดพลาด', e.message);}finally{setBusy(false);}}
 async function publish(item){
  const confirmed = await showConfirm('ยืนยันเผยแพร่?', 'ตรวจสอบตัวอย่างข่าวแล้ว และยืนยันเผยแพร่สู่หน้าเว็บหรือไม่?');
  if(!confirmed)return;
  setBusy(true);setError('');try{
   await memberAdminApi(`/api/admin/news/${item.id}/publish`,{data:{version:item.version}});
   setPreview(null);
   setMessage('เผยแพร่ข่าวแล้ว');
   showSuccess('เผยแพร่สำเร็จ!', 'ข่าวได้รับการเผยแพร่สู่หน้าเว็บไซต์เรียบร้อยแล้ว');
   setRevision(v=>v+1);
  }catch(e){setError(e.message);showError('เกิดข้อผิดพลาด', e.message);}finally{setBusy(false);}}

 // News only: the order saved here is the order members see on the site.
 const sortable=tab==='news'&&can('news.update');
 // The category filter lives in the address, so a filtered list can be reloaded or linked to.
 const cat=NEWS_CATEGORIES.includes(params.get('category'))?params.get('category'):'';
 const shown=tab==='news'&&cat?items.filter(item=>item.category===cat):items;
 const setCat=name=>{setParams(name?{tab:'news',category:name}:{tab:'news'});};
 async function reorder(id,targetId){
  if(busy||id===null||targetId===undefined||id===targetId)return;
  const list=[...items],from=list.findIndex(item=>item.id===id),to=list.findIndex(item=>item.id===targetId);
  if(from<0||to<0)return;
  list.splice(to,0,...list.splice(from,1));
  setItems(list);setBusy(true);setError('');setMessage('กำลังบันทึกลำดับ…');
  try{await memberAdminApi('/api/admin/news/order',{data:{ids:list.map(item=>Number(item.id))}});setMessage('บันทึกลำดับแล้ว');showSuccess('บันทึกลำดับแล้ว','หน้าเว็บจะเรียงตามนี้');}
  catch(e){setMessage('');setError(e.message);showError('จัดลำดับไม่สำเร็จ',e.message);setRevision(v=>v+1);}
  finally{setBusy(false);}}
 const dragRow=item=>!sortable?{}:{
  draggable:!busy&&!edit,
  style:{cursor:'grab',opacity:dragId===item.id?.45:1,background:overId===item.id?'rgba(37,99,235,.12)':undefined},
  onDragStart:e=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(item.id));setDragId(item.id);},
  onDragOver:e=>{if(dragId!==null){e.preventDefault();setOverId(item.id);}},
  onDrop:e=>{e.preventDefault();reorder(dragId,item.id);setDragId(null);setOverId(null);},
  onDragEnd:()=>{setDragId(null);setOverId(null);},
 };
 const addedDate=value=>value?new Date(String(value).replace(' ','T')).toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric'}):'-';
 async function handleReload(){
  if(edit){
   const confirmed = await showConfirm('ทิ้งข้อมูลที่ยังไม่บันทึก?', 'มีข้อมูลที่ยังไม่ได้บันทึก ต้องการทิ้งการแก้ไขแล้วโหลดล่าสุดใช่หรือไม่?');
   if(!confirmed)return;
  }
  setRevision(v=>v+1);
 }
 async function handleTabChange(t){
  if(edit){
   const confirmed = await showConfirm('เปลี่ยนหมวดข้อมูล?', 'มีข้อมูลที่ยังไม่ได้บันทึก ต้องการเปลี่ยนหมวดหรือไม่?');
   if(!confirmed)return;
  }
  setParams({tab:t});setPreview(null);
 }
 const isNews=tab==='news';
 const closed=item=>isNews?item.workflow_status==='archived':item.status==='inactive';
 function openEdit(item){setEdit(item);window.scrollTo({top:0});}
 return <section className="admin-module ca-page">
 <AdminPageHeader title="จัดการข่าวและคำถาม" description={isNews?'บันทึกร่าง ส่งตรวจ และตรวจตัวอย่างก่อนเผยแพร่':'คำถามและคำตอบที่แสดงบนเว็บไซต์'} actions={<>
  <button type="button" className="acc-btn" disabled={busy||loading} onClick={handleReload}>โหลดข้อมูลล่าสุด</button>
  {allowed&&!loadFailed&&can(`${tab}.create`)&&<button type="button" className="acc-btn primary" disabled={busy||loading||readingImages} onClick={()=>openEdit(isNews?{...empty,category:cat||DEFAULT_NEWS_CATEGORY}:{question:'',answer:''})}>เพิ่ม{isNews?'ข่าว':'คำถาม'}</button>}
 </>}/>
 <div className="ca-tabs" role="group" aria-label="เลือกหมวด">{['news','faqs'].filter(t=>can(`${t}.view`)).map(t=><button type="button" className={`acc-btn${t===tab?' primary':''}`} aria-pressed={t===tab} key={t} disabled={busy||readingImages} onClick={()=>handleTabChange(t)}>{t==='news'?'ข่าวประชาสัมพันธ์':'คำถามที่พบบ่อย'}</button>)}</div>
 {error&&<AdminErrorState message={error}/>}{message&&<p role="status">{message}</p>}
 {!allowed?<p>ไม่มีสิทธิ์ในหมวดนี้</p>:loading&&!items.length?<p role="status">กำลังโหลด…</p>:loadFailed?null:<>
 {edit&&<AdminCard title={`${edit.id?'แก้ไข':'เพิ่ม'}${isNews?'ข่าว':'คำถาม'}`}><form className="ca-form" onSubmit={save}>
  {isNews&&edit.id&&<p className="ca-note">บันทึกแล้วข่าวนี้จะถูกพักจากหน้าเว็บ จนกว่าจะเผยแพร่อีกครั้ง</p>}
  <label className="admin-field">{isNews?'หัวข้อข่าว':'คำถาม'}<input required className="form-control" value={isNews?edit.title:edit.question} onChange={e=>setEdit({...edit,[isNews?'title':'question']:e.target.value})}/></label>
  {!isNews&&<label className="admin-field">สถานะ<select className="form-control" aria-label="สถานะ" value={edit.status||'active'} onChange={e=>setEdit({...edit,status:e.target.value})}><option value="active">ใช้งาน</option><option value="inactive">ปิดใช้งาน</option></select></label>}
  {isNews&&<><label className="admin-field">หมวดหมู่<select required className="form-control" value={edit.category} onChange={e=>setEdit({...edit,category:e.target.value})}>{NEWS_CATEGORIES.map(name=><option key={name} value={name}>{name}</option>)}</select></label><label className="admin-field">คำโปรย<textarea className="form-control" rows={3} value={edit.excerpt||''} onChange={e=>setEdit({...edit,excerpt:e.target.value})}/></label></>}
  {isNews&&<NewsGalleryEditor newsId={edit.id} images={edit.gallery_images||[]} disabled={busy||readingImages} onBusyChange={setReadingImages} onChange={gallery_images=>setEdit(previous=>({...previous,gallery_images}))}/>}
  <RichTextEditor key={edit.id||'new'} value={isNews?edit.content:edit.answer} onChange={value=>setEdit(previous=>previous&&({...previous,[isNews?'content':'answer']:value}))}/>
  {isNews&&<label className="admin-field">สถานะ<select className="form-control" value={edit.workflow_status} onChange={e=>setEdit({...edit,workflow_status:e.target.value})}><option value="draft">ร่าง</option><option value="submitted">ส่งตรวจเพื่อเผยแพร่</option></select></label>}
  <div className="admin-actions"><button className="acc-btn primary" disabled={busy||readingImages}>บันทึก</button><button type="button" className="acc-btn" disabled={busy||readingImages} onClick={()=>setEdit(null)}>ยกเลิก</button></div>
 </form></AdminCard>}
 <AdminCard title={isNews?(cat?`ข่าวหมวด “${cat}” (${shown.length} จาก ${items.length} รายการ)`:`ข่าวทั้งหมด (${items.length} รายการ)`):`คำถามทั้งหมด (${items.length} รายการ)`} description={sortable&&shown.length>1?'ลากแถว หรือกด ▲▼ เพื่อจัดลำดับ ระบบบันทึกให้ทันที ข่าวใหม่จะขึ้นบนสุด':undefined}>
  {isNews&&items.length>0&&<div className="ca-cats" role="group" aria-label="กรองข่าวตามหมวดหมู่">{['',...NEWS_CATEGORIES].map(name=><button type="button" key={name||'all'} className={`acc-btn${name===cat?' primary':''}`} aria-pressed={name===cat} disabled={busy} onClick={()=>setCat(name)}>{name||'ทั้งหมด'} <span className="ca-count">{name?items.filter(item=>item.category===name).length:items.length}</span></button>)}</div>}
  {!items.length?<AdminEmptyState>ยังไม่มีรายการ</AdminEmptyState>:!shown.length?<AdminEmptyState>ยังไม่มีข่าวในหมวดนี้ กด “เพิ่มข่าว” เพื่อเพิ่ม</AdminEmptyState>:<ul className="ca-list">{shown.map((item,index)=><li key={item.id} {...dragRow(item)}>
   {sortable&&<div className="ca-order"><button type="button" className="acc-btn" disabled={busy||index===0} onClick={()=>reorder(item.id,shown[index-1]?.id)} aria-label={`เลื่อน ${item.title} ขึ้น`}>▲</button><button type="button" className="acc-btn" disabled={busy||index===shown.length-1} onClick={()=>reorder(item.id,shown[index+1]?.id)} aria-label={`เลื่อน ${item.title} ลง`}>▼</button></div>}
   <div className="ca-info"><strong>{item.title||item.question}</strong>{isNews&&<span className="ca-meta"><b className={`ca-chip ca-chip--${NEWS_CATEGORIES.indexOf(item.category)}`}>{item.category}</b>{addedDate(item.created_at)}</span>}</div>
   <div className="ca-status"><AdminStatusBadge status={item.workflow_status||(item.status==='inactive'?'inactive':'active')}/></div>
   <div className="ca-actions">
    {isNews&&can('news.publish')&&item.workflow_status==='submitted'&&<button type="button" className="acc-btn primary" disabled={busy||readingImages} onClick={()=>setPreview(item)}>ตรวจและเผยแพร่</button>}
    <button type="button" className="acc-btn" onClick={()=>setPreview(item)}>ดูตัวอย่าง</button>
    {can(`${tab}.update`)&&<button type="button" className="acc-btn" disabled={busy||readingImages} onClick={()=>openEdit({...item,workflow_status:item.workflow_status==='submitted'?'submitted':'draft'})}>แก้ไข</button>}
    {can(`${tab}.delete`)&&!closed(item)&&<button type="button" className="acc-btn danger" disabled={busy||readingImages} onClick={()=>disable(item)}>ปิดรายการ</button>}
   </div>
  </li>)}</ul>}
 </AdminCard>
 <AdminModal open={!!preview} title={preview?.title||preview?.question||'ตัวอย่าง'} busy={busy} onClose={()=>setPreview(null)}>{preview&&<>
  {isNews&&<p><b className={`ca-chip ca-chip--${NEWS_CATEGORIES.indexOf(preview.category)}`}>หมวดหมู่: {preview.category}</b></p>}
  {isNews&&<ActivitySlideshow images={preview.gallery_images||[]} title={preview.title}/>}
  <RichTextContent value={preview.content||preview.answer}/>
  {isNews&&can('news.publish')&&preview.workflow_status==='submitted'&&<div className="admin-actions"><button type="button" disabled={busy||readingImages} className="acc-btn primary" onClick={()=>{const item=preview;setPreview(null);publish(item);}}>อนุมัติและเผยแพร่ข่าวนี้</button></div>}
 </>}</AdminModal>
 </>}
 </section>;
}
