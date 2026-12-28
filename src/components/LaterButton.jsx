import React from 'react';
import { Clock } from 'lucide-react';
import { laterKey, toggleLater, useLater } from '../utils/doLater';

export default function LaterButton({ topicId, questionId }) {
    const entries = useLater();
    const active = !!entries[laterKey(topicId, questionId)];
    return <button type="button" className={'later-button' + (active ? ' is-later' : '')}
        aria-pressed={active} title={active ? 'Remove from Do later' : 'Do later'}
        aria-label={active ? 'Remove from Do later' : 'Do later'}
        onClick={event => { event.stopPropagation(); toggleLater(topicId, questionId); }}>
        <Clock size={17} />
    </button>;
}
