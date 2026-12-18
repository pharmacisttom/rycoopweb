import { AdminPageHeader, AdminErrorState, AdminStatusBadge } from '../components/admin/AdminUI';
import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { memberAdminApi } from '../services/memberAdminApi';
import RichTextEditor from '../components/common/RichTextEditor';
import RichTextContent from '../components/common/RichTextContent';
import NewsGalleryEditor from '../components/common/NewsGalleryEditor';
import ActivitySlideshow from '../components/common/ActivitySlideshow';
import { normalizeGallery } from '../utils/news';
import { showConfirm, showDeleteConfirm, showSuccess, showError, showToast } from '../utils/swal';
const empty={title:'',category:'ข่าวประชาสัมพันธ์',excerpt:'',content:'',image:'',workflow_status:'draft',gallery_images:[]};
export default function ContentAdminPage(){
 const [dragId,setDragId]=useState(null),[overId,setOverId]=useState(null);
 const {can}=useAuth();const [params,setParams]=useSearchParams();
 const tab=params.get('tab')==='faqs'?'faqs':'news';const allowed=can(`${tab}.view`);
 const [readingImages,setReadingImages]=useState(false),[items,setItems]=useState([]),[edit,setEdit]=useState(null),[preview,setPreview]=useState(null),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[message,setMessage]=useState(''),[revision,setRevision]=useState(0),[loadFailed,setLoadFailed]=useState(false);
 useEffect(()=>{setItems([]);},[tab]);
 useEffect(()=>{if(!allowed){setLoading(false);return;}const c=new AbortController();setLoading(true);setError('');setLoadFailed(false);setEdit(null);
 memberAdminApi(tab==='news'?'/api/admin/news':'/api/admin/faqs',{signal:c.signal}).then(r=>{if(!Array.isArray(r.data))throw new Error('ข้อมูลรายการไม่ครบถ้วน');setItems(r.data.map(item=>tab==='news'?{...item,gallery_images:normalizeGallery(item.gallery_images)}:item));}).catch(e=>{if(e.name!=='AbortError'){setError(e.message);setLoadFailed(true);}}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();},[tab,allowed,revision]);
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
 return <section className="admin-module"><Link to="/admin/workspace">กลับพื้นที่ทำงาน</Link><AdminPageHeader title="จัดการข่าวและคำถาม" description="บันทึกร่าง ส่งตรวจ และตรวจตัวอย่างก่อนเผยแพร่" actions={<button className="btn btn-outline" disabled={busy||loading} onClick={handleReload}>โหลดข้อมูลล่าสุด</button>}/>
 <nav style={{display:'flex',gap:12,marginBottom:20}}>{['news','faqs'].filter(t=>can(`${t}.view`)).map(t=><button className="btn btn-outline" key={t} disabled={busy||readingImages} onClick={()=>handleTabChange(t)}>{t==='news'?'ข่าวประชาสัมพันธ์':'คำถามที่พบบ่อย'}</button>)}</nav>
 {error&&<AdminErrorState message={error}/>}{message&&<p role="status">{message}</p>}
 {!allowed?<p>ไม่มีสิทธิ์ในหมวดนี้</p>:loading&&!items.length?<p role="status">กำลังโหลด…</p>:loadFailed?null:<>
 {can(`${tab}.create`)&&<button className="btn btn-primary" disabled={busy||readingImages} onClick={()=>setEdit(tab==='news'?{...empty}:{question:'',answer:''})}>เพิ่ม{tab==='news'?'ข่าว':'คำถาม'}</button>}
 {edit&&<form onSubmit={save} style={{display:'grid',gap:12,margin:'24px 0'}}>
 <label>{tab==='news'?'หัวข้อข่าว':'คำถาม'}<input required className="form-control" value={tab==='news'?edit.title:edit.question} onChange={e=>setEdit({...edit,[tab==='news'?'title':'question']:e.target.value})}/></label>
 {tab==='faqs'&&<label>สถานะ<select aria-label="สถานะ" value={edit.status||'active'} onChange={e=>setEdit({...edit,status:e.target.value})}><option value="active">ใช้งาน</option><option value="inactive">ปิดใช้งาน</option></select></label>}
 {tab==='news'&&<><label>หมวดหมู่<input required className="form-control" value={edit.category} onChange={e=>setEdit({...edit,category:e.target.value})}/></label><label>คำโปรย<textarea className="form-control" value={edit.excerpt||''} onChange={e=>setEdit({...edit,excerpt:e.target.value})}/></label></>}
 {tab==='news'&&<NewsGalleryEditor newsId={edit.id} images={edit.gallery_images||[]} disabled={busy||readingImages} onBusyChange={setReadingImages} onChange={gallery_images=>setEdit(previous=>({...previous,gallery_images}))}/>}
 <RichTextEditor value={tab==='news'?edit.content:edit.answer} onChange={value=>setEdit({...edit,[tab==='news'?'content':'answer']:value})}/>
 {tab==='news'&&<label>สถานะ<select className="form-control" value={edit.workflow_status} onChange={e=>setEdit({...edit,workflow_status:e.target.value})}><option value="draft">ร่าง</option><option value="submitted">ส่งตรวจเพื่อเผยแพร่</option></select></label>}
 {tab==='news'&&edit.id&&<p>การแก้ไขจะกลับเป็นร่าง / ส่งตรวจ และพักการแสดงข่าวนี้จนเผยแพร่อีกครั้ง</p>}
 <div><button className="btn btn-primary" disabled={busy||readingImages}>บันทึก</button><button type="button" className="btn btn-outline" disabled={busy||readingImages} onClick={()=>setEdit(null)}>ยกเลิก</button></div></form>}
 {!items.length&&<p>ยังไม่มีรายการ</p>}
 {sortable&&items.length>1&&<p>ลากแถว หรือกด ▲▼ เพื่อจัดลำดับข่าว ระบบบันทึกให้ทันที และข่าวใหม่จะขึ้นบนสุด</p>}
 <div style={{overflowX:'auto'}}><table style={{width:'100%'}}><thead><tr>{sortable&&<th scope="col">ลำดับ</th>}<th scope="col">หัวข้อ</th>{tab==='news'&&<th scope="col">วันที่เพิ่ม</th>}<th scope="col">สถานะ</th><th scope="col">ดำเนินการ</th></tr></thead><tbody>{items.map((item,index)=><tr key={item.id} {...dragRow(item)}>{sortable&&<td style={{whiteSpace:'nowrap'}}><span aria-hidden="true">☰ </span><button type="button" className="btn btn-outline btn-sm" disabled={busy||index===0} onClick={()=>reorder(item.id,items[index-1]?.id)} aria-label={`เลื่อน ${item.title} ขึ้น`}>▲</button><button type="button" className="btn btn-outline btn-sm" disabled={busy||index===items.length-1} onClick={()=>reorder(item.id,items[index+1]?.id)} aria-label={`เลื่อน ${item.title} ลง`}>▼</button></td>}<td>{item.title||item.question}</td>{tab==='news'&&<td style={{whiteSpace:'nowrap'}}>{addedDate(item.created_at)}</td>}<td><AdminStatusBadge status={item.workflow_status||(item.status==='inactive'?'inactive':'active')}/></td><td><button className="btn btn-outline btn-sm" onClick={()=>setPreview(item)}>ดูตัวอย่าง</button>{can(`${tab}.update`)&&<button className="btn btn-outline btn-sm" disabled={busy||readingImages} onClick={()=>setEdit({...item,workflow_status:item.workflow_status==='submitted'?'submitted':'draft'})}>แก้ไข</button>}{can(`${tab}.delete`)&&<button className="btn btn-outline btn-sm" disabled={busy||readingImages} onClick={()=>disable(item)}>ปิดรายการ</button>}</td></tr>)}</tbody></table></div>
 {preview&&<article className="surface-card" style={{padding:24,marginTop:24}}><h2>{preview.title||preview.question}</h2>{tab==='news'&&<ActivitySlideshow images={preview.gallery_images||[]} title={preview.title}/>}<RichTextContent value={preview.content||preview.answer}/>{tab==='news'&&can('news.publish')&&preview.workflow_status==='submitted'&&<button disabled={busy||readingImages} className="btn btn-primary" onClick={()=>publish(preview)}>อนุมัติและเผยแพร่ข่าวนี้</button>}</article>}
 </>}
 </section>;
}
