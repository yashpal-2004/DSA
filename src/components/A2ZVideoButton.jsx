import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Play } from 'lucide-react';
import { findA2ZVideos } from '../utils/a2zMatch';
import A2ZVideoPlayer from './A2ZVideoPlayer';

export default function A2ZVideoButton({ id, topicId, compact = false }) {
    const [video, setVideo] = useState(null);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [pickerPosition, setPickerPosition] = useState({ top: 0, left: 0 });
    const triggerRef = useRef(null);
    const menuRef = useRef(null);
    const mappedVideos = findA2ZVideos(id, topicId);

    useLayoutEffect(() => {
        if (!pickerOpen) return undefined;
        const updatePosition = () => {
            const rect = triggerRef.current?.getBoundingClientRect();
            if (!rect) return;
            const width = Math.min(360, window.innerWidth - 24);
            const estimatedHeight = Math.min(280, mappedVideos.length * 58 + 16);
            const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
            const below = rect.bottom + 6;
            const top = below + estimatedHeight <= window.innerHeight - 12
                ? below
                : Math.max(12, rect.top - estimatedHeight - 6);
            setPickerPosition({ top, left });
        };
        const handlePointerDown = event => {
            if (!triggerRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) setPickerOpen(false);
        };
        const handleKeyDown = event => {
            if (event.key === 'Escape') setPickerOpen(false);
        };
        updatePosition();
        window.addEventListener('resize', updatePosition);
        window.addEventListener('scroll', updatePosition, true);
        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('resize', updatePosition);
            window.removeEventListener('scroll', updatePosition, true);
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [pickerOpen, mappedVideos.length]);

    if (!mappedVideos.length) return null;

    return <>
        {mappedVideos.length === 1 ? <button
            type="button"
            onClick={event => { event.stopPropagation(); setVideo(mappedVideos[0]); }}
            title={'Watch A2Z lesson: ' + mappedVideos[0].title}
            aria-label={'Watch A2Z video for question ' + id}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: compact ? '0' : '0.35rem', width: 'auto', height: 'auto', minHeight: '30px', border: '1px solid #dfcfc0', borderRadius: '8px', padding: compact ? '0.35rem' : '0.4rem 0.6rem', background: '#f3e5e4', color: 'var(--primary)', cursor: 'pointer', fontWeight: 700, fontSize: '0.75rem', whiteSpace: 'nowrap' }}
        ><Play size={compact ? 14 : 13} fill="currentColor" />{!compact && 'Video'}</button> : <span className={'a2z-video-picker' + (compact ? ' is-compact' : '')} onClick={event => event.stopPropagation()}>
            <button type="button" ref={triggerRef} className="a2z-video-picker-trigger" aria-haspopup="menu" aria-expanded={pickerOpen}
                aria-label={`Choose A2Z lesson for question ${id}`} title={`Choose from ${mappedVideos.length} A2Z lessons`}
                onClick={() => setPickerOpen(open => !open)}><Play size={compact ? 14 : 13} fill="currentColor" />{!compact && <>Video <small>{mappedVideos.length}</small></>}</button>
            {pickerOpen && createPortal(<div ref={menuRef} className="a2z-video-picker-menu is-portaled" role="menu" style={pickerPosition}>
                {mappedVideos.map((mappedVideo, index) => <button type="button" role="menuitem" key={mappedVideo.id} onClick={event => {
                    event.stopPropagation();
                    setPickerOpen(false);
                    setVideo(mappedVideo);
                }}><span><small>Lesson {index + 1}</small>{mappedVideo.title}</span><Play size={14} fill="currentColor" /></button>)}
            </div>, document.body)}
        </span>}
        <A2ZVideoPlayer video={video} onClose={() => setVideo(null)} />
    </>;
}
