import { getStudyDateKey as getLogicalDateStr } from '../utils/studyDay';
import { getQuestionStats } from '../utils/questionStats';
import { getUniqueQuestions } from '../utils/questionIdentity';
import SheetHero from './SheetHero';
import './ActivityTracker.css';
import React, { useEffect, useMemo, useState } from 'react';
import { getApps, initializeApp } from 'firebase/app';
import { doc, getFirestore, onSnapshot } from 'firebase/firestore';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, CheckCircle2, Flame, History, Award, Info, Hash, ChevronRight, ChevronLeft, Zap } from 'lucide-react';
import {
    PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip
} from 'recharts';
import { submissionData } from '../data/submissions';
import { videosData } from '../data/a2zData';
import { getLeetCodeNumber } from '../data/a2zLeetcodeMap';

const activityFirebaseConfig = {
    apiKey: 'AIzaSyBQF_MD3goWyEdF-CLKbIS6yStN9yD_ypg', authDomain: 'dsa-450-4fa5e.firebaseapp.com',
    projectId: 'dsa-450-4fa5e', storageBucket: 'dsa-450-4fa5e.firebasestorage.app',
    messagingSenderId: '363783581030', appId: '1:363783581030:web:4b354091054db1c151eca7', measurementId: 'G-5E57MSK5ZL'
};
const activityFirebaseApp = getApps().find(app => app.name === 'a2z_dsa') || initializeApp(activityFirebaseConfig, 'a2z_dsa');
const activityDb = getFirestore(activityFirebaseApp);


const getLiteralDateStr = (dateInput) => {
    const d = new Date(dateInput);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const levels = ['Easy', 'Medium', 'Hard'];
const levelColors = { Easy: '#589873', Medium: '#c78a36', Hard: '#bf6264' };
function countLevels(questions) {
    const counts = { Easy: 0, Medium: 0, Hard: 0 };
    questions.forEach(q => {
        const difficulty = String(q.difficulty || '').toLowerCase();
        const level = levels.find(name => difficulty.startsWith(name.toLowerCase()) ||
            (name === 'Medium' && difficulty.startsWith('med')));
        if (level) counts[level]++;
    });
    return counts;
}

const ActivityTracker = ({ topics }) => {
    const currentYear = Number(getLogicalDateStr(new Date()).slice(0, 4));
    const [selectedYear, setSelectedYear] = useState(() => {
        const requestedYear = Number(new URLSearchParams(window.location.search).get('year'));
        return Number.isInteger(requestedYear) && requestedYear >= 1970 && requestedYear <= 2200 ? requestedYear : currentYear;
    });
    const [a2zSubmissions, setA2zSubmissions] = useState([]);
    useEffect(() => onSnapshot(doc(activityDb, 'users', 'shared_global_user'), snapshot => {
        setA2zSubmissions(snapshot.exists() ? snapshot.data().submissions || [] : []);
    }, error => console.warn('Could not load A2Z solve-date history for activity:', error)), []);
    // Study days and streaks renew at 5:30 AM local time.


    const initialTopics = useMemo(() => {
        // Only include original 464 questions for the stats breakdown
        return topics.filter(t => !t.id.startsWith('babbar') && t.id !== 'leetcode-top-150-plus');
    }, [topics]);



    // 1. Extract all solved questions with logical dates from ALL TOPICS (dynamic updates)
    const activityFromTopics = useMemo(() => {
        const originalA2zDateByQuestion = new Map();
        a2zSubmissions.forEach(submission => {
            const timestamp = Number(submission?.timestamp);
            if (!Number.isFinite(timestamp) || timestamp <= 0) return;
            const video = videosData.find(item => String(item.id) === String(submission.videoId));
            const questionId = getLeetCodeNumber(video?.title || '')?.num?.match(/\d+/)?.[0];
            if (!questionId) return;
            const questionDate = getLogicalDateStr(new Date(timestamp));
            const previousDate = originalA2zDateByQuestion.get(String(questionId));
            if (!previousDate || questionDate < previousDate) originalA2zDateByQuestion.set(String(questionId), questionDate);
        });
        const solvedQuestions = [];
        topics.forEach(topic => {
            topic.questions.forEach(q => {
                const originalSolvedAt = q.firstSolvedAt || q.solvedAt;
                if (q.solved && originalSolvedAt) {
                    const qDate = new Date(originalSolvedAt);
                    const savedDate = getLogicalDateStr(qDate);
                    const linkedA2zDate = originalA2zDateByQuestion.get(String(q.id));
                    // A migrated legacy solve may have received today's fallback timestamp.
                    // Prefer the earlier original A2Z completion event for an exact LC match.
                    const logicalDate = linkedA2zDate && linkedA2zDate < savedDate ? linkedA2zDate : savedDate;
                    solvedQuestions.push({
                        ...q,
                        topicName: topic.topicName,
                        topicId: topic.id,
                        logicalDate,
                        timestamp: new Date(`${logicalDate}T12:00:00`).getTime()
                    });
                }
            });
        });
        return solvedQuestions;
    }, [topics, a2zSubmissions]);

    // 2. Combine with submissionData
    const dailyActivity = useMemo(() => {
        const combined = [];
        const processedIds = new Set();

        // 1. Add everything from submissionData first (reliable historical dates)
        submissionData.forEach(s => {
            if (s.status === 'Accepted' && !processedIds.has(String(s.id))) {
                combined.push({
                    id: s.id,
                    title: s.title,
                    difficulty: s.difficulty,
                    logicalDate: s.date,
                    timestamp: new Date(s.date).getTime(),
                    fromSubmission: true
                });
                processedIds.add(String(s.id));
            }
        });

        // 2. Add from topics only if the question is NOT in submissionData
        // (This catches new solves or things not synced yet)
        activityFromTopics.forEach(q => {
            if (!processedIds.has(String(q.id))) {
                combined.push(q);
                processedIds.add(String(q.id));
            }
        });

        const grouped = combined.reduce((acc, q) => {
            const dateStr = q.logicalDate;
            if (!acc[dateStr]) acc[dateStr] = { questions: [], timestamp: q.timestamp };
            acc[dateStr].questions.push(q);
            if (q.timestamp > acc[dateStr].timestamp) acc[dateStr].timestamp = q.timestamp;
            return acc;
        }, {});

        return Object.entries(grouped)
            .map(([date, data]) => ({
                date,
                ...data
            }))
            .sort((a, b) => b.timestamp - a.timestamp);
    }, [activityFromTopics]);

    const monthlyActivity = useMemo(() => {
        const months = new Map();
        dailyActivity.forEach(day => {
            const key = day.date.slice(0, 7);
            if (!months.has(key)) months.set(key, { key, days: [], count: 0 });
            const month = months.get(key);
            month.days.push(day);
            month.count += day.questions.length;
        });
        return [...months.values()].sort((a, b) => b.key.localeCompare(a.key)).map(month => ({
            ...month,
            label: new Date(month.key + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
            days: month.days.sort((a, b) => b.date.localeCompare(a.date))
        }));
    }, [dailyActivity]);

    const yearBounds = useMemo(() => {
        const years = dailyActivity.map(day => Number(day.date.slice(0, 4))).filter(Number.isFinite);
        return { min: Math.min(currentYear, ...years), max: Math.max(currentYear, ...years) };
    }, [dailyActivity, currentYear]);
    const selectedMonths = useMemo(() => monthlyActivity.filter(month =>
        Number(month.key.slice(0, 4)) === selectedYear
    ), [monthlyActivity, selectedYear]);

    const yearBreakdown = useMemo(() => {
        const months = Array.from({ length: 12 }, (_, index) => {
            const month = selectedMonths.find(m => Number(m.key.slice(5)) === index + 1);
            return countLevels(month ? month.days.flatMap(day => day.questions) : []);
        });
        const totals = Object.fromEntries(levels.map(level => [
            level, months.reduce((sum, month) => sum + month[level], 0)
        ]));
        return { months, totals };
    }, [selectedMonths]);

    const heatmapData = useMemo(() => Object.fromEntries(
        dailyActivity.filter(day => day.date.startsWith(String(selectedYear) + '-'))
            .map(day => [day.date, day.questions.length])
    ), [dailyActivity, selectedYear]);

    // Dynamic Stats for the 464 questions circle card
    const stats = useMemo(() => {
        const result = getQuestionStats(getUniqueQuestions(initialTopics));
        return { total: result.total, solved: result.solved, easy: result.levels.Easy,
            medium: result.levels.Medium, hard: result.levels.Hard };
    }, [initialTopics]);

    // Streaks are calculated within the selected calendar year.
    const activityStats = useMemo(() => {
        const dates = Object.keys(heatmapData).sort();
        const start = new Date(Date.UTC(selectedYear, 0, 1));
        const end = new Date(Date.UTC(selectedYear + 1, 0, 1));
        const active = date => (heatmapData[date.toISOString().slice(0, 10)] || 0) > 0;
        const shifted = (date, days) => new Date(date.getTime() + days * 86400000);
        let streak = 0, expected = 0, maxStreak = 0, expectedMaxStreak = 0;
        for (let date = start; date < end; date = shifted(date, 1)) {
            const hit = active(date);
            const gap = !hit && date > start && shifted(date, 1) < end &&
                active(shifted(date, -1)) && active(shifted(date, 1));
            streak = hit ? streak + 1 : 0;
            expected = hit || gap ? expected + 1 : 0;
            maxStreak = Math.max(maxStreak, streak);
            expectedMaxStreak = Math.max(expectedMaxStreak, expected);
        }
        const today = getLogicalDateStr(new Date());
        const todayDate = new Date(today + 'T00:00:00Z');
        let cursor = selectedYear === Number(today.slice(0, 4)) ? todayDate : shifted(end, -1);
        if (cursor >= end) cursor = shifted(end, -1);
        if (!active(cursor)) cursor = shifted(cursor, -1);
        let currentStreak = 0;
        while (cursor >= start && cursor < end && active(cursor)) {
            currentStreak++;
            cursor = shifted(cursor, -1);
        }
        return {
            totalSubmissions: Object.values(heatmapData).reduce((sum, count) => sum + count, 0),
            activeDaysCount: dates.length,
            maxStreak, expectedMaxStreak, currentStreak
        };
    }, [heatmapData, selectedYear]);

    const pieProgressData = [
        { name: 'Solved', value: stats.solved, color: '#884557' },
        { name: 'Remaining', value: Math.max(0, stats.total - stats.solved), color: '#dfcfc0' }
    ];

    return (
        <div className="container" style={{ paddingTop: '2rem', paddingBottom: '6rem' }}>
            <SheetHero icon={Zap} eyebrow="Activity Hub" title="Preparation Timeline"
                description="Track your practice history, progress, and consistency." />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                {/* Solved Summary Card */}
                <div className="glass-card activity-summary">
                    <div style={{ width: '220px', height: '160px', position: 'relative' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={pieProgressData}
                                    cx="50%"
                                    cy="70%"
                                    innerRadius={70}
                                    outerRadius={95}
                                    startAngle={210}
                                    endAngle={-30}
                                    paddingAngle={0}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {pieProgressData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                        <div style={{ position: 'absolute', top: '55%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                            <div style={{ fontSize: '2.25rem', fontWeight: 900, color: 'var(--text-main)' }}>{stats.solved}<span style={{ fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 600 }}>/{stats.total}</span></div>
                            <div style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 800, textTransform: 'uppercase', marginTop: '-4px' }}>✓ Solved</div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: '240px' }}>
                        <DifficultyRow label="Easy" solved={stats.easy.solved} total={stats.easy.total} color="#10b981" />
                        <DifficultyRow label="Medium" solved={stats.medium.solved} total={stats.medium.total} color="#f59e0b" />
                        <DifficultyRow label="Hard" solved={stats.hard.solved} total={stats.hard.total} color="#ef4444" />
                    </div>
                    <YearDifficultyChart year={selectedYear} breakdown={yearBreakdown} />
                </div>
            </div>

            {/* Heatmap Card */}
            <div className="glass-card activity-heatmap">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text-main)' }}>{activityStats.totalSubmissions} <span style={{ color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.9rem' }}>submissions in {selectedYear}</span></div>
                    </div>
                    <YearControls year={selectedYear} bounds={yearBounds} onChange={setSelectedYear} />
                    <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                        <span>Total active days: {activityStats.activeDaysCount}</span>
                        <span style={{ color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Flame size={14} fill="#f59e0b" /> Current: {activityStats.currentStreak}</span>
                        <span>Max streak: {activityStats.maxStreak}</span>
                        <span style={{ color: '#f87171' }}>Expected max: {activityStats.expectedMaxStreak}</span>
                    </div>
                </div>
                
                <SubmissionHeatmap data={heatmapData} year={selectedYear} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                       <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Less</span>
                       {[0, 1, 2, 3, 4].map(level => (
                           <div key={level} style={{ width: '10px', height: '10px', borderRadius: '2px', background: getHeatColor(level) }}></div>
                       ))}
                       <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>More</span>
                   </div>
                </div>
            </div>

            <div className="activity-year-toolbar">
                <div><span className="activity-year-eyebrow">Activity history</span><h2>Monthly timeline</h2></div>
                <YearControls year={selectedYear} bounds={yearBounds} onChange={setSelectedYear} />
            </div>
            <div className="activity-month-grid">
                {selectedMonths.length === 0 ? (
                    <div className="glass-card" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
                        <History size={60} style={{ opacity: 0.1, marginBottom: '1.5rem' }} />
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>No activity in {selectedYear}</h3>
                        <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Choose another year to view your history.</p>
                    </div>
                ) : (
                    selectedMonths.map((month, monthIndex) => (
                        <section className="activity-month" key={month.key} aria-label={month.label}>
                            <div className="activity-month-heading">
                                <h2>{month.label}</h2>
                                <span>{month.count} question{month.count !== 1 ? 's' : ''} solved</span>
                            </div>
                            <DifficultyBreakdown counts={countLevels(month.days.flatMap(day => day.questions))} />
                            {month.days.map((day, dayIndex) => (
                                <TimelineDay key={day.date} day={day} idx={monthIndex === 0 && dayIndex === 0 ? 0 : 1} />
                            ))}
                        </section>
                    ))
                )}
            </div>
        </div>
    );
};

const DifficultyBreakdown = ({ counts }) => (
    <div className="activity-level-breakdown">
        {levels.map(level => <span key={level}>
            <i style={{ background: levelColors[level] }} />{level} <strong>{counts[level]}</strong>
        </span>)}
    </div>
);

const YearDifficultyChart = ({ year, breakdown }) => {
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const totals = breakdown.months.map(month => levels.reduce((sum, level) => sum + month[level], 0));
    const max = Math.max(1, ...totals);
    const total = totals.reduce((sum, count) => sum + count, 0);
    return <section className="activity-year-chart" aria-label={`Difficulty breakdown for ${year}`}>
        <div className="activity-year-chart-heading">
            <div><span className="activity-year-eyebrow">Year statistics</span><h3>{total} classified solves in {year}</h3></div>
        </div>
        <div className="activity-chart-bars" role="img" aria-label={`Monthly easy, medium and hard solves in ${year}`}>
            {breakdown.months.map((month, index) => <div className="activity-chart-column" key={names[index]}
                title={`${names[index]}: ${month.Easy} easy, ${month.Medium} medium, ${month.Hard} hard`}>
                <div className="activity-chart-bar">
                    <div className="activity-chart-stack" style={{ height: (totals[index] / max * 100) + '%' }}>
                        {levels.map(level => <span key={level} style={{
                            background: levelColors[level],
                            flex: month[level]
                        }} />)}
                    </div>
                </div>
                <span>{names[index]}</span>
            </div>)}
        </div>
        <DifficultyBreakdown counts={breakdown.totals} />
    </section>;
};

const YearControls = ({ year, bounds, onChange }) => (
    <div className="activity-year-controls" aria-label="Select activity year">
        <button type="button" disabled={year <= bounds.min} onClick={() => onChange(y => y - 1)} aria-label="Previous year"><ChevronLeft size={18} /></button>
        <strong aria-live="polite">{year}</strong>
        <button type="button" disabled={year >= bounds.max} onClick={() => onChange(y => y + 1)} aria-label="Next year"><ChevronRight size={18} /></button>
    </div>
);

const DifficultyRow = ({ label, solved, total, color }) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem 0.8rem', background: '#f5eee5', borderRadius: '8px', border: '1px solid #eee3d8' }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: color }}>{label}</span>
        <div style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-main)' }}>{solved}<span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>/{total}</span></div>
    </div>
);

const getHeatColor = (count, isBreak) => {
    if (isBreak) return '#fca5a5'; // More visible red for streak break
    if (count === 0) return '#ebedf0';
    if (count <= 1) return '#9be9a8'; 
    if (count <= 3) return '#40c463';
    if (count <= 5) return '#30a14e';
    return '#216e39';
};

const SubmissionHeatmap = ({ data, year }) => {
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const today = getLogicalDateStr(new Date());
    return <div className="activity-calendar-scroll" role="group" aria-label={`Calendar heatmap for ${year}`}>
        <div className="activity-calendar">
            {names.map((name, month) => {
                const firstDay = new Date(year, month, 1).getDay();
                const days = new Date(year, month + 1, 0).getDate();
                return <div className="activity-calendar-month" key={name}>
                    <div className="activity-calendar-cells" style={{ '--weeks': Math.ceil((firstDay + days) / 7) }}>
                        {Array.from({ length: firstDay }, (_, i) => <span key={'blank' + i} />)}
                        {Array.from({ length: days }, (_, i) => {
                            const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
                            const count = data[date] || 0;
                            const prev = new Date(date + 'T12:00:00Z'); prev.setUTCDate(prev.getUTCDate() - 1);
                            const next = new Date(date + 'T12:00:00Z'); next.setUTCDate(next.getUTCDate() + 1);
                            const prevKey = prev.toISOString().slice(0, 10);
                            const nextKey = next.toISOString().slice(0, 10);
                            const isBreak = date < today && !count && data[prevKey] > 0 && data[nextKey] > 0;
                            return <span key={date} title={`${date}: ${count} submissions`}
                                style={{ background: getHeatColor(count, isBreak) }} />;
                        })}
                    </div>
                    <span>{name}</span>
                </div>;
            })}
        </div>
    </div>;
};

const TimelineDay = ({ day, idx }) => (
    <motion.div
        initial={{ opacity: 0, x: -20 }}
        whileInView={{ opacity: 1, x: 0 }}
        transition={{ delay: idx * 0.01 }}
        viewport={{ once: true }}
        className="activity-day"
    >
        <div className="activity-day-content">
            <div className="activity-day-heading">
                <span style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)' }}>{new Date(day.date + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                <div style={{ padding: '4px 12px', background: '#f0fdf4', color: '#10b981', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 800, border: '1px solid #dcfce7' }}>
                    {day.questions.length} Question{day.questions.length !== 1 ? 's' : ''} Solved
                </div>
            </div>

            <div className="activity-day-questions">
                {day.questions.map((q, i) => (
                    <motion.div
                        key={`${q.id}-${i}`}
                        whileHover={{ x: 5 }}
                        className="glass-card activity-question"
                        style={{ padding: '1rem 1.25rem', borderLeft: '4px solid var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', background: 'var(--bg-card)' }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', minWidth: 0 }}>
                            <div style={{ padding: '6px', background: '#f3e5e4', borderRadius: '8px', color: 'var(--primary)', flexShrink: 0 }}>
                                <CheckCircle2 size={16} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{q.title}</div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>{q.topicName || 'LeetCode Submission'}</div>
                            </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                           <span className={`badge badge-${(q.difficulty || 'Easy').toLowerCase().includes('med') ? 'medium' : (q.difficulty || 'Easy').toLowerCase()}`} style={{ fontSize: '0.65rem' }}>{q.difficulty || 'Easy'}</span>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    </motion.div>
);

export default ActivityTracker;
