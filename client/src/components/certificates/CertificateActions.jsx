import { lazy, Suspense, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import './CertificateActions.css';

// the envelope viewer (fetched when a View button is first pointed at)
const loadCertificateViewer = () => import('./CertificateViewer.jsx');
const CertificateViewer = lazy(loadCertificateViewer);

/**
 * View / Download for a certificate (data/experienceData.js). With an `image` and `envelope`, a plain click on
 * View opens the envelope viewer; ctrl/cmd/shift/middle clicks still open the file. A certificate with no `file`
 * says so; tests/unit/data.test.js checks that every listed file exists, so nothing is requested blindly.
 */
export default function CertificateActions({ cert }) {
  const [viewing, setViewing] = useState(false);
  if (!cert.file) return <span className="ex__pending">Certificate file not available yet</span>;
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
