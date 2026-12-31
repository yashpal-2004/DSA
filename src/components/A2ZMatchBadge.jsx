import React from 'react';
import { Layers3 } from 'lucide-react';
import { videosData } from '../data/a2zData';
import { getLeetCodeNumber } from '../data/a2zLeetcodeMap';

const mappedIds = new Set(videosData.map(video => getLeetCodeNumber(video.title)?.num?.match(/\d+/)?.[0]).filter(Boolean));

export function isA2ZMatch(id, topicId) {
    return !topicId?.startsWith('babbar') && topicId !== 'leetcode-top-150-plus' && mappedIds.has(String(id));
}

export function findA2ZVideo(id, topicId) {
    if (!isA2ZMatch(id, topicId)) return null;
    return videosData.find(video => getLeetCodeNumber(video.title)?.num?.match(/\d+/)?.[0] === String(id)) || null;
}

export default function A2ZMatchBadge({ id, topicId }) {
    if (!isA2ZMatch(id, topicId)) return null;
    return <span className="a2z-match-badge" title="Also mapped to a Striver A2Z video"><Layers3 size={12} /> A2Z</span>;
}
