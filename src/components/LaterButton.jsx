import React from 'react';
import { Clock } from 'lucide-react';
import { laterKey, toggleLater, useLater } from '../utils/doLater';
import './Collection.css';

export default function LaterButton({ topicId, questionId, showLabel = false }) {
    const entries = useLater();
    const active = !!entries[laterKey(topicId, questionId)];
    return <button type="button" className={'later-button' + (active ? ' is-later' : '') + (showLabel ? ' has-label' : '')}
        aria-pressed={active} title={active ? 'Remove from Watch later' : 'Watch later'}
        aria-label={active ? 'Remove from Watch later' : 'Watch later'}
        onClick={event => { event.stopPropagation(); toggleLater(topicId, questionId); }}>
        <Clock size={17} />
        {showLabel && <span>{active ? 'Later' : 'Watch later'}</span>}
    </button>;
}
