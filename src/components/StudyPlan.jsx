import { STUDY_TARGET_DATE, STUDY_TARGET_LABEL } from '../data/studyTarget';
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Calendar, TrendingUp, Flag, Zap, CheckCircle, Target, ArrowRight, BookOpen, Clock, ChevronDown, ChevronUp, Circle, List } from 'lucide-react';
import { submissionData } from '../data/submissions';

const StudyPlan = ({ topics }) => {
    // Only include the initial 464 questions for the study plan
    const coreTopics = useMemo(() => topics.filter(t => !t.id.startsWith('babbar') && t.id !== 'leetcode-top-150-plus'), [topics]);
    const allQuestions = useMemo(() => coreTopics.flatMap(t => t.questions), [coreTopics]);

    const totalSolved = allQuestions.filter(q => q.solved).length;
    const totalQuestions = allQuestions.length;

    const remainingQuestions = totalQuestions - totalSolved;
    const targetDate = STUDY_TARGET_DATE;
    const now = new Date();
    const diffDays = Math.max(1, Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24)));
    const perDay = remainingQuestions > 0 ? (remainingQuestions / diffDays).toFixed(2) : 0;
    const progressPercent = Math.round((totalSolved / totalQuestions) * 100) || 0;

    const [expandedMonth, setExpandedMonth] = React.useState(new Date().toLocaleString('default', { month: 'long', year: 'numeric' }));

    const monthlyPlan = useMemo(() => {
        const months = [];
        const startOfYear = new Date(2026, 0, 1);
        const endOfYear = STUDY_TARGET_DATE;

        // Group all solved questions by month/week (aligned with ActivityTracker logic)
        const solvedGrouped = {};
        const processedIds = new Set();

        // 1. Add from submissionData (historical)
        submissionData.forEach(s => {
            if (s.status === 'Accepted' && !processedIds.has(String(s.id))) {
                const date = new Date(s.date);
                if (date >= startOfYear && date <= endOfYear) {
                    const monthKey = date.toLocaleString('default', { month: 'long', year: 'numeric' });
                    const day = date.getDate();
                    const weekIdx = Math.min(3, Math.floor((day - 1) / 7));

                    if (!solvedGrouped[monthKey]) solvedGrouped[monthKey] = { total: 0, weeks: [0, 0, 0, 0] };
                    solvedGrouped[monthKey].total++;
                    solvedGrouped[monthKey].weeks[weekIdx]++;
                }
                processedIds.add(String(s.id));
            }
        });

        // 2. Add from topics (catch dynamic updates)
        topics.forEach(topic => {
            topic.questions.forEach(q => {
                if (q.solved && q.solvedAt && !processedIds.has(String(q.id))) {
                    const date = new Date(q.solvedAt);
                    if (date >= startOfYear && date <= endOfYear) {
                        const monthKey = date.toLocaleString('default', { month: 'long', year: 'numeric' });
                        const day = date.getDate();
                        const weekIdx = Math.min(3, Math.floor((day - 1) / 7));

                        if (!solvedGrouped[monthKey]) solvedGrouped[monthKey] = { total: 0, weeks: [0, 0, 0, 0] };
                        solvedGrouped[monthKey].total++;
                        solvedGrouped[monthKey].weeks[weekIdx]++;
                    }
                    processedIds.add(String(q.id));
                }
            });
        });

        let tempDate = new Date(startOfYear);
        while (tempDate <= endOfYear) {
            const monthLabel = tempDate.toLocaleString('default', { month: 'long', year: 'numeric' });

            // Calculate Target for future months
            let monthTarget = 0;
            const isPast = tempDate < new Date(now.getFullYear(), now.getMonth(), 1);
            const isCurrent = tempDate.getMonth() === now.getMonth() && tempDate.getFullYear() === now.getFullYear();

            if (isCurrent || !isPast) {
                let daysToConsider;
                if (isCurrent) {
                    const lastDay = new Date(tempDate.getFullYear(), tempDate.getMonth() + 1, 0).getDate();
                    daysToConsider = Math.max(1, lastDay - now.getDate() + 1);
                } else {
                    daysToConsider = new Date(tempDate.getFullYear(), tempDate.getMonth() + 1, 0).getDate();
                }
                monthTarget = Math.round(perDay * daysToConsider);
            }

            const achieved = solvedGrouped[monthLabel] || { total: 0, weeks: [0, 0, 0, 0] };

            const weeks = [];
            const questionsPerWeek = Math.floor(monthTarget / 4);
            const extra = monthTarget % 4;

            for(let i=1; i<=4; i++) {
                weeks.push({
                    label: `Week ${i}`,
                    target: monthTarget > 0 ? (questionsPerWeek + (i <= extra ? 1 : 0)) : 0,
                    achieved: achieved.weeks[i-1] || 0
                });
            }

            months.push({
                month: monthLabel,
                target: monthTarget,
                achieved: achieved.total,
                weeks,
                isPast,
                isCurrent
            });

            tempDate.setMonth(tempDate.getMonth() + 1);
        }
        return months;
    }, [topics, now, perDay]);

    return (
        <div className="container planning-page">
            <header>
                <div className="planning-eyebrow">Schedule</div>
                <h1 className="section-title">Study Plan</h1>
                <p>Monthly targets through {STUDY_TARGET_LABEL}.</p>
            </header>
            <section className="planning-summary" aria-label="Study pace">
                {[
                    ['Days remaining', Math.max(0, Math.ceil((targetDate - now) / 86400000))],
                    ['Daily target', perDay + ' questions'],
                    ['Weekly pace', (perDay * 7).toFixed(1) + ' questions'],
                    ['Questions left', remainingQuestions]
                ].map(([label, value]) => <div className="planning-card" key={label}>
                    <div className="planning-eyebrow">{label}</div><strong>{value}</strong>
                </div>)}
            </section>
            <section className="planning-card planning-overall">
                <div className="planning-progress"><strong>Overall progress</strong><strong>{progressPercent}%</strong></div>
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
