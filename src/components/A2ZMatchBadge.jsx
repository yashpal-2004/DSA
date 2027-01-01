import React from 'react';
import { Layers3 } from 'lucide-react';
import { isA2ZMatch } from '../utils/a2zMatch';

export default function A2ZMatchBadge({ id, topicId }) {
    if (!isA2ZMatch(id, topicId)) return null;
    return <span className="a2z-match-badge" title="Also mapped to a Striver A2Z video"><Layers3 size={12} /> A2Z</span>;
}
