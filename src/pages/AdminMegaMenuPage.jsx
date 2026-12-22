import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AdminControlCenterShell from '../components/admin/AdminControlCenterShell';
import { memberAdminApi } from '../services/memberAdminApi';
import { showConfirm, showSuccess, showError } from '../utils/swal';
import { isHiddenFromMenu, isDocumentsPath, tidyMenuLabel, tidyNewsLabel } from '../components/layout/Navbar';
import { ArrowDown, ArrowUp, Eye, ListPlus, Plus, RotateCcw, Save, Send, Trash2, Undo2 } from 'lucide-react';
import './AdminMegaMenuPage.css';

const ICONS = ['landmark','award','users','shield','wallet','calculator','file-text','newspaper','megaphone','heart','graduation','stethoscope','download','globe','calendar','receipt','piggy-bank','banknote','check-circle','book-open'];
const PATHS = ['/','/about','/board_committee','/board_officer','/ethics','/governance','/statistics','/deposits','/rates','/loans','/calculator','/loan-calculator','/loans/calculator','/loan-checklist','/loan-readiness','/loans/checklist','/dividend-estimator','/welfare','/documents','/news','/announcements','/events','/calendar','/contact','/faqs','/verify-receipt','/privacy/policy','/privacy/cookies','/service-unavailable'];
// Thai names for the allowed links, so nobody has to read URLs.
const PAGE_NAMES = {
  '/':'หน้าแรก','/about':'ประวัติและวิสัยทัศน์','/board_committee':'คณะกรรมการ','/board_officer':'เจ้าหน้าที่','/ethics':'จรรยาบรรณ','/governance':'นโยบาย','/statistics':'สถิติ',
  '/deposits':'เงินฝาก','/rates':'อัตราดอกเบี้ย','/loans':'เงินกู้','/calculator':'คำนวณเงินกู้','/loan-calculator':'คำนวณเงินกู้ (2)',
  '/loans/calculator':'คำนวณเงินกู้ (3)','/loan-checklist':'เช็คความพร้อมก่อนกู้','/loan-readiness':'เช็คความพร้อมก่อนกู้ (2)',
  '/loans/checklist':'เช็คความพร้อมก่อนกู้ (3)','/dividend-estimator':'ประมาณการปันผล','/welfare':'สวัสดิการ','/documents':'ศูนย์เอกสาร',
  '/news':'ข่าวสาร','/announcements':'ประกาศ','/events':'กิจกรรม','/calendar':'ปฏิทิน','/contact':'ติดต่อเรา','/faqs':'คำถามที่พบบ่อย',
  '/verify-receipt':'ตรวจสอบใบเสร็จ','/privacy/policy':'นโยบายความเป็นส่วนตัว','/privacy/cookies':'นโยบายคุกกี้','/service-unavailable':'หน้าปิดปรับปรุง',
};
const clone = value => JSON.parse(JSON.stringify(value));
export default function AdminMegaMenuPage() {
  const [state, setState] = useState(null);
  const [categories,setCategories] = useState([]);
  const [busy,setBusy] = useState(false);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [totp,setTotp] = useState('');
  const [active,setActive] = useState(0);
  const [openItem,setOpenItem] = useState(null);
  const [dragSource,setDragSource] = useState(null);
  const [notice,setNotice] = useState('');
  const original = state?.draft || state?.published || state?.template;
  const dirty = !!original && JSON.stringify(original)!==JSON.stringify(categories);
  const validTotp = /^\d{6}$/.test(totp);
  const load = useCallback(async () => {
    setLoading(true);setError('');
    try {
      const response=await memberAdminApi('/api/admin/mega-menu');
      const next=response.data;
      if(!Array.isArray(next?.template)||!next.version)throw new Error('ไม่พบข้อมูลจัดการเมนู');
      setState(next);setCategories(clone(next.draft||next.published||next.template));setActive(0);setOpenItem(null);
    }catch(e){setError(e.message||'โหลดเมนูไม่สำเร็จ');}
    finally{setLoading(false);}
  },[]);
  useEffect(()=>{load();},[load]);
  const addCategory=()=>setCategories(old=>old.length>=8?old:[...old,{
    id:'group_'+Date.now().toString(36),title:'หมวดใหม่',enabled:false,items:[]
  }]);
  const removeCategory=index=>setCategories(old=>old.length<=1?old:old.filter((_,i)=>i!==index));
  const moveCategory=(index,delta)=>setCategories(old=>{
    const items=[...old],target=index+delta;
    if(target<0||target>=items.length)return old;
    [items[index],items[target]]=[items[target],items[index]];
    return items;
  });
  const editCategory = (index,key,value) => setCategories(old=>old.map((v,i)=>i===index?{...v,[key]:value}:v));
  const editItem = (cat,index,key,value) => setCategories(old=>old.map((v,i)=>i===cat?{
    ...v,items:v.items.map((item,j)=>j===index?{...item,[key]:value}:item)
  }:v));
  const addItem = cat => setCategories(old=>old.map((v,i)=>{
    if(i!==cat||v.items.length>=30)return v;
    const id='item_'+Date.now().toString(36);
    return {...v,items:[...v.items,{id,title:'รายการใหม่',description:'',group:'รายการทั่วไป',icon:'file-text',path:'/documents',enabled:false}]};
  }));
  const removeItem=(cat,index)=>setCategories(old=>old.map((v,i)=>i!==cat?v:{...v,items:v.items.filter((_,j)=>j!==index)}));
  const move=(cat,index,delta)=>setCategories(old=>old.map((v,i)=>{
    if(i!==cat)return v;
    const items=[...v.items],target=index+delta;
    if(target<0||target>=items.length)return v;
    [items[index],items[target]]=[items[target],items[index]];
    return {...v,items};
  }));
  const drop=(cat,index)=>{
    if(!dragSource||dragSource.cat!==cat||dragSource.index===index){setDragSource(null);return;}
    setCategories(old=>old.map((v,i)=>{
      if(i!==cat)return v;
      const items=[...v.items];
      const [picked]=items.splice(dragSource.index,1);
      items.splice(index,0,picked);
      return {...v,items};
    }));
    setDragSource(null);
  };
  const request=async(action)=>{
    if(busy||!state||!validTotp)return;
    setBusy(true);setError('');setNotice('');
    try{
      const data={version:state.version,totp_code:totp};
      if(action==='draft')data.categories=categories;
      const result=await memberAdminApi('/api/admin/mega-menu/'+action,{data});
      const next=result.data;
      if(!next?.version)throw new Error('ข้อมูลตอบกลับไม่ถูกต้อง');
      setState(next);setCategories(clone(next.draft||next.published||next.template));
      setTotp('');
      setNotice(action==='draft'?'บันทึกร่างแล้ว เว็บไซต์จริงยังไม่เปลี่ยน':action==='rollback'?'ย้อนกลับชุดเมนูสำเร็จ':action==='restore-legacy'?'คืนค่า Navbar เดิมสำเร็จ':'เผยแพร่เมนูสำเร็จ');
      await showSuccess('บันทึกสำเร็จ',action==='draft'?'ร่างยังไม่เผยแพร่':'ตรวจผลที่เว็บไซต์หน้าบ้าน');
    }catch(e){setTotp('');setError(e.status===409?'ข้อมูลถูกแก้โดยผู้อื่น กรุณาโหลดล่าสุด':e.message||'บันทึกไม่สำเร็จ');}
    finally{setBusy(false);}
  };
  const ci = Math.min(active, Math.max(0, categories.length - 1));
  const category = categories[ci];
  // The live navbar shows these two as a single link without a dropdown.
  const directLink = category && ['news','news_docs','welfare'].includes(category.id);
  return <AdminControlCenterShell title="จัดการเมนูเว็บไซต์ (Mega Menu)" subtitle="เลือกหมวดด้านบน แล้วแก้รายการด้านล่าง ตัวอย่างทางขวาเปลี่ยนตามทันที">
    <section className="admin-module mm" aria-label="จัดการ Mega Menu">
      {error&&<p role="alert" className="mm-error">{error}</p>}
      {notice&&<p role="status">{notice}</p>}
      {loading&&<p role="status">กำลังโหลดข้อมูล...</p>}
      {!loading&&!state&&<button type="button" className="acc-btn" onClick={load}>โหลดใหม่</button>}
      {state&&category&&<>
        <p className="mm-status">
          <span>{state.published?'เว็บจริงใช้เมนูที่เผยแพร่แล้ว':'เว็บจริงใช้เมนูเดิมของระบบ'}</span>
          {state.draft&&<span className="is-wait">มีร่างรอเผยแพร่</span>}
          {dirty&&<span className="is-wait">มีการแก้ไขที่ยังไม่บันทึก</span>}
        </p>
        <div className="mm-tabs" role="tablist" aria-label="หมวดเมนูหลัก">
          {categories.map((item,index)=><button key={item.id} type="button" role="tab" aria-selected={index===ci} className={index===ci?'is-active':''} onClick={()=>{setActive(index);setOpenItem(null);}}>
            {item.title||'(ไม่มีชื่อ)'}{!item.enabled&&<small>ซ่อนอยู่</small>}
          </button>)}
          <button type="button" className="mm-add" disabled={categories.length>=8} onClick={()=>{addCategory();setActive(categories.length);}}><Plus size={16} aria-hidden="true"/> เพิ่มหมวด</button>
        </div>

        <div className="mm-body">
          <div className="mm-editor">
            <div className="mm-head">
              <label className="mm-field mm-grow">ชื่อหมวด
                <input aria-label={'ชื่อหมวด '+category.id} maxLength={80} value={category.title} onChange={e=>editCategory(ci,'title',e.target.value)}/>
              </label>
              <label className="mm-check"><input type="checkbox" checked={category.enabled} onChange={e=>editCategory(ci,'enabled',e.target.checked)}/> แสดงบนเว็บ</label>
              <button type="button" className="acc-btn" disabled={ci===0} onClick={()=>{moveCategory(ci,-1);setActive(ci-1);}} aria-label={'เลื่อนหมวดไปทางซ้าย '+category.title}>◀</button>
              <button type="button" className="acc-btn" disabled={ci===categories.length-1} onClick={()=>{moveCategory(ci,1);setActive(ci+1);}} aria-label={'เลื่อนหมวดไปทางขวา '+category.title}>▶</button>
              <button type="button" className="acc-btn mm-danger" disabled={categories.length<=1} onClick={async()=>{
                if(await showConfirm('ลบหมวดจากร่าง?', 'การลบจะมีผลต่อหน้าบ้านเมื่ออนุมัติเผยแพร่เท่านั้น')){removeCategory(ci);setActive(0);}
              }}>ลบหมวด</button>
            </div>
            {directLink&&<p className="mm-note">หมวดนี้บนเว็บเป็นปุ่มกดเข้าหน้าเลย รายการย่อยด้านล่างยังไม่แสดง</p>}
            <ul className="mm-list">
              {category.items.map((item,ii)=><li key={item.id} className={item.enabled?'':'is-off'} draggable={openItem!==item.id}
                onDragStart={e=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',item.id);setDragSource({cat:ci,index:ii});}}
                onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect='move';}}
                onDrop={e=>{e.preventDefault();drop(ci,ii);}}
                onDragEnd={()=>setDragSource(null)}>
                <div className="mm-row">
                  <span className="mm-handle" aria-hidden="true">☰</span>
                  <input className="mm-grow" aria-label={'ชื่อรายการ '+item.id} maxLength={100} value={item.title} onChange={e=>editItem(ci,ii,'title',e.target.value)}/>
                  <select aria-label={'กดแล้วไปหน้า '+item.id} value={item.path} onChange={e=>editItem(ci,ii,'path',e.target.value)}>{PATHS.map(x=><option key={x} value={x}>ไปหน้า: {PAGE_NAMES[x]||x}</option>)}</select>
                  <label className="mm-check"><input type="checkbox" checked={item.enabled} onChange={e=>editItem(ci,ii,'enabled',e.target.checked)}/> แสดง</label>
                  <button type="button" className="acc-btn" disabled={ii===0} aria-label={'เลื่อนขึ้น '+item.title} onClick={()=>move(ci,ii,-1)}><ArrowUp size={16} aria-hidden="true"/></button>
                  <button type="button" className="acc-btn" disabled={ii===category.items.length-1} aria-label={'เลื่อนลง '+item.title} onClick={()=>move(ci,ii,1)}><ArrowDown size={16} aria-hidden="true"/></button>
                  <button type="button" className="acc-btn" aria-expanded={openItem===item.id} onClick={()=>setOpenItem(openItem===item.id?null:item.id)}>{openItem===item.id?'ปิด':'เพิ่มเติม'}</button>
                </div>
                {item.enabled&&(isHiddenFromMenu(item.path)||isDocumentsPath(item.path))&&<p className="mm-note">{isDocumentsPath(item.path)?'ลิงก์ไปศูนย์เอกสารไม่แสดงในเมนูนี้ เพราะมีเมนู “เอกสาร” แยกอยู่แล้ว':'หน้านี้ถูกตั้งให้ไม่แสดงในเมนูเว็บ'}</p>}
                {openItem===item.id&&<div className="mm-more">
                  <label className="mm-field">คำอธิบาย<textarea aria-label={'คำอธิบาย '+item.id} maxLength={240} rows={2} value={item.description} onChange={e=>editItem(ci,ii,'description',e.target.value)}/></label>
                  <label className="mm-field">กลุ่ม<input aria-label={'กลุ่ม '+item.id} maxLength={90} value={item.group} onChange={e=>editItem(ci,ii,'group',e.target.value)}/></label>
                  <label className="mm-field">ไอคอน<select aria-label={'ไอคอน '+item.id} value={item.icon} onChange={e=>editItem(ci,ii,'icon',e.target.value)}>{ICONS.map(x=><option key={x} value={x}>{x}</option>)}</select></label>
                  <p className="mm-note">คำอธิบาย กลุ่ม และไอคอน ยังไม่แสดงบนเมนูปัจจุบัน</p>
                  <button type="button" className="acc-btn mm-danger" onClick={async()=>{
                    if(await showConfirm('ลบรายการจากร่าง?', 'รายการนี้จะไม่แสดงหลังเผยแพร่ร่างเท่านั้น')){removeItem(ci,ii);setOpenItem(null);}
                  }}><Trash2 size={16} aria-hidden="true"/> ลบรายการนี้</button>
                </div>}
              </li>)}
            </ul>
            <button type="button" className="acc-btn mm-additem" disabled={category.items.length>=30} onClick={()=>addItem(ci)}><ListPlus size={16} aria-hidden="true"/> เพิ่มรายการ</button>
          </div>

          <aside className="mm-preview" aria-label="ตัวอย่างเมนูบนเว็บ">
            <small>ตัวอย่างบนเว็บ</small>
            <div className="mm-preview-top">{['news','news_docs'].includes(category.id)?tidyNewsLabel(category.title):category.title}</div>
            {!category.enabled?<p className="mm-note">หมวดนี้ซ่อนอยู่</p>:directLink?<p className="mm-note">กดแล้วเข้าหน้าเลย</p>:
              <ul>{category.items.filter(item=>item.enabled&&!isHiddenFromMenu(item.path)&&!isDocumentsPath(item.path)).map(item=><li key={item.id}>{tidyMenuLabel(item.title)}</li>)}</ul>}
            <a href="/app/" target="_blank" rel="noreferrer" style={{display:'inline-flex',alignItems:'center',gap:6}}><Eye size={16} aria-hidden="true"/> เปิดหน้าเว็บจริง</a>
          </aside>
        </div>

        <div className="mm-bar">
          <label className="mm-field">รหัส 6 หลักจากแอป Authenticator
            <input type="password" inputMode="numeric" autoComplete="one-time-code" placeholder="000000" value={totp} maxLength={6} onChange={e=>setTotp(e.target.value.replace(/\D/g,'').slice(0,6))}/>
          </label>
          <button type="button" className="acc-btn primary" disabled={busy||!dirty||!validTotp} onClick={()=>request('draft')}><Save size={16} aria-hidden="true"/> 1. บันทึกร่าง</button>
          <button type="button" className="acc-btn primary" disabled={busy||dirty||!state.draft||!validTotp} onClick={async()=>{
            if(await showConfirm('ยืนยันเผยแพร่ Mega Menu?', 'เว็บไซต์หน้าบ้านจะเริ่มใช้ชุดเมนูใหม่ที่ตรวจแล้ว'))request('publish');
          }}><Send size={16} aria-hidden="true"/> 2. เผยแพร่</button>
          <button type="button" className="acc-btn" disabled={busy} onClick={async()=>{
            if(!dirty||await showConfirm('ทิ้งการแก้ไขที่ยังไม่บันทึก?','ข้อมูลจะกลับเป็นตามที่บันทึกไว้'))load();
          }}><RotateCcw size={16} aria-hidden="true"/> ยกเลิกการแก้ไข</button>
        </div>
        <details className="mm-tools">
          <summary>กู้คืนเมนูเก่า (ใช้เมื่อเผยแพร่ผิด)</summary>
          <p className="mm-note">ต้องกรอกรหัส 6 หลักด้านบนก่อน</p>
          <button type="button" className="acc-btn" disabled={busy||dirty||!state.published||!validTotp} onClick={async()=>{
            if(await showConfirm('ย้อนกลับเมนู?', 'ใช้ชุดเมนูที่เคยเผยแพร่ก่อนหน้าเมื่อมีข้อมูลย้อนหลัง'))request('rollback');
          }}><Undo2 size={16} aria-hidden="true"/> ย้อนกลับเวอร์ชันก่อนหน้า</button>
          <button type="button" className="acc-btn mm-danger" disabled={busy||dirty||!state.published||!validTotp} onClick={async()=>{
            if(await showConfirm('คืนค่าเมนูเดิมของเว็บไซต์?', 'ระบบจะกลับไปใช้ Navbar รูปแบบเดิมทันทีและเก็บชุดใหม่ในประวัติ'))request('restore-legacy');
          }}><RotateCcw size={16} aria-hidden="true"/> คืนค่าเมนูเดิมของระบบ</button>
        </details>
      </>}
    </section>
  </AdminControlCenterShell>;
}
