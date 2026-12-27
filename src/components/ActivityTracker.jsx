import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, CheckCircle2, Flame, History, Award, Info, Hash, ChevronRight, Zap } from 'lucide-react';
import {
    PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip
} from 'recharts';
import { submissionData } from '../data/submissions';

const getLogicalDateStr = (dateInput) => {
    const d = new Date(dateInput);
    // Correctly handle the 5 AM logical day start using local time
    d.setHours(d.getHours() - 5);
    
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
};
const getLiteralDateStr = (dateInput) => {
    const d = new Date(dateInput);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const ActivityTracker = ({ topics }) => {
    // Streak renews at 5 AM


    const initialTopics = useMemo(() => {
        // Only include original 464 questions for the stats breakdown
        return topics.filter(t => !t.id.startsWith('babbar') && t.id !== 'leetcode-top-150-plus');
    }, [topics]);



    // 1. Extract all solved questions with logical dates from ALL TOPICS (dynamic updates)
    const activityFromTopics = useMemo(() => {
        const solvedQuestions = [];
        topics.forEach(topic => {
            topic.questions.forEach(q => {
                if (q.solved && q.solvedAt) {
                    const qDate = new Date(q.solvedAt);
                    solvedQuestions.push({
                        ...q,
                        topicName: topic.topicName,
                        topicId: topic.id,
                        logicalDate: getLogicalDateStr(qDate),
                        timestamp: qDate.getTime()
                    });
                }
            });
        });
        return solvedQuestions;
    }, [topics]);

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

    // Heatmap Data (last 12 months)
    const heatmapData = useMemo(() => {
        const data = {};
        const today = new Date();
        for (let i = 0; i < 365; i++) {
            const d = new Date();
            d.setDate(today.getDate() - i);
            const dateStr = getLogicalDateStr(d);
            data[dateStr] = 0;
        }

        dailyActivity.forEach(day => {
            if (data[day.date] !== undefined) {
                data[day.date] = day.questions.length;
            }
        });

        return data;
    }, [dailyActivity]);

    // Dynamic Stats for the 464 questions circle card
    const stats = useMemo(() => {
        const allQuestions = initialTopics.flatMap(t => t.questions);
        const easy = allQuestions.filter(q => q.difficulty === 'Easy');
        const medium = allQuestions.filter(q => q.difficulty === 'Medium');
        const hard = allQuestions.filter(q => q.difficulty === 'Hard');

        return {
            total: allQuestions.length,
            solved: allQuestions.filter(q => q.solved).length,
            easy: { solved: easy.filter(q => q.solved).length, total: easy.length },
            medium: { solved: medium.filter(q => q.solved).length, total: medium.length },
            hard: { solved: hard.filter(q => q.solved).length, total: hard.length }
        };
    }, [initialTopics]);

    // Dynamic Activity Stats
    const activityStats = useMemo(() => {
        const oneYearAgo = new Date();
        oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
        const oneYearAgoStr = oneYearAgo.toISOString().split('T')[0];

        // Use dailyActivity (grouped by day) instead of flat allActivity
        const lastYearDaily = dailyActivity.filter(day => day.date >= oneYearAgoStr);
        
        const totalSubmissions = lastYearDaily.reduce((acc, day) => acc + day.questions.length, 0);
        const activeDaysCount = lastYearDaily.length;

        // Create data map for all activity
        const dataMap = {};
        dailyActivity.forEach(day => dataMap[day.date] = day.questions.length);

        const sortedDates = dailyActivity.map(day => day.date).sort();
        if (sortedDates.length === 0) return { totalSubmissions: 0, activeDaysCount: 0, maxStreak: 0, expectedMaxStreak: 0, currentStreak: 0 };

        // Calculate Real and Expected Streaks
        let tempStreak = 0;
        let maxStreak = 0;
        let expectedTempStreak = 0;
        let expectedMaxStreak = 0;

        const firstDate = new Date(sortedDates[0]);
        const dayIter = new Date(firstDate);
        const logicalToday = getLogicalDateStr(new Date());

        while (getLogicalDateStr(dayIter) <= logicalToday) {
            const dateStr = getLogicalDateStr(dayIter);
            const count = dataMap[dateStr] || 0;

            // Check if this is a "red day" (streak interruption)
            const p1 = getLogicalDateStr(new Date(dayIter.getTime() - 24 * 60 * 60 * 1000));
            const n1 = getLogicalDateStr(new Date(dayIter.getTime() + 24 * 60 * 60 * 1000));
            const isRed = count === 0 && (dataMap[p1] > 0) && (dataMap[n1] > 0);

            if (count > 0) {
                tempStreak++;
                expectedTempStreak++;
            } else if (isRed) {
                tempStreak = 0;
                expectedTempStreak++; // Include red day in expected streak
            } else {
                tempStreak = 0;
                expectedTempStreak = 0;
            }

            maxStreak = Math.max(maxStreak, tempStreak);
            expectedMaxStreak = Math.max(expectedMaxStreak, expectedTempStreak);
            dayIter.setDate(dayIter.getDate() + 1);
        }

        // Calculate Current Streak (Regular)
        const activityMap = new Set(dailyActivity.map(day => day.date));
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const logicalYesterday = getLogicalDateStr(yesterday);
        
        let currentStreak = 0;
        let checkDate = null;

        if (activityMap.has(logicalToday)) {
            checkDate = new Date();
        } else if (activityMap.has(logicalYesterday)) {
            checkDate = yesterday;
        }

        if (checkDate) {
            const iterDate = new Date(checkDate);
            while (activityMap.has(getLogicalDateStr(iterDate))) {
                currentStreak++;
                iterDate.setDate(iterDate.getDate() - 1);
            }
        }

        return {
            totalSubmissions,
            activeDaysCount,
            maxStreak,
            expectedMaxStreak,
            currentStreak
        };
    }, [dailyActivity]);

    const pieProgressData = [
        { name: 'Solved', value: stats.solved, color: '#f59e0b' },
        { name: 'Remaining', value: Math.max(0, stats.total - stats.solved), color: '#dfcfc0' }
    ];

    return (
        <div className="container" style={{ paddingTop: '2rem', paddingBottom: '6rem' }}>
            <header style={{ marginBottom: '3rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div style={{ padding: '0.6rem', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '12px', color: 'var(--primary)' }}>
                        <Zap size={24} />
                    </div>
                    <span style={{ fontWeight: 800, fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Activity Hub</span>
                </div>
                <h1 className="section-title">Preparation Timeline</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: '600px', lineHeight: '1.6' }}>
                    Track your LeetCode journey, badges, and consistency patterns.
                </p>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                {/* Solved Summary Card */}
                <div className="glass-card" style={{ padding: '2rem', display: 'flex', alignItems: 'center', gap: '4rem', background: 'var(--bg-card)', justifyContent: 'center' }}>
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
                </div>
            </div>

            {/* Heatmap Card */}
            <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '3rem', background: 'var(--bg-card)', overflowX: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', minWidth: '600px' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text-main)' }}>{activityStats.totalSubmissions} <span style={{ color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.9rem' }}>submissions in the past one year</span></div>
                    <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                        <span>Total active days: {activityStats.activeDaysCount}</span>
                        <span style={{ color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Flame size={14} fill="#f59e0b" /> Current: {activityStats.currentStreak}</span>
                        <span>Max streak: {activityStats.maxStreak}</span>
                        <span style={{ color: '#f87171' }}>Expected max: {activityStats.expectedMaxStreak}</span>
                    </div>
                </div>
                
                <SubmissionHeatmap data={heatmapData} />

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

            <div style={{ position: 'relative', paddingLeft: '2rem' }}>
                <div style={{ position: 'absolute', left: '7px', top: '10px', bottom: '0', width: '2px', background: 'linear-gradient(to bottom, var(--primary), var(--bg-dark) 80%)', borderRadius: '4px' }}></div>

                {dailyActivity.length === 0 ? (
                    <div className="glass-card" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
                        <History size={60} style={{ opacity: 0.1, marginBottom: '1.5rem' }} />
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>No Activity Yet</h3>
                        <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Solve your first question to start the timeline!</p>
                    </div>
                ) : (
                    dailyActivity.map((day, idx) => (
                        <TimelineDay key={day.date} day={day} idx={idx} />
                    ))
                )}
            </div>
        </div>
    );
};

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

const SubmissionHeatmap = ({ data }) => {
    const today = new Date();
    const logicalToday = getLogicalDateStr(new Date());

    // 1. First pass: Chronologically calculate count and isBreak for the past year
    const daysData = {};
    const startDate = new Date();
    startDate.setDate(today.getDate() - (52 * 7 + today.getDay())); 

    const dayIterator = new Date(startDate);

    // Calculate initial streak from before the range
    const initialPrevDate = new Date(startDate);
    initialPrevDate.setDate(initialPrevDate.getDate() - 1);
    let streakCount = 0;
    const p1 = data[getLiteralDateStr(initialPrevDate)] || 0;
    const p2Date = new Date(initialPrevDate); p2Date.setDate(p2Date.getDate() - 1);
    const p2 = data[getLiteralDateStr(p2Date)] || 0;
    if (p1 > 0) streakCount = (p2 > 0) ? 2 : 1;

    for (let i = 0; i < 53 * 7; i++) {
        const dateStr = getLiteralDateStr(dayIterator);
        const count = data[dateStr] || 0;
        
        // Look ahead for "1-day gap" detection
        const nextDate = new Date(dayIterator.getTime() + 24 * 60 * 60 * 1000);
        const nextCount = data[getLiteralDateStr(nextDate)] || 0;
        
        const isPast = (dateStr < logicalToday);
        const isBreak = count === 0 && streakCount >= 1 && nextCount > 0 && isPast;

        daysData[dateStr] = { count, isBreak };

        if (count > 0) {
            streakCount++;
        } else {
            streakCount = 0;
        }
        dayIterator.setDate(dayIterator.getDate() + 1);
    }

    // 2. Second pass: Group days by calendar month
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const months = [];
    const currentYear = today.getFullYear();
    const currentMonthIndex = today.getMonth();

    for (let mOffset = -12; mOffset <= 0; mOffset++) {
        const targetDate = new Date(currentYear, currentMonthIndex + mOffset, 1);
        const year = targetDate.getFullYear();
        const month = targetDate.getMonth();
        
        const isCurrentMonth = (year === today.getFullYear() && month === today.getMonth());
        const daysInMonth = isCurrentMonth ? today.getDate() : new Date(year, month + 1, 0).getDate();
        
        const days = [];
        for (let d = 1; d <= daysInMonth; d++) {
            const dateObj = new Date(year, month, d);
            const dateStr = getLiteralDateStr(dateObj);
            const dayInfo = daysData[dateStr] || { count: 0, isBreak: false };
            days.push({
                date: dateStr,
                dayOfWeek: dateObj.getDay(),
                count: dayInfo.count,
                isBreak: dayInfo.isBreak
            });
        }

        const weeks = [];
        let currentWeek = Array(7).fill(null);

        days.forEach(day => {
            currentWeek[day.dayOfWeek] = day;
            if (day.dayOfWeek === 6) {
                weeks.push(currentWeek);
                currentWeek = Array(7).fill(null);
            }
        });

        if (currentWeek.some(d => d !== null)) {
            weeks.push(currentWeek);
        }

        months.push({
            name: monthNames[month],
            year: year,
            weeks: weeks
        });
    }

    return (
        <div style={{ overflowX: 'auto', paddingBottom: '1rem' }}>
            <div style={{ display: 'flex', gap: '16px', minWidth: '900px' }}>
                {/* Day labels column */}
                <div style={{ display: 'flex', flexDirection: 'column', paddingRight: '10px', width: '25px', height: '88px', fontSize: '0.65rem', color: 'var(--text-muted)', position: 'relative', flexShrink: 0 }}>
                    <div style={{ position: 'absolute', top: '13px' }}>Mon</div>
                    <div style={{ position: 'absolute', top: '39px' }}>Wed</div>
                    <div style={{ position: 'absolute', top: '65px' }}>Fri</div>
                </div>

                {/* Month grids */}
                <div style={{ display: 'flex', gap: '16px' }}>
                    {months.map((month) => (
                        <div key={`${month.name}-${month.year}`} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {/* Grid of columns for this month */}
                            <div style={{ display: 'flex', gap: '3px' }}>
                                {month.weeks.map((week, wIdx) => (
                                    <div key={wIdx} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                        {week.map((day, dIdx) => {
                                            if (!day) {
                                                return (
                                                    <div 
                                                        key={dIdx} 
                                                        style={{ width: '10px', height: '10px', background: 'transparent' }} 
                                                    />
                                                );
                                            }
                                            return (
                                                <div 
                                                    key={dIdx}
                                                    style={{ 
                                                        width: '10px', 
                                                        height: '10px', 
                                                        background: getHeatColor(day.count, day.isBreak), 
                                                        borderRadius: '2px'
                                                    }}
                                                    title={`${day.date}: ${day.count} submissions ${day.isBreak ? '(Streak Break)' : ''}`}
                                                />
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                            
                            {/* Month label centered */}
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textAlign: 'center' }}>
                                {month.name}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

const TimelineDay = ({ day, idx }) => (
    <motion.div
        initial={{ opacity: 0, x: -20 }}
        whileInView={{ opacity: 1, x: 0 }}
        transition={{ delay: idx * 0.01 }}
        viewport={{ once: true }}
        style={{ marginBottom: '3rem', position: 'relative' }}
    >
        <div style={{
            position: 'absolute',
            left: '-23px',
            top: '8px',
            width: '16px',
            height: '16px',
            borderRadius: '50%',
            background: 'var(--bg-card)',
            border: `3px solid ${idx === 0 ? 'var(--primary)' : 'var(--border)'}`,
            zIndex: 1,
            boxShadow: idx === 0 ? '0 0 15px rgba(59, 130, 246, 0.2)' : 'none'
        }}></div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)' }}>{day.date}</span>
                <div style={{ padding: '4px 12px', background: '#f0fdf4', color: '#10b981', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 800, border: '1px solid #dcfce7' }}>
                    {day.questions.length} Question{day.questions.length !== 1 ? 's' : ''} Solved
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                {day.questions.map((q, i) => (
                    <motion.div
                        key={`${q.id}-${i}`}
                        whileHover={{ x: 5 }}
                        className="glass-card"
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
