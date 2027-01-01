import { STUDY_TARGET_CHANGED_EVENT, formatStudyTargetLabel, readStudyTargetDate } from '../data/studyTarget';
import React, { useMemo, useState, useEffect } from 'react';
import { Target } from 'lucide-react';
import { a2zDurations } from '../data/a2zDurations';
import { getUniqueQuestions } from '../utils/questionIdentity';
import { getStudyDateKey } from '../utils/studyDay';
import { useQuestionHistory } from '../utils/questionHistoryContext';
import './TargetWidget.css';

const ESTIMATED_MINUTES_BY_DIFFICULTY = { easy: 20, medium: 35, hard: 55 };

function dailyShare(total, days) {
    if (days <= 0) return 0;
    return Math.floor(total / days) + (total % days > 0 ? 1 : 0);
}

function formatWatchTime(seconds) {
    const minutes = Math.ceil(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (hours && remainder) return `${hours}h ${remainder}m`;
    if (hours) return `${hours}h`;
    return `${remainder}m`;
}

function projectedFinishDate(remaining, doneToday, now) {
    if (remaining <= 0) return { date: 'Complete', days: null };
    if (doneToday <= 0) return { date: 'Need activity today', days: null };
    const days = Math.ceil(remaining / doneToday);
    const studyToday = new Date(`${getStudyDateKey(now)}T12:00:00`);
    studyToday.setDate(studyToday.getDate() + days);
    return {
        date: studyToday.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }),
        days
    };
}

const TargetWidget = ({ topics, inline = false }) => {
    const [targetDate, setTargetDate] = useState(readStudyTargetDate);
    const [now, setNow] = useState(() => new Date());
    const { questionHistory, a2zCompleted, a2zSubmissions } = useQuestionHistory();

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
        const timer = window.setInterval(() => setNow(new Date()), 60000);
        return () => window.clearInterval(timer);
    }, []);

    const stats = useMemo(() => {
        const diffTime = targetDate - now;
        const diffDays = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

        // 1. Q Stats (from core topics)
        const coreTopics = topics.filter(topic => !topic.id.startsWith('babbar') && topic.id !== 'leetcode-top-150-plus');
        const uniqueQuestions = getUniqueQuestions(coreTopics);
        const totalQ = uniqueQuestions.length;
        const solvedQ = uniqueQuestions.filter(question => question.solved).length;
        const remainingQ = totalQ - solvedQ;
        const remainingQuestionMinutes = uniqueQuestions.reduce((total, question) => {
            if (question.solved) return total;
            return total + (ESTIMATED_MINUTES_BY_DIFFICULTY[String(question.difficulty || 'medium').toLowerCase()] || 35);
        }, 0);
        // 2. V Stats (from A2Z videosData)
        const totalV = a2zDurations.length;
        const completedVCount = Object.keys(a2zCompleted).length;
        const remainingV = Math.max(0, totalV - completedVCount);

        // Remaining watch duration
        const remainingDurationSec = a2zDurations.reduce(
            (total, video) => total + (a2zCompleted[video.id] ? 0 : video.duration || 0), 0
        );

        const todayKey = getStudyDateKey(now);
        const questionsDoneToday = questionHistory.filter(event => event.date === todayKey);
        const questionDoneToday = new Set(questionsDoneToday.map(event => event.id)).size;
        const questionTimeDoneToday = questionsDoneToday.reduce((total, event) => {
            const difficulty = String(event.question.difficulty || 'medium').toLowerCase();
            return total + (ESTIMATED_MINUTES_BY_DIFFICULTY[difficulty] || 35);
        }, 0);
        const completedVideoIdsToday = new Set(a2zSubmissions.filter(submission => {
            const timestamp = Number(submission.timestamp);
            return submission.videoId && Number.isFinite(timestamp) && getStudyDateKey(new Date(timestamp)) === todayKey;
        }).map(submission => String(submission.videoId)));
        const videoDoneToday = [...completedVideoIdsToday].filter(videoId => a2zDurations.some(video => video.id === videoId)).length;
        const videoDoneSecondsToday = [...completedVideoIdsToday].reduce((total, videoId) => total + (a2zDurations.find(video => video.id === videoId)?.duration || 0), 0);
        const todayQuestionTarget = dailyShare(remainingQ, diffDays);
        const todayQuestionTimeTarget = dailyShare(remainingQuestionMinutes, diffDays);
        const todayVideoTarget = dailyShare(remainingV, diffDays);
        const todayWatchTimeTarget = dailyShare(remainingDurationSec, diffDays);

        return {
            diffDays,
            remainingQ,
            remainingV,
            todayKey,
            todayQuestionTarget,
            todayQuestionTimeTarget,
            todayVideoTarget,
            todayWatchTimeTarget,
            questionDoneToday,
            questionFinishDate: projectedFinishDate(remainingQ, questionDoneToday, now),
            questionTimeDoneToday,
            videoDoneToday,
            videoFinishDate: projectedFinishDate(remainingV, videoDoneToday, now),
            videoDoneSecondsToday
        };
    }, [topics, a2zCompleted, a2zSubmissions, questionHistory, targetDate, now]);

    const todayQuestionPercent = stats.todayQuestionTarget ? Math.min(100, stats.questionDoneToday / stats.todayQuestionTarget * 100) : 0;
    const todayQuestionTimePercent = stats.todayQuestionTimeTarget ? Math.min(100, stats.questionTimeDoneToday / stats.todayQuestionTimeTarget * 100) : 0;
    const todayVideoPercent = stats.todayVideoTarget ? Math.min(100, stats.videoDoneToday / stats.todayVideoTarget * 100) : 0;
    const todayWatchPercent = stats.todayWatchTimeTarget ? Math.min(100, stats.videoDoneSecondsToday / stats.todayWatchTimeTarget * 100) : 0;

    return (
        <div className={inline ? 'target-widget-inline' : undefined} style={inline ? {} : {
            position: 'fixed',
            top: '5rem',
            right: '2rem',
            zIndex: 1000,
            pointerEvents: 'none'
        }}>
            <div className="glass-card target-card">
                <div className="target-card-heading">
                    <span className="target-heading-icon"><Target size={15} /></span>
                    <div><span>Study target</span><strong>{formatStudyTargetLabel(targetDate)}</strong></div>
                </div>
                <div className="target-metrics">
                    <article className="target-metric target-question-metric">
                        <div className="target-metric-top"><span className="target-metric-name">Questions</span><span className="target-left-count"><strong>{stats.remainingQ}</strong><span>left</span></span></div>
                        <small className="target-forecast">ETA at today’s pace <strong>{stats.questionFinishDate.date}</strong>{stats.questionFinishDate.days != null && <span>In {stats.questionFinishDate.days} days</span>}</small>
                    </article>
                    <article className="target-metric target-video-metric">
                        <div className="target-metric-top"><span className="target-metric-name">Videos</span><span className="target-left-count"><strong>{stats.remainingV}</strong><span>left</span></span></div>
                        <small className="target-forecast">ETA at today’s pace <strong>{stats.videoFinishDate.date}</strong>{stats.videoFinishDate.days != null && <span>In {stats.videoFinishDate.days} days</span>}</small>
                    </article>
                </div>
                <section className="target-today-summary" aria-label="Today's study target">
                    <div className="target-today-heading"><div><span className="target-today-dot" /><strong>Today</strong></div><time dateTime={stats.todayKey}>{now.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</time></div>
                    <div className="target-today-line"><span>Questions</span><strong>{stats.questionDoneToday}<i> / {stats.todayQuestionTarget}</i></strong><div className="target-today-track"><span style={{ width: `${todayQuestionPercent}%` }} /></div></div>
                    <div className="target-today-line"><span>Question time</span><strong>{formatWatchTime(stats.questionTimeDoneToday * 60)}<i> / {formatWatchTime(stats.todayQuestionTimeTarget * 60)}</i></strong><div className="target-today-track question-time"><span style={{ width: `${todayQuestionTimePercent}%` }} /></div></div>
                    <div className="target-today-line"><span>Videos</span><strong>{stats.videoDoneToday}<i> / {stats.todayVideoTarget}</i></strong><div className="target-today-track video"><span style={{ width: `${todayVideoPercent}%` }} /></div></div>
                    <div className="target-today-line"><span>Watch time</span><strong>{formatWatchTime(stats.videoDoneSecondsToday)}<i> / {formatWatchTime(stats.todayWatchTimeTarget)}</i></strong><div className="target-today-track time"><span style={{ width: `${todayWatchPercent}%` }} /></div></div>
                </section>
            </div>
        </div>
    );
};

export default TargetWidget;
