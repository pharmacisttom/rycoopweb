import { usePublicInformation } from '../context/PublicContentContext';
import React, { useState, useEffect } from 'react';
import { fetchFaqs } from '../services/api';
import RichTextContent from '../components/common/RichTextContent';
import {
  MapPin, Phone, Mail, Clock, ChevronDown, ChevronUp
} from 'lucide-react';

export default function ContactPage() {
  const { COOP_INFO } = usePublicInformation();
  const [openFaq, setOpenFaq] = useState(null);
  const [faqs,setFaqs]=useState([]);
  useEffect(()=>{let cancelled=false;fetchFaqs().then(result=>{if(!cancelled && result?.success)setFaqs(result.data.map(f=>({...f,q:f.question,a:f.answer})));});return()=>{cancelled=true;};},[]);

  // Links saved in the admin win; otherwise Google Maps looks the office up by name (no API key).
  const place = COOP_INFO.lat && COOP_INFO.lng ? `${COOP_INFO.lat},${COOP_INFO.lng}` : `${COOP_INFO.nameTh} ระยอง`;
  const query = encodeURIComponent(place);
  const mapEmbedUrl = COOP_INFO.mapEmbedUrl || `https://www.google.com/maps?q=${query}&hl=th&z=16&output=embed`;
  const mapUrl = COOP_INFO.mapUrl || `https://www.google.com/maps/search/?api=1&query=${query}`;

  return (
    <div className="section">
      <div className="container">

        <div className="section-title-wrap">
          <span className="section-badge">ติดต่อและบริการ</span>
          <h1 className="section-title">ติดต่อเรา</h1>
          <p className="section-subtitle">ติดต่อสอบถามสหกรณ์ได้ตามช่องทางด้านล่าง</p>
          <div className="section-line" />
        </div>

        <div style={{ maxWidth: '720px', margin: '0 auto 4rem auto' }}>

            {/* Contact Info Card */}
            <div className="surface-card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div>
                <span className="badge badge-primary" style={{ marginBottom: '0.5rem' }}>ที่ทำการสหกรณ์</span>
                <h3 style={{ fontSize: '1.3rem', color: 'var(--primary-900)' }}>{COOP_INFO.nameTh}</h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <MapPin size={20} style={{ color: 'var(--primary-600)', flexShrink: 0, marginTop: '2px' }} />
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>{COOP_INFO.address}</span>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <Phone size={20} style={{ color: 'var(--primary-600)', flexShrink: 0 }} />
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>{COOP_INFO.phone}</span>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <Mail size={20} style={{ color: 'var(--primary-600)', flexShrink: 0 }} />
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>{COOP_INFO.email}</span>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <Clock size={20} style={{ color: 'var(--primary-600)', flexShrink: 0 }} />
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>{COOP_INFO.workHours}</span>
                </div>
              </div>

              {/* Google Map Section */}
              <div style={{
                borderRadius: '12px',
                overflow: 'hidden',
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-subtle)'
              }}>
                <iframe
                  title="Rayong Coop Location Map"
                  src={mapEmbedUrl}
                  width="100%"
                  height="320"
                  style={{ border: 0, display: 'block' }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <div style={{ padding: '0.75rem 1rem', display: 'flex', flexWrap: 'wrap', gap: '0.6rem 1rem', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-surface)' }}>
                  <div style={{ flex: '1 1 220px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    📍 {COOP_INFO.address}
                  </div>
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary btn-sm"
                    style={{ fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    <MapPin size={14} />
                    <span>นำทางด้วย Google Maps</span>
                  </a>
                </div>
              </div>

            </div>

        </div>

        {/* FAQs Accordion */}
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.4rem', color: 'var(--primary-900)' }}>คำถามที่พบบ่อย (FAQs)</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>คำถามที่สมาชิกสอบถามเข้ามาบ่อยที่สุด</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {faqs.map((faq, idx) => (
              <div key={idx} className="surface-card" style={{ overflow: 'hidden' }}>
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  style={{
                    width: '100%',
                    padding: '1.2rem 1.5rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    textAlign: 'left',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    color: 'var(--text-main)'
                  }}
                >
                  <span>{faq.q}</span>
                  {openFaq === idx ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
                {openFaq === idx && (
                  <div style={{ padding: '0 1.5rem 1.25rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6, borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
                    <RichTextContent value={faq.a} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
