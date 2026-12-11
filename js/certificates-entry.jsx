import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Folder from '../components/Folder.jsx';
import { certificateCategories, certificates } from '../data/certificates.js';

const formatDate = value => !value ? 'Date not listed' : /^\d{4}$/.test(value) ? value :
  new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
const countLabel = count => `${count} certificate${count === 1 ? '' : 's'}`;

function Icon({ type }) {
  const paths = {
    code: <><path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18" /></>,
    cloud: <path d="M7 18h11a4 4 0 0 0 .5-8A6.5 6.5 0 0 0 6 8a5 5 0 0 0 1 10Z" />,
    design: <><path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-3.7 1.5 1.5 0 0 1 1-2.8h2a4 4 0 0 0 4-4C21 6.4 17 3 12 3Z" /><circle cx="8" cy="9" r=".7"/><circle cx="12" cy="7" r=".7"/><circle cx="16" cy="9" r=".7"/></>,
    award: <><circle cx="12" cy="9" r="6"/><path d="m8 14-2 7 6-3 6 3-2-7"/></>
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]}</svg>;
}

function ArchiveFolder({ category, open, onOpen, onPreview }) {
  const host = useRef(null);
  const [size, setSize] = useState(1.35);
  const entries = certificates.filter(item => item.category === category.id);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setSize(Math.min(1.65, Math.max(.9, (entry.contentRect.width - 52) / 224)));
    });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  return <article className="archive-folder" ref={host}>
    <Folder
      label={category.name} size={size} mode="flap" variant="solid" color="#142a3d"
      paperColor="#e1edf5" tabPosition="left" layout="stack"
      items={entries.map(item => ({ image: item.thumbnail || item.image, title: item.title, alt: item.title }))}
      open={open} onOpenChange={onOpen} onItemClick={(_, index) => onPreview(entries[index])}
      draggable={false} zoomOnClick={false} closeOnOutsideClick={false}
      intro={false} tilt={.12} bounce={.1} speed={1.2}
      frontContent={<div className="archive-folder-face">
        <div className="archive-folder-top"><Icon type={category.icon}/><span>{countLabel(entries.length)}</span></div>
        <h3>{category.name}</h3><p>{category.description}</p>
        <div className="archive-folder-bottom"><span>{entries.length ? 'View certificates' : 'View folder'}</span><span>↗</span></div>
      </div>}
    />
  </article>;
}

function CertificateModal({ certificate, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (!certificate) return;
    const node = dialog.current;
    const focused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      if (node.open) node.close();
      document.body.style.overflow = previousOverflow;
      focused?.focus({ preventScroll: true });
    };
  }, [certificate]);
  if (!certificate) return null;
  return <dialog className="certificate-modal" ref={dialog} aria-labelledby="certificatePreviewTitle"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) { const r = dialog.current.getBoundingClientRect(); if(event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) onClose(); } }}>
    <div className="certificate-modal-top"><span>Certificate preview</span><button type="button" className="archive-icon-button" aria-label="Close certificate preview" onClick={onClose} autoFocus>×</button></div>
    <div className="certificate-preview"><img src={certificate.image} alt={`${certificate.title} certificate awarded to John Paul Hoquiton`} /></div>
    <div className="certificate-modal-detail">
      <h3 id="certificatePreviewTitle">{certificate.title}</h3>
      <p>{certificate.issuer} <span aria-hidden="true">·</span> {formatDate(certificate.date)}</p>
      {certificate.credentialId && <p className="credential-id">Credential ID: <span>{certificate.credentialId}</span></p>}
      <div className="certificate-modal-actions">
        <a href={certificate.pdf || certificate.image} target="_blank" rel="noopener noreferrer" className="archive-button">{certificate.pdf ? 'Open original PDF' : 'Open original image'} ↗</a>
        <a href={certificate.pdf || certificate.image} download className="archive-button archive-button-primary">Download certificate ↓</a>
        {certificate.verificationUrl && <a href={certificate.verificationUrl} target="_blank" rel="noopener noreferrer" className="archive-button">Verify credential ↗</a>}
      </div>
    </div>
  </dialog>;
}

function CertificateArchive() {
  const [opening, setOpening] = useState(null);
  const [selected, setSelected] = useState(null);
  const [preview, setPreview] = useState(null);
  const timer = useRef(null);
  const gallery = useRef(null);
  const overview = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!selected) return;
    gallery.current.focus({ preventScroll: true });
    gallery.current.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  }, [selected]);
  const openCategory = (id, isOpen) => {
    clearTimeout(timer.current);
    setOpening(isOpen ? id : null);
    if (isOpen) timer.current = setTimeout(() => setSelected(id), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520);
  };
  const goBack = () => {
    setSelected(null); setOpening(null);
    requestAnimationFrame(() => {
      const button = overview.current?.querySelector(`[aria-label="${certificateCategories.find(c => c.id === selected).name} folder"]`);
      button?.focus({ preventScroll: true });
      overview.current?.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
  };
  const category = certificateCategories.find(item => item.id === selected);
  const entries = certificates.filter(item => item.category === selected);
  return <>
    <div className="archive-overview" ref={overview} hidden={!!selected}>
      <div className="archive-folders">
        {certificateCategories.map(category => <ArchiveFolder key={category.id} category={category} open={opening === category.id} onOpen={open => openCategory(category.id, open)} onPreview={setPreview} />)}
      </div>
      <p className="archive-hint">Select a folder to explore <span aria-hidden="true">↗</span></p>
    </div>
    {selected && <div className="archive-gallery" ref={gallery} tabIndex={-1} aria-labelledby="archiveCategoryTitle">
      <button className="archive-button archive-back" type="button" onClick={goBack}>← Back to folders</button>
      <header className="archive-gallery-heading"><Icon type={category.icon}/><div><h3 id="archiveCategoryTitle">{category.name}</h3><p>{countLabel(entries.length)}</p></div></header>
      {entries.length ? <div className="certificate-grid">{entries.map(item => <article className="certificate-card" key={item.id}>
        <button className="certificate-open" type="button" onClick={() => setPreview(item)} aria-label={`Preview ${item.title}`}>
          <div className="certificate-thumbnail"><img src={item.thumbnail || item.image} alt="" loading="lazy" width="480" height="340"/><span>View certificate ↗</span></div>
          <div className="certificate-card-copy"><h4>{item.title}</h4><p>{item.issuer}</p><time dateTime={item.date}>{formatDate(item.date)}</time></div>
        </button>
        {item.credentialId && <p className="certificate-card-id">Credential ID <span>{item.credentialId}</span></p>}
        {item.verificationUrl && <a className="certificate-verify" href={item.verificationUrl} target="_blank" rel="noopener noreferrer">Verify credential ↗</a>}
      </article>)}</div> : <div className="archive-empty"><Icon type={category.icon}/><h4>No certificates added yet.</h4><p>New credentials will appear here.</p></div>}
    </div>}
    <CertificateModal certificate={preview} onClose={() => setPreview(null)}/>
  </>;
}

const mount = document.getElementById('certificateArchive');
if (mount) createRoot(mount).render(<CertificateArchive/>);
