import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { findA2ZVideo } from '../utils/a2zMatch';
import A2ZVideoPlayer from './A2ZVideoPlayer';

export default function A2ZVideoButton({ id, topicId, compact = false }) {
    const [video, setVideo] = useState(null);
    const mappedVideo = findA2ZVideo(id, topicId);
    if (!mappedVideo) return null;

    return <>
        <button
            type="button"
            onClick={event => { event.stopPropagation(); setVideo(mappedVideo); }}
            title="Watch the mapped A2Z lesson"
            aria-label={'Watch A2Z video for question ' + id}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: compact ? '0' : '0.35rem', width: 'auto', height: 'auto', minHeight: '30px', border: '1px solid #dfcfc0', borderRadius: '8px', padding: compact ? '0.35rem' : '0.4rem 0.6rem', background: '#f3e5e4', color: 'var(--primary)', cursor: 'pointer', fontWeight: 700, fontSize: '0.75rem', whiteSpace: 'nowrap' }}
        ><Play size={compact ? 14 : 13} fill="currentColor" />{!compact && 'Video'}</button>
        <A2ZVideoPlayer video={video} onClose={() => setVideo(null)} />
    </>;
}
