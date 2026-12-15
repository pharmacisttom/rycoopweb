import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { memberAdminApi } from '../services/memberAdminApi';
import { useAdminAction } from '../components/admin/AdminActionProvider';
import { AdminPageHeader, AdminCard, AdminDataTable, AdminFormField, AdminErrorState, AdminModal, AdminPagination, AdminStatusBadge } from '../components/admin/AdminUI';
import { showDeleteConfirm, showSuccess, showError } from '../utils/swal';
import './AdminStoredContentPage.css';
const labels={site_title:'ชื่อสหกรณ์',site_subtitle:'ชื่อภาษาอังกฤษ',site_phone:'โทรศัพท์',site_fax:'โทรสาร',site_email:'อีเมล',site_address:'ที่อยู่',office_hours:'เวลาทำการ',facebook_url:'ลิงก์ Facebook (HTTPS)',line_oa:'LINE OA'};

const byOrder=(a,b)=>(Number(a.sort_order??0)-Number(b.sort_order??0)) || String(b.created_at||'').localeCompare(String(a.created_at||'')) || Number(b.id)-Number(a.id);

export default function AdminStoredContentPage({kind='documents'}){
 const settings=kind==='settings',path=settings?'/api/admin/settings/content':'/api/admin/documents';const{can}=useAuth();const{run,busy:actionBusy}=useAdminAction();
 const[categoryEdit,setCategoryEdit]=useState(null),[categoryFilter,setCategoryFilter]=useState('all'),[data,setData]=useState(null),[edit,setEdit]=useState(null),[file,setFile]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[loadFailed,setLoadFailed]=useState(false),[revision,setRevision]=useState(0),[dragId,setDragId]=useState(null),[overId,setOverId]=useState(null),[search,setSearch]=useState(''),[page,setPage]=useState(1);
 useEffect(()=>{setData(null);},[path]);
 useEffect(()=>{const c=new AbortController();setLoading(true);setError('');setLoadFailed(false);memberAdminApi(path,{signal:c.signal}).then(r=>{if(settings?!r.settings||typeof r.version!=='string':!Array.isArray(r.data)||!Array.isArray(r.categories))throw new Error('ข้อมูลจากเซิร์ฟเวอร์ไม่ครบถ้วน');setData(r);if(settings)setEdit({...r.settings});}).catch(e=>{if(e.name!=='AbortError'){setError(e.message);setLoadFailed(true);}}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();},[path,settings,revision]);
 async function save(event){event.preventDefault();if(busy||actionBusy)return;setBusy(true);setError('');setMessage('');try{
   if(settings)await run(signal=>memberAdminApi(path,{data:{settings:edit,version:data.version},signal}),{scope:'settings.update',label:'บันทึกข้อมูลเว็บไซต์',confirm:'ตรวจสอบข้อมูลก่อนบันทึก การตั้งค่านี้มีผลต่อเว็บไซต์ส่วนกลาง'});
   else{const form=new FormData();for(const key of ['title','category_id','document_number','year','tag','sort_order','status','version'])if(edit[key]!=null)form.set(key,String(edit[key]));if(file)form.set('file',file);await memberAdminApi(path+(edit.id?`/${edit.id}/update`:''),{data:form});setEdit(null);setFile(null);}
   const successMsg = 'บันทึกข้อมูลส่วนกลางสำเร็จ';
   setMessage(successMsg);
   showSuccess('บันทึกสำเร็จ!', successMsg);
   setRevision(v=>v+1);
 }catch(e){if(e.code!=='ACTION_CANCELLED'){setError(e.message);showError('เกิดข้อผิดพลาด', e.message);}}finally{setBusy(false);}}
 async function saveCategory(event){event.preventDefault();if(busy||!categoryEdit)return;setBusy(true);setError('');setMessage('');try{
   const id=categoryEdit.id;
   const url=id?`/api/admin/document-categories/${id}/update`:'/api/admin/document-categories';
   await memberAdminApi(url,{data:{name:categoryEdit.name,sort_order:categoryEdit.sort_order}});
   setCategoryEdit(null);
   const successMsg = 'บันทึกหมวดหมู่เอกสารแล้ว';
   setMessage(successMsg);
   showSuccess('บันทึกสำเร็จ!', successMsg);
   setRevision(v=>v+1);
 }catch(e){const err=e.message||'บันทึกหมวดหมู่ไม่ได้';setError(err);showError('เกิดข้อผิดพลาด', err);}finally{setBusy(false);}}
 async function remove(item){
   const confirmed = await showDeleteConfirm('ปิดรายการเอกสาร?', `ต้องการปิดรายการเอกสาร “${item.title}” ใช่หรือไม่?`);
   if(!confirmed)return;
   setBusy(true);setError('');try{
     await memberAdminApi(`${path}/${item.id}/delete`,{data:{version:item.version}});
     setMessage('ปิดรายการเอกสารแล้ว');
     showSuccess('ปิดรายการแล้ว', `ปิดรายการเอกสาร “${item.title}” เรียบร้อยแล้ว`);
     setRevision(v=>v+1);
   }catch(e){setError(e.message);showError('เกิดข้อผิดพลาด', e.message);}finally{setBusy(false);}}
 const rows=[...(data?.data||[])].filter(item=>categoryFilter==='all'||String(item.category_id)===categoryFilter).sort(byOrder).filter(item=>`${item.title} ${item.document_number||''} ${item.year}`.toLowerCase().includes(search.toLowerCase()));const current=Math.min(page,Math.max(1,Math.ceil(rows.length/25)));
 // One numbering for all documents, so the "all" view and every category stay consistent.
 // Not while searching: the neighbours would be hidden.
 const sortable=!settings&&!search&&can('documents.edit');
 async function reorder(id,targetId){
   if(busy||id===null||targetId===undefined||id===targetId)return;
   const list=[...(data?.data||[])].sort(byOrder);
   const from=list.findIndex(item=>item.id===id),to=list.findIndex(item=>item.id===targetId);
   if(from<0||to<0)return;
   list.splice(to,0,...list.splice(from,1));
   const changes=list.map((item,index)=>({item,order:index+1})).filter(({item,order})=>Number(item.sort_order??0)!==order);
   if(!changes.length)return;
   const next=new Map(changes.map(({item,order})=>[item.id,order]));
   setData(current=>({...current,data:current.data.map(item=>next.has(item.id)?{...item,sort_order:next.get(item.id)}:item)}));
   setBusy(true);setError('');setMessage('กำลังบันทึกลำดับ…');
   try{
     for(const {item,order} of changes)await memberAdminApi(`${path}/${item.id}/update`,{data:{sort_order:order,version:item.version}});
     setMessage('บันทึกลำดับแล้ว');showSuccess('บันทึกลำดับแล้ว','หน้าเว็บจะเรียงตามนี้');
   }catch(e){setMessage('');setError(e.message);showError('จัดลำดับไม่สำเร็จ',e.message);}
   finally{setBusy(false);setRevision(v=>v+1);}
 }
 const sameCategory=(x,y)=>String(x?.category_id)===String(y?.category_id);
 const byId=id=>(data?.data||[]).find(item=>item.id===id);
 const dragRow=item=>!sortable?{}:{
   draggable:!busy,
   className:`admdoc-drag${overId===item.id?' is-over':''}${dragId===item.id?' is-dragging':''}`,
   onDragStart:e=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(item.id));setDragId(item.id);},
   onDragOver:e=>{if(dragId!==null&&sameCategory(byId(dragId),item)){e.preventDefault();setOverId(item.id);}},
   onDrop:e=>{e.preventDefault();reorder(dragId,item.id);setDragId(null);setOverId(null);},
   onDragEnd:()=>{setDragId(null);setOverId(null);},
 };
 // "All" is shown as one block per category, in the same order as the public site.
 const columnsFor=list=>{const position=target=>list.findIndex(item=>item.id===target.id);return [{key:'sort_order',label:'ลำดับ',width:sortable?'170px':'90px',render:item=>sortable?<div className="admdoc-move"><span aria-hidden="true" className="admdoc-handle">☰</span><strong className="admdoc-order">{item.sort_order??0}</strong><button type="button" disabled={busy||position(item)===0} onClick={()=>reorder(item.id,list[position(item)-1]?.id)} aria-label={`เลื่อน ${item.title} ขึ้น`}>▲</button><button type="button" disabled={busy||position(item)===list.length-1} onClick={()=>reorder(item.id,list[position(item)+1]?.id)} aria-label={`เลื่อน ${item.title} ลง`}>▼</button></div>:<strong className="admdoc-order">{item.sort_order??0}</strong>},{key:'title',label:'เอกสาร',render:item=><><span className="admdoc-title">{item.title}</span><small>{[(data.categories||[]).find(c=>String(c.id)===String(item.category_id))?.name,item.year&&`ปี ${item.year}`,item.document_number&&`เลขที่ ${item.document_number}`].filter(Boolean).join(' · ')}</small></>},{key:'status',label:'สถานะ',width:'170px',render:item=><AdminStatusBadge status={item.status}/>},{key:'actions',label:'จัดการ',width:'240px',render:item=><div className="admin-actions">{can('documents.edit')&&<button className="acc-btn" aria-label="แก้ไขเอกสาร" disabled={busy} onClick={()=>{setEdit({...item});setFile(null);}}>แก้ไข</button>}{can('documents.delete')&&<button className="acc-btn admdoc-close" disabled={busy} onClick={()=>remove(item)}>ปิดรายการ</button>}</div>}];};
 const categoriesInOrder=[...(data?.categories||[])].sort((a,b)=>Number(a.sort_order??0)-Number(b.sort_order??0)||Number(a.id)-Number(b.id));
 const grouped=!settings&&categoryFilter==='all'&&!search;
 const groups=!grouped?[]:[...categoriesInOrder.map(c=>({id:String(c.id),name:c.name,items:rows.filter(item=>String(item.category_id)===String(c.id))})),
   {id:'none',name:'ไม่ระบุหมวด',items:rows.filter(item=>!categoriesInOrder.some(c=>String(c.id)===String(item.category_id)))}].filter(group=>group.items.length);
 return <section className="admin-module"><AdminPageHeader title={settings?'ข้อมูลเว็บไซต์ที่อนุญาตให้แก้ไข':'ศูนย์เอกสาร'} description={settings?'ข้อมูลติดต่อและชื่อองค์กร · ไม่รวม secrets, feature flags หรือการตั้งค่า MFA':'แบบฟอร์ม ระเบียบ และรายงานที่สมาชิกดาวน์โหลด · เลขลำดับน้อยแสดงก่อน'} actions={<><button className="acc-btn" disabled={busy||loading||actionBusy} onClick={()=>setRevision(v=>v+1)}>โหลดข้อมูลล่าสุด</button>{!settings&&data?.categories&&can('documents.create')&&<button className="acc-btn primary admdoc-add" disabled={busy} onClick={()=>{setEdit({title:'',category_id:data.categories[0]?.id||'',year:new Date().getFullYear()+543,status:'inactive',tag:'',document_number:'',sort_order:1000});setFile(null);}}><span aria-hidden="true">+ </span>เพิ่มเอกสาร</button>}</>}/>
 {error&&<AdminErrorState message={error}/>} {message&&<p role="status">{message}</p>}
 {loading&&!data?<p role="status">กำลังโหลด…</p>:!loadFailed&&data&&(settings?<AdminCard title="ข้อมูลเว็บไซต์"><form onSubmit={save}><fieldset disabled={busy||actionBusy||!can('settings.update')}><div className="admin-form-grid">{Object.entries(labels).map(([key,label])=><AdminFormField key={key} label={label}><input type={key==='site_email'?'email':key==='facebook_url'?'url':'text'} maxLength={2000} value={edit?.[key]||''} onChange={e=>setEdit({...edit,[key]:e.target.value})}/></AdminFormField>)}</div><button className="acc-btn primary">บันทึกข้อมูลเว็บไซต์</button></fieldset></form></AdminCard>:<div className="admdoc-page">
 <div className="admdoc-chips" role="group" aria-label="กรองตามหมวดหมู่">
  {[{id:'all',name:'ทั้งหมด'},...(data.categories||[])].map(c=>{const key=String(c.id);const count=key==='all'?(data.data||[]).length:(data.data||[]).filter(item=>String(item.category_id)===key).length;return <button key={key} type="button" aria-pressed={categoryFilter===key} className={categoryFilter===key?'is-active':''} onClick={()=>{setCategoryFilter(key);setPage(1);}}>{c.name} <span>{count}</span></button>;})}
 </div>
 <input type="search" className="admdoc-search" aria-label="ค้นหาเอกสาร" placeholder="ค้นหาชื่อเอกสาร เลขที่ หรือปี" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/>
 <p className="admdoc-hint">{sortable?'ลากแถว หรือกด ▲▼ เพื่อจัดลำดับ ระบบบันทึกให้ทันที':'ต้องการจัดลำดับ: ลบคำในช่องค้นหาก่อน'}</p>
 {grouped&&groups.length?groups.map(group=><section key={group.id} className="admdoc-group" aria-label={group.name}>
   <h2>{group.name} <span>{group.items.length} รายการ</span></h2>
   <AdminDataTable rowProps={dragRow} label={'รายการเอกสาร '+group.name} rows={group.items} columns={columnsFor(group.items)}/>
 </section>):<>
 <AdminDataTable rowProps={dragRow} label="รายการเอกสาร" rows={rows.slice((current-1)*25,current*25)} columns={columnsFor(rows)}/><AdminPagination page={current} total={rows.length} onChange={setPage} disabled={busy}/>
 </>}
 <details className="admdoc-cats"><summary>จัดการหมวดหมู่เอกสาร ({(data.categories||[]).length} หมวด)</summary>
 <AdminCard title="หมวดหมู่เอกสารปัจจุบัน" actions={can('documents.create')&&<button className="acc-btn" type="button" disabled={busy} onClick={()=>setCategoryEdit({name:'',sort_order:1000})}>เพิ่มหมวดหมู่</button>}>
   <p>ใช้หมวดหมู่ที่มีอยู่ในระบบเดิม โดยไม่ย้ายเอกสารหรือเปลี่ยนหมวดหมู่อัตโนมัติ เจ้าหน้าที่สามารถแก้ไขภายหลังได้</p>
   <div className="admin-actions" style={{display:'flex',gap:10,flexWrap:'wrap'}}>
     {[...(data.categories||[])].sort((a,b)=>Number(a.sort_order??0)-Number(b.sort_order??0)||Number(a.id)-Number(b.id)).map(category=><div key={category.id} style={{border:'1px solid #dce3ed',borderRadius:10,padding:12}}>
       <strong>{category.name}</strong> <small>ลำดับ {category.sort_order??0}</small>
       {can('documents.edit')&&<button type="button" className="acc-btn" disabled={busy} onClick={()=>setCategoryEdit({id:category.id,name:category.name,sort_order:category.sort_order??0})}>แก้ไขหมวดหมู่</button>}
     </div>)}
   </div>
 </AdminCard>
 </details>
 </div>)}
 {!settings&&<AdminModal open={!!categoryEdit} title={categoryEdit?.id?'แก้ไขหมวดหมู่เอกสาร':'เพิ่มหมวดหมู่เอกสาร'} busy={busy} onClose={()=>setCategoryEdit(null)}>
 {categoryEdit&&<form onSubmit={saveCategory}><fieldset disabled={busy}>
   <AdminFormField label="ชื่อหมวดหมู่" required><input required maxLength={150} value={categoryEdit.name} onChange={e=>setCategoryEdit({...categoryEdit,name:e.target.value})}/></AdminFormField>
   <AdminFormField label="ลำดับหมวดหมู่" help="เลขน้อยแสดงก่อนบนหน้าบ้าน โดยไม่เปลี่ยนลำดับเอกสารภายในหมวด"><input type="number" required min="0" max="99999" step="1" value={categoryEdit.sort_order} onChange={e=>setCategoryEdit({...categoryEdit,sort_order:e.target.value})}/></AdminFormField>
   <button type="submit" className="acc-btn primary">บันทึกหมวดหมู่</button>
 </fieldset></form>}
 </AdminModal>}
 {!settings&&<AdminModal open={!!edit} title={edit?.id?'แก้ไขเอกสาร':'เพิ่มเอกสาร'} busy={busy} onClose={()=>{setEdit(null);setFile(null);}}>{error&&<AdminErrorState message={error}/>} {edit&&<form onSubmit={save}><fieldset disabled={busy}><AdminFormField label="ชื่อเอกสาร" required><input required maxLength={255} value={edit.title} onChange={e=>setEdit({...edit,title:e.target.value})}/></AdminFormField><AdminFormField label="หมวดเอกสาร" required><select required value={edit.category_id} onChange={e=>setEdit({...edit,category_id:e.target.value})}>{data?.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></AdminFormField><AdminFormField label="ปี พ.ศ."><input type="number" min={2400} max={2800} required value={edit.year} onChange={e=>setEdit({...edit,year:e.target.value})}/></AdminFormField>{['document_number','tag'].map(key=><AdminFormField key={key} label={key==='tag'?'แท็ก':'เลขเอกสาร'}><input maxLength={100} value={edit[key]||''} onChange={e=>setEdit({...edit,[key]:e.target.value})}/></AdminFormField>)}<AdminFormField label="ลำดับการแสดง" help="เลขน้อยอยู่ก่อน เช่น 1, 2, 3 หากเลขซ้ำ ระบบจะแสดงรายการใหม่ก่อน"><input type="number" min="0" max="99999" step="1" required value={edit.sort_order??0} onChange={e=>setEdit({...edit,sort_order:e.target.value})}/></AdminFormField><AdminFormField label="ไฟล์เอกสาร" help="ใช้ไฟล์จริงตามชนิดและขนาดที่เซิร์ฟเวอร์อนุญาต บันทึกร่างได้ก่อนแนบไฟล์"><input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx" onChange={e=>setFile(e.target.files[0]||null)}/></AdminFormField><AdminFormField label="สถานะ"><select value={edit.status} onChange={e=>setEdit({...edit,status:e.target.value})}><option value="inactive">ฉบับร่าง / ไม่ใช้งาน</option><option value="active">ใช้งาน</option></select></AdminFormField><button className="acc-btn primary">บันทึกเอกสาร</button></fieldset></form>}</AdminModal>}
 </section>;
}
