import React from 'react';
import { Layers3 } from 'lucide-react';
import { findA2ZVideos } from '../utils/a2zMatch';
import './A2ZBadges.css';

export default function A2ZMatchBadge({ id, topicId }) {
    const videos = findA2ZVideos(id, topicId);
    if (!videos.length) return null;
    const names = videos.map(video => video.title).join('\n');
    return <span className="a2z-match-badge" title={`A2Z course match${videos.length > 1 ? `es (${videos.length} lessons)` : ''}:\n${names}`}><Layers3 size={12} /> A2Z{videos.length > 1 && <small>{videos.length}</small>}</span>;
}
