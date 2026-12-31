import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, X } from 'lucide-react';

/** Shared player used by the A2Z course and questions mapped to its videos. */
export default function A2ZVideoPlayer({ video, onClose }) {
    useEffect(() => {
        if (!video) return undefined;
        const handleKeyDown = event => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [video, onClose]);

    if (!video) return null;

    return createPortal(
        <div
            onClick={onClose}
            style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(25, 12, 19, 0.78)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-label={video.title}
                onClick={event => event.stopPropagation()}
                style={{ width: 'min(960px, 100%)', maxHeight: '95vh', overflow: 'auto', borderRadius: '16px', background: 'var(--bg-card, #f8f3ed)', color: 'var(--text-main, #34212a)', boxShadow: '0 24px 80px rgba(0,0,0,.35)' }}
            >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '14px 18px' }}>
                    <strong>{video.title}</strong>
                    <button type="button" autoFocus onClick={onClose} aria-label="Close video" style={{ border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer', display: 'flex' }}><X size={22} /></button>
                </div>
                <iframe
                    src={`https://www.youtube.com/embed/${encodeURIComponent(video.id)}?autoplay=1&rel=0`}
                    title={video.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', border: 0, background: '#000' }}
                />
                <div style={{ padding: '12px 18px', fontSize: '0.85rem' }}>
                    <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        Open on YouTube <ExternalLink size={14} />
                    </a>
                </div>
            </section>
        </div>,
        document.body
    );
}
