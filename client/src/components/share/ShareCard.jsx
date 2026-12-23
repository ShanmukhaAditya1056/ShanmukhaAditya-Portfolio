import { useRef, useState } from 'react';
import { Check, Copy, Mail, Share2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog.jsx';
import { LinkedInIcon } from '../BrandIcons.jsx';
import { writeClipboard } from '../../lib/clipboard.js';
import { SHARE_URL, canNativeShare, nativeShare, shareTargets } from '../../lib/share.js';
import './ShareCard.css';

const ICONS = { linkedin: LinkedInIcon, email: Mail };

/**
 * The share card (lib/share.js opens it on computers; phones get the system share sheet instead):
 * a QR code to scan from another device, the link with a copy button, and a few places to post it.
 */
export default function ShareCard({ onClose }) {
  const [copied, setCopied] = useState(false);
  // The card mounts after its button is clicked, so hand focus back to that button explicitly on close.
  const [opener] = useState(() => document.activeElement);
  const copyButton = useRef(null);
  const copy = async () => {
    try {
      await writeClipboard(SHARE_URL);
      setCopied(true);
      toast.success('Link copied to clipboard');
    } catch {
      toast.error('Could not copy. Please copy the link by hand.');
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="sm:max-w-md"
        closeLabel="Close share card"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          copyButton.current?.focus();
        }}
        onCloseAutoFocus={(e) => {
          if (!opener?.isConnected || opener === document.body) return;
          e.preventDefault();
          opener.focus();
        }}
      >
        <DialogHeader>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-linen/90">Share</p>
          <DialogTitle>Share this portfolio</DialogTitle>
          <DialogDescription>Scan the code, copy the link, or send it straight on.</DialogDescription>
        </DialogHeader>
        <div className="sh overflow-y-auto px-5 py-5 sm:px-6">
          <img src="/share-qr.svg" alt={`QR code for ${SHARE_URL}`} width="168" height="168" className="sh__qr" />
          <div className="sh__link">
            <input readOnly value={SHARE_URL} aria-label="Portfolio link" onFocus={(e) => e.target.select()} className="sh__url" />
            <button ref={copyButton} type="button" className="sh__btn sh__btn--solid" onClick={copy}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>
          <ul className="sh__targets" aria-label="Share to">
            {shareTargets().map((t) => {
              const Icon = ICONS[t.k];
              const external = t.k !== 'email';
              return (
                <li key={t.k}>
                  <a href={t.href} className="sh__btn" {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                    <Icon aria-hidden="true" />
                    {t.label}
                    {external && <span className="sr-only"> (opens in a new tab)</span>}
                  </a>
                </li>
              );
            })}
            {canNativeShare() && (
              <li>
                <button type="button" className="sh__btn" onClick={nativeShare}>
                  <Share2 aria-hidden="true" /> More…
                </button>
              </li>
            )}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}
