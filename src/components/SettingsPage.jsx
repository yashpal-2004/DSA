import React, { useEffect, useState } from 'react';
import { CalendarDays, Check, Target } from 'lucide-react';
import {
    dateToInputValue, formatStudyTargetLabel, readStudyTargetDate,
    saveStudyTargetDate, STUDY_TARGET_CHANGED_EVENT
} from '../data/studyTarget';
import './SettingsPage.css';

const SettingsPage = () => {
    const [targetDate, setTargetDate] = useState(readStudyTargetDate);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        const refresh = () => setTargetDate(readStudyTargetDate());
        window.addEventListener(STUDY_TARGET_CHANGED_EVENT, refresh);
        window.addEventListener('storage', refresh);
        return () => {
            window.removeEventListener(STUDY_TARGET_CHANGED_EVENT, refresh);
            window.removeEventListener('storage', refresh);
        };
    }, []);

    const updateTarget = event => {
        if (!saveStudyTargetDate(event.target.value)) return;
        setTargetDate(readStudyTargetDate());
        setSaved(true);
    };

    return <div className="container settings-page">
        <header className="settings-hero">
            <div className="settings-hero-content">
                <div>
                    <div className="settings-eyebrow">Personalize your workspace</div>
                    <h1 className="section-title">Settings</h1>
                    <p>Manage the target date used across your study plan and progress widgets.</p>
                </div>
            </div>
        </header>

        <section className="settings-section" aria-labelledby="study-target-heading">
            <div className="settings-section-heading">
                <span className="settings-icon"><CalendarDays size={19} /></span>
                <div><h2 id="study-target-heading">Study target</h2><p>Choose when you want to complete your current preparation plan.</p></div>
            </div>
            <div className="settings-target-row">
                <label htmlFor="settings-target-date">Target completion date</label>
                <input id="settings-target-date" type="date" value={dateToInputValue(targetDate)} onChange={updateTarget} />
            </div>
            <div className="settings-target-summary">
                <span>Current target</span><strong>{formatStudyTargetLabel(targetDate)}</strong>
                {saved && <span className="settings-saved"><Check size={15} /> Saved</span>}
            </div>
            <p className="settings-help">Changing this date recalculates the daily and weekly question, video, and watch-time workload automatically.</p>
        </section>
    </div>;
};

export default SettingsPage;
