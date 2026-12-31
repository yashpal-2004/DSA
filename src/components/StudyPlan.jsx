import React, { useEffect, useMemo, useState } from 'react';
import { getApps, initializeApp } from 'firebase/app';
import { doc, getFirestore, onSnapshot } from 'firebase/firestore';
import { Calendar, ChevronDown, ChevronUp, Clock, Target, BookOpen } from 'lucide-react';
import { submissionData } from '../data/submissions';
import { a2zDurations } from '../data/a2zDurations';
import './Planning.css';
import { getUniqueQuestions } from '../utils/questionIdentity';
import {
    dateToInputValue, formatStudyTargetLabel, readStudyTargetDate,
    saveStudyTargetDate, STUDY_TARGET_CHANGED_EVENT
} from '../data/studyTarget';

const a2zFirebaseConfig = {
    apiKey: 'AIzaSyBQF_MD3goWyEdF-CLKbIS6yStN9yD_ypg',
    authDomain: 'dsa-450-4fa5e.firebaseapp.com',
    projectId: 'dsa-450-4fa5e',
    storageBucket: 'dsa-450-4fa5e.firebasestorage.app',
    messagingSenderId: '363783581030',
    appId: '1:363783581030:web:4b354091054db1c151eca7',
    measurementId: 'G-5E57MSK5ZL'
};

function formatWatchTime(seconds) {
    const minutes = Math.ceil(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (hours && remainder) return `${hours}h ${remainder}m`;
    if (hours) return `${hours}h`;
    return `${remainder}m`;
}

const StudyPlan = ({ topics }) => {
    const [targetDate, setTargetDate] = useState(readStudyTargetDate);
    const [completedVideos, setCompletedVideos] = useState({});
    const [videoProgressLoaded, setVideoProgressLoaded] = useState(false);
    const [expandedMonth, setExpandedMonth] = useState(new Date().toLocaleString('default', { month: 'long', year: 'numeric' }));

    useEffect(() => {
        const refreshTarget = () => setTargetDate(readStudyTargetDate());
        window.addEventListener(STUDY_TARGET_CHANGED_EVENT, refreshTarget);
        window.addEventListener('storage', refreshTarget);
        return () => {
            window.removeEventListener(STUDY_TARGET_CHANGED_EVENT, refreshTarget);
            window.removeEventListener('storage', refreshTarget);
        };
    }, []);

    useEffect(() => {
        try {
            const app = getApps().find(existing => existing.name === 'a2z_dsa') || initializeApp(a2zFirebaseConfig, 'a2z_dsa');
            const a2zDb = getFirestore(app);
            return onSnapshot(doc(a2zDb, 'users', 'shared_global_user'), snapshot => {
                setCompletedVideos(snapshot.exists() ? snapshot.data().completed || {} : {});
                setVideoProgressLoaded(true);
            }, error => {
                console.warn('Could not load A2Z video progress for the weekly plan:', error);
                setVideoProgressLoaded(true);
            });
        } catch (error) {
            console.warn('Could not connect the A2Z video progress to the weekly plan:', error);
            setVideoProgressLoaded(true);
            return undefined;
        }
    }, []);

    const coreTopics = useMemo(() => topics.filter(topic => !topic.id.startsWith('babbar') && topic.id !== 'leetcode-top-150-plus'), [topics]);
    const allQuestions = useMemo(() => getUniqueQuestions(coreTopics), [coreTopics]);
    const totalSolved = allQuestions.filter(question => question.solved).length;
    const totalQuestions = allQuestions.length;
    const remainingQuestions = Math.max(0, totalQuestions - totalSolved);
    const now = new Date();
    const daysRemaining = Math.max(0, Math.ceil((targetDate - now) / 86400000));
    const weeksRemaining = Math.ceil(daysRemaining / 7);
    const dailyQuestionTarget = daysRemaining ? remainingQuestions / daysRemaining : 0;
    const weeklyQuestionTarget = weeksRemaining ? Math.ceil(remainingQuestions / weeksRemaining) : 0;
    const progressPercent = totalQuestions ? Math.round((totalSolved / totalQuestions) * 100) : 0;

    const remainingVideoList = a2zDurations.filter(video => !completedVideos[video.id]);
    const remainingVideos = remainingVideoList.length;
    const remainingVideoSeconds = remainingVideoList.reduce((total, video) => total + (video.duration || 0), 0);
    const weeklyVideoTarget = weeksRemaining ? Math.ceil(remainingVideos / weeksRemaining) : 0;
    const weeklyWatchSeconds = weeksRemaining ? Math.ceil(remainingVideoSeconds / weeksRemaining) : 0;

    const monthlyPlan = useMemo(() => {
        const months = [];
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        const solvedGrouped = {};
        const processedIds = new Set();
        const recordSolve = (dateInput, id) => {
            const date = new Date(dateInput);
            if (Number.isNaN(date.getTime()) || date < startOfYear || date > targetDate) return;
            const monthKey = date.toLocaleString('default', { month: 'long', year: 'numeric' });
            const weekIndex = Math.min(3, Math.floor((date.getDate() - 1) / 7));
            if (!solvedGrouped[monthKey]) solvedGrouped[monthKey] = { total: 0, weeks: [0, 0, 0, 0] };
            solvedGrouped[monthKey].total++;
            solvedGrouped[monthKey].weeks[weekIndex]++;
            processedIds.add(String(id));
        };

        submissionData.forEach(submission => {
            if (submission.status === 'Accepted' && !processedIds.has(String(submission.id))) {
                recordSolve(submission.date, submission.id);
            }
        });
        allQuestions.forEach(question => {
            if (question.solved && question.solvedAt && !processedIds.has(String(question.id))) {
                recordSolve(question.solvedAt, question.id);
            }
        });

        let monthDate = new Date(startOfYear);
        while (monthDate <= targetDate) {
            const monthLabel = monthDate.toLocaleString('default', { month: 'long', year: 'numeric' });
            const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
            const isPast = monthStart < new Date(now.getFullYear(), now.getMonth(), 1);
            const isCurrent = monthDate.getMonth() === now.getMonth() && monthDate.getFullYear() === now.getFullYear();
            const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
            const periodStart = isCurrent ? now.getDate() : 1;
            const periodEnd = monthDate.getFullYear() === targetDate.getFullYear() && monthDate.getMonth() === targetDate.getMonth()
                ? Math.min(monthEnd.getDate(), targetDate.getDate()) : monthEnd.getDate();
            const daysInPlan = isCurrent ? Math.max(1, periodEnd - periodStart + 1) : Math.max(0, periodEnd - periodStart + 1);
            const monthTarget = !isPast && daysRemaining ? Math.ceil(dailyQuestionTarget * daysInPlan) : 0;
            const achieved = solvedGrouped[monthLabel] || { total: 0, weeks: [0, 0, 0, 0] };
            const base = Math.floor(monthTarget / 4);
            const extra = monthTarget % 4;
            const weeks = Array.from({ length: 4 }, (_, index) => ({
                label: `Week ${index + 1}`,
                target: monthTarget ? base + (index < extra ? 1 : 0) : 0,
                achieved: achieved.weeks[index] || 0
            }));
            months.push({ month: monthLabel, target: monthTarget, achieved: achieved.total, weeks, isPast, isCurrent });
            monthDate.setMonth(monthDate.getMonth() + 1);
        }
        return months;
    }, [allQuestions, dailyQuestionTarget, daysRemaining, now, targetDate]);

    const handleTargetChange = event => {
        if (saveStudyTargetDate(event.target.value)) setTargetDate(readStudyTargetDate());
    };

    return (
        <div className="container planning-page">
            <header>
                <div className="planning-eyebrow">Schedule</div>
                <h1 className="section-title">Study Plan</h1>
                <p>Your weekly workload updates with your progress and target date.</p>
            </header>
            <section className="planning-target-bar">
                <div><Calendar size={18} /><span>Target date</span><strong>{formatStudyTargetLabel(targetDate)}</strong></div>
                <label>
                    <span className="sr-only">Change study target date</span>
                    <input type="date" value={dateToInputValue(targetDate)} onChange={handleTargetChange} aria-label="Change study target date" />
                </label>
            </section>
            <section className="planning-summary" aria-label="Study pace">
                {[
                    ['Days remaining', daysRemaining],
                    ['Daily question target', `${dailyQuestionTarget.toFixed(2)} / day`],
                    ['Questions left', remainingQuestions],
                    ['Videos left', videoProgressLoaded ? remainingVideos : 'Loading']
                ].map(([label, value]) => <div className="planning-card" key={label}>
                    <div className="planning-eyebrow">{label}</div><strong>{value}</strong>
                </div>)}
            </section>
            <section className="planning-card planning-weekly-load" aria-labelledby="weekly-load-title">
                <div className="planning-weekly-heading">
                    <div><div className="planning-eyebrow">Deadline-aware pace</div><h2 id="weekly-load-title">Your weekly workload</h2></div>
                    <span>{weeksRemaining ? `${weeksRemaining} week${weeksRemaining === 1 ? '' : 's'} to go` : 'Target date reached'}</span>
                </div>
                <div className="planning-weekly-grid">
                    <article><span><Target size={16} /> Questions</span><strong>{weeksRemaining ? `${weeklyQuestionTarget} / week` : remainingQuestions ? 'Past due' : 'Complete'}</strong><small>{remainingQuestions} remaining</small></article>
                    <article><span><BookOpen size={16} /> A2Z videos</span><strong>{weeksRemaining ? `${weeklyVideoTarget} / week` : remainingVideos ? 'Past due' : 'Complete'}</strong><small>{videoProgressLoaded ? `${remainingVideos} remaining` : 'Syncing video progress'}</small></article>
                    <article><span><Clock size={16} /> Watch time</span><strong>{weeksRemaining ? `${formatWatchTime(weeklyWatchSeconds)} / week` : remainingVideoSeconds ? 'Past due' : 'Complete'}</strong><small>{formatWatchTime(remainingVideoSeconds)} total left</small></article>
                </div>
                <p className="planning-weekly-note">The weekly targets recalculate when a question is solved, an A2Z video is marked complete, or you change the deadline.</p>
            </section>
            <section className="planning-card planning-overall">
                <div className="planning-progress"><strong>Overall question progress</strong><strong>{progressPercent}%</strong></div>
                <div className="planning-track"><span style={{ width: progressPercent + '%' }} /></div>
                <p>{totalSolved} of {totalQuestions} questions solved</p>
            </section>
            <div className="planning-phase-heading"><h2>Monthly schedule</h2><span>Expand a month for weekly details</span></div>
            <div className="planning-months">
                {[...monthlyPlan.filter(month => !month.isPast), ...monthlyPlan.filter(month => month.isPast).reverse()].map((month, index, orderedMonths) => <React.Fragment key={month.month}>
                    {month.isPast && (index === 0 || !orderedMonths[index - 1].isPast) &&
                        <div className="planning-phase-heading"><h2>Past months</h2><span>Most recent first</span></div>}
                    <section className="planning-month">
                        <button className="planning-month-toggle" aria-expanded={expandedMonth === month.month}
                            onClick={() => setExpandedMonth(expandedMonth === month.month ? null : month.month)}>
                            <span><strong>{month.month}</strong>{month.isCurrent && <small>Current</small>}</span>
                            <span>{month.achieved} solved · {month.target} target</span>
                            {expandedMonth === month.month ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </button>
                        {expandedMonth === month.month && <div className="planning-weeks">
                            {month.weeks.map(week => <div className="planning-week" key={week.label}>
                                <div className="planning-eyebrow">{week.label}</div>
                                <strong>{week.achieved} / {week.target}</strong>
                                <span>solved / target</span>
                            </div>)}
                        </div>}
                    </section>
                </React.Fragment>)}
            </div>
        </div>
    );
};

export default StudyPlan;
