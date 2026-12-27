import React from 'react';
import './StudyLoader.css';

const StudyLoader = ({ message = 'Loading your workspace', compact = false }) => (
    <div className={`study-loader${compact ? ' study-loader-compact' : ''}`} role="status" aria-live="polite" aria-label={message}>
        <div className="study-loader-content">
            <div className="study-loader-emblem" aria-hidden="true">
                <div className="study-loader-orbit" />
                <img src="/algoatlas.svg" alt="" />
            </div>
            <div className="study-loader-brand">AlgoAtlas</div>
            <div className="study-loader-track" aria-hidden="true"><span /></div>
        </div>
    </div>
);

export default StudyLoader;
