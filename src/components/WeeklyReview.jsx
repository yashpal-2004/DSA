import React, { useEffect, useMemo, useState } from 'react';
import { getApps, initializeApp } from 'firebase/app';
import { doc, getFirestore, onSnapshot } from 'firebase/firestore';
import { Activity, ArrowRight, BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Flame, Target } from 'lucide-react';
import { submissionData } from '../data/submissions';
import { a2zDurations } from '../data/a2zDurations';
import { videosData } from '../data/a2zData';
import { getLeetCodeNumber } from '../data/a2zLeetcodeMap';
import { getQuestionIdentity, getUniqueQuestions } from '../utils/questionIdentity';
import { getStudyDateKey } from '../utils/studyDay';
import { readStudyTargetDate, STUDY_TARGET_CHANGED_EVENT } from '../data/studyTarget';
import './WeeklyReview.css';

const firebaseConfig = {
    apiKey: 'AIzaSyBQF_MD3goWyEdF-CLKbIS6yStN9yD_ypg', authDomain: 'dsa-450-4fa5e.firebaseapp.com',
    projectId: 'dsa-450-4fa5e', storageBucket: 'dsa-450-4fa5e.firebasestorage.app',
    messagingSenderId: '363783581030', appId: '1:363783581030:web:4b354091054db1c151eca7', measurementId: 'G-5E57MSK5ZL'
};

function dateFromKey(key) {
    const [year, month, day] = key.split('-').map(Number);
    return new Date(year, month - 1, day, 12);
}
function keyFromDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function addDays(date, count) { const next = new Date(date); next.setDate(next.getDate() + count); return next; }
function mondayOf(date) { const result = new Date(date); result.setDate(result.getDate() - ((result.getDay() + 6) % 7)); return result; }
function weekLabel(start) {
    const end = addDays(start, 6);
    const fmt = { day: 'numeric', month: 'short' };
    return `${start.toLocaleDateString('en-GB', fmt)} – ${end.toLocaleDateString('en-GB', fmt)}`;
}
function timeLabel(seconds = 0) {
    const mins = Math.round(seconds / 60);
    const hours = Math.floor(mins / 60);
    const rest = mins % 60;
    return hours ? `${hours}h ${rest}m` : `${rest}m`;
}
function durationFor(id) { return Number(a2zDurations.find(video => String(video.id) === String(id))?.duration || 0); }
function prettyDelta(value, period = 'week') {
    if (!value) return 'Same as last week';
    return `${value > 0 ? '+' : '−'}${Math.abs(value)} vs last ${period}`;
}

export default function WeeklyReview({ topics }) {
    const [completedVideos, setCompletedVideos] = useState({});
    const [videoReady, setVideoReady] = useState(false);
    const [targetDate, setTargetDate] = useState(readStudyTargetDate);
    const [now, setNow] = useState(() => new Date());
    const [loadError, setLoadError] = useState(false);
    const [reviewPeriod, setReviewPeriod] = useState('week');
    const [periodOffset, setPeriodOffset] = useState(0);

    useEffect(() => {
        const app = getApps().find(item => item.name === 'a2z_dsa') || initializeApp(firebaseConfig, 'a2z_dsa');
        return onSnapshot(doc(getFirestore(app), 'users', 'shared_global_user'), snapshot => {
            setCompletedVideos(snapshot.exists() ? snapshot.data().completed || {} : {});
            setLoadError(false);
            setVideoReady(true);
        }, () => { setLoadError(true); setVideoReady(true); });
    }, []);
    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 60000);
        const refresh = () => setTargetDate(readStudyTargetDate());
        window.addEventListener(STUDY_TARGET_CHANGED_EVENT, refresh);
        window.addEventListener('storage', refresh);
        return () => { window.clearInterval(timer); window.removeEventListener(STUDY_TARGET_CHANGED_EVENT, refresh); window.removeEventListener('storage', refresh); };
    }, []);

    const uniqueQuestions = useMemo(() => getUniqueQuestions(topics), [topics]);
    const questionHistory = useMemo(() => {
        const byIdentity = new Map(uniqueQuestions.map(question => [getQuestionIdentity(question, question.topicId), question]));
        const events = [];
        const seen = new Set();
        const mappedVideoDates = new Map();
        // A2Z checkmarks are synced with main-sheet LeetCode questions. Their
        // completion date can recover the original day if an old solve was
        // migrated with a newer fallback timestamp.
        Object.entries(completedVideos).forEach(([videoId, timestamp]) => {
            const numeric = Number(timestamp);
            if (!Number.isFinite(numeric) || numeric <= 0) return;
            const video = videosData.find(item => String(item.id) === String(videoId));
            const number = getLeetCodeNumber(video?.title || '')?.num?.match(/\d+/)?.[0];
            if (!number) return;
            const identity = `leetcode:${number}`;
            const date = getStudyDateKey(new Date(numeric));
            if (!byIdentity.has(identity) || !date) return;
            const priorDate = mappedVideoDates.get(identity);
            if (!priorDate || date < priorDate) mappedVideoDates.set(identity, date);
        });
        // Imported accepted history is used first, matching the Activity page's dedupe order.
        for (const submission of submissionData) {
            if (submission.status !== 'Accepted') continue;
            const identity = `leetcode:${submission.id}`;
            const question = byIdentity.get(identity);
            if (!question || seen.has(identity) || !/^\d{4}-\d{2}-\d{2}$/.test(submission.date || '')) continue;
            seen.add(identity);
            events.push({ identity, date: submission.date, question });
        }
        for (const question of uniqueQuestions) {
            const identity = getQuestionIdentity(question, question.topicId);
            const timestamp = question.firstSolvedAt || question.solvedAt;
            if (seen.has(identity) || (!timestamp && !mappedVideoDates.has(identity))) continue;
            const storedDate = timestamp ? getStudyDateKey(new Date(timestamp)) : '';
            const videoDate = mappedVideoDates.get(identity) || '';
            const date = storedDate && videoDate ? (storedDate < videoDate ? storedDate : videoDate) : (storedDate || videoDate);
            if (!date) continue;
            seen.add(identity);
            events.push({ identity, date, question });
        }
        return events;
    }, [uniqueQuestions, completedVideos]);

    const currentStart = useMemo(() => mondayOf(dateFromKey(getStudyDateKey(now))), [now]);
    const currentStartKey = keyFromDate(currentStart);
    const currentWeek = useMemo(() => {
        const endKey = keyFromDate(addDays(currentStart, 7));
        const questions = questionHistory.filter(event => event.date >= currentStartKey && event.date < endKey);
        const videos = Object.entries(completedVideos).flatMap(([id, timestamp]) => {
            const numeric = Number(timestamp);
            if (!Number.isFinite(numeric) || numeric <= 0) return [];
            const date = getStudyDateKey(new Date(numeric));
            return date >= currentStartKey && date < endKey ? [{ id, date, duration: durationFor(id) }] : [];
        });
        return { questions, videos };
    }, [questionHistory, completedVideos, currentStartKey, currentStart]);
    const periodStart = useMemo(() => reviewPeriod === 'week'
        ? addDays(currentStart, periodOffset * 7)
        : new Date(currentStart.getFullYear(), currentStart.getMonth() + periodOffset, 1, 12),
    [reviewPeriod, periodOffset, currentStart]);
    const previousPeriodStart = reviewPeriod === 'week'
        ? addDays(periodStart, -7)
        : new Date(periodStart.getFullYear(), periodStart.getMonth() - 1, 1, 12);
    const periodEnd = reviewPeriod === 'week'
        ? addDays(periodStart, 7)
        : new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, 1, 12);
    const periodStartKey = keyFromDate(periodStart);
    const periodEndKey = keyFromDate(periodEnd);
    const previousPeriodStartKey = keyFromDate(previousPeriodStart);
    const allVideoEvents = useMemo(() => Object.entries(completedVideos).flatMap(([id, timestamp]) => {
        const numeric = Number(timestamp);
        if (!Number.isFinite(numeric) || numeric <= 0) return [];
        return [{ id, date: getStudyDateKey(new Date(numeric)), duration: durationFor(id) }];
    }), [completedVideos]);
    const periodData = useMemo(() => ({
        questions: questionHistory.filter(event => event.date >= periodStartKey && event.date < periodEndKey),
        videos: allVideoEvents.filter(event => event.date >= periodStartKey && event.date < periodEndKey)
    }), [questionHistory, allVideoEvents, periodStartKey, periodEndKey]);
    const previousPeriodData = useMemo(() => ({
        questions: questionHistory.filter(event => event.date >= previousPeriodStartKey && event.date < periodStartKey),
        videos: allVideoEvents.filter(event => event.date >= previousPeriodStartKey && event.date < periodStartKey)
    }), [questionHistory, allVideoEvents, previousPeriodStartKey, periodStartKey]);
    const chartRows = useMemo(() => {
        if (reviewPeriod === 'week') return Array.from({ length: 7 }, (_, index) => {
            const date = addDays(periodStart, index);
            const key = keyFromDate(date);
            const questions = periodData.questions.filter(event => event.date === key);
            const videos = periodData.videos.filter(event => event.date === key);
            return { key, label: date.toLocaleDateString('en-US', { weekday: 'short' }), sublabel: date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }), questions, videos, today: key === getStudyDateKey(now) };
        });
        const monthDays = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, 0).getDate();
        const bucketCount = Math.ceil(monthDays / 7);
        return Array.from({ length: bucketCount }, (_, index) => {
            const firstDay = index * 7 + 1;
            const lastDay = Math.min(firstDay + 6, monthDays);
            const startKey = keyFromDate(new Date(periodStart.getFullYear(), periodStart.getMonth(), firstDay, 12));
            const endKey = keyFromDate(new Date(periodStart.getFullYear(), periodStart.getMonth(), lastDay + 1, 12));
            const questions = periodData.questions.filter(event => event.date >= startKey && event.date < endKey);
            const videos = periodData.videos.filter(event => event.date >= startKey && event.date < endKey);
            const today = getStudyDateKey(now);
            return { key: String(index), label: `Week ${index + 1}`, sublabel: `${firstDay}–${lastDay}`, questions, videos, today: today >= startKey && today < endKey };
        });
    }, [reviewPeriod, periodData, periodStart, now]);
    const topicRows = useMemo(() => {
        const grouped = new Map();
        periodData.questions.forEach(({ question }) => {
            const name = question.topicName || 'Other';
            grouped.set(name, (grouped.get(name) || 0) + 1);
        });
        return [...grouped.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    }, [periodData.questions]);
    const difficultyRows = useMemo(() => ['Easy', 'Medium', 'Hard'].map(level => ({
        level,
        count: periodData.questions.filter(({ question }) => String(question.difficulty || '').toLowerCase() === level.toLowerCase()).length
    })), [periodData.questions]);

    const weekQuestionCount = currentWeek.questions.length;
    const weekVideoCount = currentWeek.videos.length;
    const weekVideoSeconds = currentWeek.videos.reduce((sum, item) => sum + item.duration, 0);
    const currentQuestionCount = periodData.questions.length;
    const lastQuestionCount = previousPeriodData.questions.length;
    const currentVideoCount = periodData.videos.length;
    const lastVideoCount = previousPeriodData.videos.length;
    const currentVideoSeconds = periodData.videos.reduce((sum, item) => sum + item.duration, 0);
    const previousVideoSeconds = previousPeriodData.videos.reduce((sum, item) => sum + item.duration, 0);
    const maxQuestions = Math.max(1, ...chartRows.map(day => day.questions.length));
    const maxVideos = Math.max(1, ...chartRows.map(day => day.videos.length));
    const questionTotal = uniqueQuestions.length;
    const questionSolved = uniqueQuestions.filter(question => question.solved).length;
    const remainingQuestions = Math.max(0, questionTotal - questionSolved);
    const videoTotal = a2zDurations.length;
    const videoDone = Object.keys(completedVideos).filter(id => a2zDurations.some(video => String(video.id) === String(id))).length;
    const remainingVideos = Math.max(0, videoTotal - videoDone);
    const remainingVideoSeconds = a2zDurations.filter(video => !completedVideos[video.id]).reduce((sum, video) => sum + Number(video.duration || 0), 0);
    const today = dateFromKey(getStudyDateKey(now));
    const daysRemaining = Math.max(1, Math.ceil((targetDate.getTime() - today.getTime()) / 86400000));
    const daysLeftThisWeek = Math.max(1, 7 - ((today.getDay() + 6) % 7));
    const weekQuestionTarget = Math.min(remainingQuestions, Math.ceil(remainingQuestions / daysRemaining * Math.min(daysLeftThisWeek, daysRemaining)));
    const weekVideoTarget = Math.min(remainingVideos, Math.ceil(remainingVideos / daysRemaining * Math.min(daysLeftThisWeek, daysRemaining)));
    const weekTimeTarget = Math.ceil(remainingVideoSeconds / daysRemaining * Math.min(daysLeftThisWeek, daysRemaining));
    const nextWeekQuestionTarget = Math.min(remainingQuestions, Math.ceil(remainingQuestions / daysRemaining * Math.min(7, daysRemaining)));
    const nextWeekVideoTarget = Math.min(remainingVideos, Math.ceil(remainingVideos / daysRemaining * Math.min(7, daysRemaining)));
    const nextWeekTimeTarget = Math.ceil(remainingVideoSeconds / daysRemaining * Math.min(7, daysRemaining));
    const barMax = Math.max(maxQuestions, maxVideos, 1);
    const titleMonth = periodStart.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const periodName = reviewPeriod === 'week' ? 'week' : 'month';

    return <div className="weekly-review page-container">
        <header className="weekly-review-hero">
            <div className="weekly-review-kicker"><Activity size={16} /> YOUR STUDY REVIEW</div>
            <h1>Weekly review</h1>
            <p>A clear look at what you solved, watched, and what to take into next week.</p>
            <div className="weekly-review-controls">
                <div className="weekly-review-period"><CalendarDays size={16} /> {reviewPeriod === 'week' ? weekLabel(periodStart) : titleMonth} <span>·</span> study days reset at 5:30 AM</div>
                <div className="weekly-period-toggle" role="group" aria-label="Review period">
                    <button type="button" className={reviewPeriod === 'week' ? 'active' : ''} aria-pressed={reviewPeriod === 'week'} onClick={() => { setReviewPeriod('week'); setPeriodOffset(0); }}>Week</button>
                    <button type="button" className={reviewPeriod === 'month' ? 'active' : ''} aria-pressed={reviewPeriod === 'month'} onClick={() => { setReviewPeriod('month'); setPeriodOffset(0); }}>Month</button>
                </div>
                <div className="weekly-period-nav" role="group" aria-label={`Change ${reviewPeriod}`}>
                    <button type="button" aria-label={`Previous ${reviewPeriod}`} title={`Previous ${reviewPeriod}`} onClick={() => setPeriodOffset(offset => offset - 1)}><ChevronLeft size={17}/></button>
                    <button type="button" aria-label={`Next ${reviewPeriod}`} title={`Next ${reviewPeriod}`} disabled={periodOffset >= 0} onClick={() => setPeriodOffset(offset => Math.min(0, offset + 1))}><ChevronRight size={17}/></button>
                    <button type="button" className="weekly-period-today" disabled={periodOffset === 0} onClick={() => setPeriodOffset(0)}>Today</button>
                </div>
            </div>
        </header>

        <section className="weekly-review-summary" aria-label={`This ${periodName} summary`}>
            <article className="weekly-summary-card summary-question"><span className="weekly-summary-icon"><Check size={18}/></span><div><span className="weekly-summary-label">Questions solved</span><strong>{currentQuestionCount}</strong><small>{prettyDelta(currentQuestionCount - lastQuestionCount, periodName)} <span>({lastQuestionCount} last {periodName})</span></small></div></article>
            <article className="weekly-summary-card summary-video"><span className="weekly-summary-icon"><BookOpen size={18}/></span><div><span className="weekly-summary-label">A2Z videos completed</span><strong>{currentVideoCount}</strong><small>{prettyDelta(currentVideoCount - lastVideoCount, periodName)} <span>({lastVideoCount} last {periodName})</span></small></div></article>
            <article className="weekly-summary-card summary-time"><span className="weekly-summary-icon"><Clock3 size={18}/></span><div><span className="weekly-summary-label">Video watch time</span><strong>{timeLabel(currentVideoSeconds)}</strong><small>{timeLabel(previousVideoSeconds)} last {periodName}</small></div></article>
            <article className="weekly-summary-card summary-target"><span className="weekly-summary-icon"><Target size={18}/></span><div><span className="weekly-summary-label">Remaining to target date</span><strong>{remainingQuestions} Q · {remainingVideos} V</strong><small>Target: {targetDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</small></div></article>
        </section>

        <section className="weekly-review-grid">
            <article className="weekly-panel weekly-activity-panel">
                <div className="weekly-panel-heading"><div><span className="weekly-eyebrow">{reviewPeriod === 'week' ? 'DAILY ACTIVITY' : 'MONTHLY ACTIVITY'}</span><h2>{reviewPeriod === 'week' ? weekLabel(periodStart) : titleMonth}</h2></div><div className="weekly-chart-legend"><span><i className="legend-question"/>Questions</span><span><i className="legend-video"/>Videos</span></div></div>
                <div className={'weekly-day-chart' + (reviewPeriod === 'month' ? ' is-monthly-chart' : '')} role="img" aria-label={`Questions and A2Z videos completed ${reviewPeriod === 'week' ? 'each day this week' : 'each week this month'}`}>
                    {chartRows.map(day => <div className={'weekly-day-column' + (day.today ? ' is-today' : '')} key={day.key}>
                        <div className="weekly-bars"><span className="weekly-bar bar-question" style={{ height: `${day.questions.length ? Math.max(5, day.questions.length / barMax * 100) : 2}%` }} title={`${day.questions.length} questions`} /><span className="weekly-bar bar-video" style={{ height: `${day.videos.length ? Math.max(5, day.videos.length / barMax * 100) : 2}%` }} title={`${day.videos.length} videos`} /></div>
                        <strong>{day.label}</strong><small>{day.sublabel}</small>
                        <span className="day-counts">{day.questions.length}Q · {day.videos.length}V</span>
                    </div>)}
                </div>
                {!currentQuestionCount && !currentVideoCount && <p className="weekly-empty-hint">No activity recorded yet this {periodName}. Completed questions and videos will appear here automatically.</p>}
            </article>

            <article className="weekly-panel weekly-pace-panel">
                <div className="weekly-panel-heading"><div><span className="weekly-eyebrow">DEADLINE PACE</span><h2>This week’s workload</h2></div><span className="pace-days">{daysRemaining} days to target</span></div>
                <div className="pace-list">
                    <div className="pace-row"><span className="pace-name"><Check size={16}/>Questions</span><strong>{weekQuestionCount} <small>/ {weekQuestionTarget}</small></strong><div className="pace-track"><i style={{ width: `${weekQuestionTarget ? Math.min(100, weekQuestionCount / weekQuestionTarget * 100) : 100}%` }}/></div><span className="pace-status">{weekQuestionCount >= weekQuestionTarget ? 'Weekly pace met' : `${weekQuestionTarget - weekQuestionCount} to pace`}</span></div>
                    <div className="pace-row"><span className="pace-name"><BookOpen size={16}/>A2Z videos</span><strong>{weekVideoCount} <small>/ {weekVideoTarget}</small></strong><div className="pace-track"><i style={{ width: `${weekVideoTarget ? Math.min(100, weekVideoCount / weekVideoTarget * 100) : 100}%` }}/></div><span className="pace-status">{weekVideoCount >= weekVideoTarget ? 'Weekly pace met' : `${weekVideoTarget - weekVideoCount} to pace`}</span></div>
                    <div className="pace-row"><span className="pace-name"><Clock3 size={16}/>Watch time</span><strong>{timeLabel(weekVideoSeconds)} <small>/ {timeLabel(weekTimeTarget)}</small></strong><div className="pace-track"><i style={{ width: `${weekTimeTarget ? Math.min(100, weekVideoSeconds / weekTimeTarget * 100) : 100}%` }}/></div><span className="pace-status">Based on remaining course time</span></div>
                </div>
                <p className="pace-footnote">Targets are recalculated from your remaining work and deadline. Question solving time is not tracked by the app.</p>
            </article>
        </section>

        <section className="weekly-review-bottom">
            <article className="weekly-panel weekly-breakdown-panel">
                <div className="weekly-panel-heading"><div><span className="weekly-eyebrow">QUESTION BREAKDOWN</span><h2>What you worked on this {periodName}</h2></div><span className="weekly-total-pill">{currentQuestionCount} solved</span></div>
                <div className="review-breakdown-columns">
                    <div className="review-subsection"><h3>By difficulty</h3>{difficultyRows.map(row => <div className="review-data-row" key={row.level}><span className={`difficulty-dot difficulty-${row.level.toLowerCase()}`}/><span>{row.level}</span><strong>{row.count}</strong></div>)}</div>
                    <div className="review-subsection"><h3>By topic</h3>{topicRows.length ? topicRows.slice(0, 7).map(([name, count]) => <div className="review-data-row" key={name}><span className="topic-mark"/><span className="topic-name">{name}</span><strong>{count}</strong></div>) : <p className="review-muted">No question solves this week.</p>}</div>
                </div>
            </article>
            <article className="weekly-panel weekly-next-panel">
                <div className="weekly-panel-heading"><div><span className="weekly-eyebrow">NEXT 7 STUDY DAYS</span><h2>Suggested workload</h2></div><span className="next-week-icon"><Flame size={17}/></span></div>
                <p className="next-week-copy">A steady pace from what remains before your target date.</p>
                <div className="next-week-metrics"><div><strong>{nextWeekQuestionTarget}</strong><span>questions</span></div><ArrowRight size={18}/><div><strong>{nextWeekVideoTarget}</strong><span>A2Z videos</span></div></div>
                <div className="next-week-time"><Clock3 size={16}/><span>About <strong>{timeLabel(nextWeekTimeTarget)}</strong> of video time</span></div>
                <div className="next-week-progress"><span>Overall questions</span><strong>{questionSolved} / {questionTotal}</strong><div className="pace-track"><i style={{ width: `${questionTotal ? questionSolved / questionTotal * 100 : 0}%` }}/></div></div>
                <div className="next-week-progress"><span>A2Z videos</span><strong>{videoDone} / {videoTotal}</strong><div className="pace-track video-progress"><i style={{ width: `${videoTotal ? videoDone / videoTotal * 100 : 0}%` }}/></div></div>
            </article>
        </section>
        {loadError && <p className="weekly-data-note">A2Z video history is temporarily unavailable. Question history is still shown; refresh the page to retry the video sync.</p>}
        {videoReady && <p className="weekly-source-note">A completed video is counted once using its current completion record. Main-sheet question history keeps its original solve date if its checkmark is toggled later.</p>}
    </div>;
}
