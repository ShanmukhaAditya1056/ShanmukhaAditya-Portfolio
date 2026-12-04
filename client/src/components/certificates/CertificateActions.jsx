import { lazy, Suspense, useEffect, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import './CertificateActions.css';

// the envelope viewer (fetched when a View button is first pointed at)
const loadCertificateViewer = () => import('./CertificateViewer.jsx');
const CertificateViewer = lazy(loadCertificateViewer);

/* ---------- certificate files: only link what actually exists ---------- */
const fileChecks = new Map();
/** True once the file is confirmed to exist (SPA fallbacks answer missing files with index.html). */
function useFileAvailable(url) {
  const [ok, setOk] = useState(() => fileChecks.get(url) === true);
  useEffect(() => {
    if (!url) return undefined;
    let alive = true;
    if (!fileChecks.has(url)) {
      fileChecks.set(
        url,
        fetch(url, { method: 'HEAD' })
          .then((r) => r.ok && !(r.headers.get('content-type') || '').includes('text/html'))
          .catch(() => false)
      );
    }
    Promise.resolve(fileChecks.get(url)).then((v) => {
      fileChecks.set(url, v);
      if (alive) setOk(v);
    });
    return () => {
      alive = false;
    };
  }, [url]);
  return ok;
}

/**
 * View / Download for a certificate (data/experienceData.js). With an `image` and `envelope`, a plain click on
 * View opens the envelope viewer; ctrl/cmd/shift/middle clicks still open the file. Missing files show "pending".
 */
export default function CertificateActions({ cert }) {
  const available = useFileAvailable(cert.file);
  const [viewing, setViewing] = useState(false);
  if (!cert.file || !available) return <span className="ex__pending">Certificate file pending</span>;
  const envelope = Boolean(cert.image && cert.envelope);
  const onView = (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setViewing(true);
  };
  return (
    <span className="ex__actions">
      <a
        href={cert.file}
        target="_blank"
        rel="noopener noreferrer"
        className="ex__act"
        aria-label={envelope ? `View ${cert.title} certificate` : `View ${cert.title} certificate (opens in a new tab)`}
        aria-haspopup={envelope ? 'dialog' : undefined}
        onClick={envelope ? onView : undefined}
        onPointerEnter={envelope ? loadCertificateViewer : undefined}
        onFocus={envelope ? loadCertificateViewer : undefined}
      >
        <Eye aria-hidden="true" /> View
      </a>
      <a href={cert.file} download={cert.downloadName} className="ex__act" aria-label={`Download ${cert.title} certificate`}>
        <Download aria-hidden="true" /> Download
      </a>
      {viewing && (
        <Suspense fallback={null}>
          <CertificateViewer cert={cert} onClose={() => setViewing(false)} />
        </Suspense>
      )}
    </span>
  );
}
