import React from 'react';
import './SheetHero.css';

export default function SheetHero({ icon, eyebrow, title, description, total, solved, progress, levels, children }) {
    const IconComponent = icon;
    return <header className="sheet-hero">
        <div className="sheet-hero-main">
            <div className="sheet-hero-eyebrow"><IconComponent size={15} /> {eyebrow}</div>
            <h1 className="section-title">{title}</h1>
            <p>{description}</p>
            {total != null && <div className="sheet-hero-stats">
                <div><strong>{total}</strong><span>Total</span></div>
                <div><strong>{solved}</strong><span>Solved</span></div>
                <div><strong>{progress}%</strong><span>Progress</span></div>
            </div>}
            {children}
            {levels && <div className="sheet-hero-levels">
                {levels.map(level => <div key={level.label} className={'sheet-hero-level ' + level.label.toLowerCase()}>
                    <span>{level.label}</span><strong>{level.solved}<small> / {level.total}</small></strong>
                </div>)}
            </div>}
        </div>
    </header>;
}
