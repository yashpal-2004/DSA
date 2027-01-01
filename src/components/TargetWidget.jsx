import { STUDY_TARGET_CHANGED_EVENT, formatStudyTargetLabel, readStudyTargetDate } from '../data/studyTarget';
import React, { useMemo, useState, useEffect } from 'react';
import { Target, Clock } from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, doc, onSnapshot } from 'firebase/firestore';
import { a2zDurations } from '../data/a2zDurations';
import { getQuestionIdentity, getUniqueQuestions } from '../utils/questionIdentity';
import { submissionData } from '../data/submissions';
import { getStudyDateKey } from '../utils/studyDay';
import './TargetWidget.css';

const ESTIMATED_MINUTES_BY_DIFFICULTY = { easy: 20, medium: 35, hard: 55 };

function formatDailyMinutes(totalMinutes) {
    const minutes = Math.ceil(totalMinutes);
    if (minutes < 60) return `${minutes}m/Day`;
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return remainder ? `${hours}h ${remainder}m/Day` : `${hours}h/Day`;
}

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

const TargetWidget = ({ topics, inline = false }) => {
    const [targetDate, setTargetDate] = useState(readStudyTargetDate);
    const [a2zCompleted, setA2zCompleted] = useState({});
    const [a2zSubmissions, setA2zSubmissions] = useState([]);
    const [now, setNow] = useState(() => new Date());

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

    // Firebase real-time subscription for A2Z DSA sheet progress
    useEffect(() => {
        const a2zFirebaseConfig = {
            apiKey: "AIzaSyBQF_MD3goWyEdF-CLKbIS6yStN9yD_ypg",
            authDomain: "dsa-450-4fa5e.firebaseapp.com",
            projectId: "dsa-450-4fa5e",
            storageBucket: "dsa-450-4fa5e.firebasestorage.app",
            messagingSenderId: "363783581030",
            appId: "1:363783581030:web:4b354091054db1c151eca7",
            measurementId: "G-5E57MSK5ZL"
        };

        try {
            const a2zApp = getApps().find(app => app.name === 'a2z_dsa') 
                || initializeApp(a2zFirebaseConfig, 'a2z_dsa');
            const a2zDb = getFirestore(a2zApp);

            const docRef = doc(a2zDb, 'users', 'shared_global_user');
            const unsubscribe = onSnapshot(docRef, (snap) => {
                if (snap.exists()) {
                    const data = snap.data();
                    setA2zCompleted(data.completed || {});
                    setA2zSubmissions(data.submissions || []);
                } else {
                    setA2zCompleted({});
                    setA2zSubmissions([]);
                }
            }, (err) => {
                console.warn("Failed to listen to a2z progress in widget:", err);
            });

            return () => unsubscribe();
        } catch (err) {
            console.error("Firebase init failed in TargetWidget:", err);
        }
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
        const perDayQ = remainingQ > 0 && diffDays ? (remainingQ / diffDays).toFixed(2) : 0;
        const remainingQuestionMinutes = uniqueQuestions.reduce((total, question) => {
            if (question.solved) return total;
            return total + (ESTIMATED_MINUTES_BY_DIFFICULTY[String(question.difficulty || 'medium').toLowerCase()] || 35);
        }, 0);
        const dailyTimeQ = remainingQuestionMinutes > 0 && diffDays
            ? formatDailyMinutes(remainingQuestionMinutes / diffDays)
            : '0m/Day';

        // 2. V Stats (from A2Z videosData)
        const totalV = a2zDurations.length;
        const completedVCount = Object.keys(a2zCompleted).length;
        const remainingV = Math.max(0, totalV - completedVCount);
        const perDayV = remainingV > 0 && diffDays ? (remainingV / diffDays).toFixed(2) : 0;

        // Remaining watch duration
        const remainingDurationSec = a2zDurations.reduce(
            (total, video) => total + (a2zCompleted[video.id] ? 0 : video.duration || 0), 0
        );

        const remainingMinutesPerDay = remainingDurationSec > 0 && diffDays ? (remainingDurationSec / 60) / diffDays : 0;
        
        let dailyTimeV = '';
        if (remainingMinutesPerDay > 0) {
            const mins = Math.ceil(remainingMinutesPerDay);
            if (mins < 60) {
                dailyTimeV = `${mins}m/Day`;
            } else {
                const hrs = Math.floor(mins / 60);
                const remainingMins = mins % 60;
                dailyTimeV = remainingMins > 0 ? `${hrs}h ${remainingMins}m/Day` : `${hrs}h/Day`;
            }
        } else {
            dailyTimeV = '0m/Day';
        }

        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const todayKey = getStudyDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12));
        const knownQuestionIdentities = new Set(uniqueQuestions.map(question => getQuestionIdentity(question, question.topicId)));
        const seenQuestionIdentities = new Set();
        const questionIdsDoneToday = new Set();
        submissionData.forEach(submission => {
            const identity = `leetcode:${String(submission.id)}`;
            if (submission.status !== 'Accepted' || !knownQuestionIdentities.has(identity) || seenQuestionIdentities.has(identity)) return;
            seenQuestionIdentities.add(identity);
            if (submission.date === todayKey) questionIdsDoneToday.add(String(submission.id));
        });
        uniqueQuestions.forEach(question => {
            const identity = getQuestionIdentity(question, question.topicId);
            if (!question.solved || !question.solvedAt || seenQuestionIdentities.has(identity)) return;
            seenQuestionIdentities.add(identity);
            if (getStudyDateKey(new Date(question.solvedAt)) === todayKey) questionIdsDoneToday.add(String(question.id));
        });
        const questionDoneToday = questionIdsDoneToday.size;
        const completedVideoIdsToday = new Set(a2zSubmissions.filter(submission => {
            const timestamp = Number(submission.timestamp);
            return submission.videoId && Number.isFinite(timestamp) && getStudyDateKey(new Date(timestamp)) === todayKey;
        }).map(submission => String(submission.videoId)));
        const videoDoneToday = [...completedVideoIdsToday].filter(videoId => a2zDurations.some(video => video.id === videoId)).length;
        const videoDoneSecondsToday = [...completedVideoIdsToday].reduce((total, videoId) => total + (a2zDurations.find(video => video.id === videoId)?.duration || 0), 0);
        const todayQuestionTarget = dailyShare(remainingQ, diffDays);
        const todayVideoTarget = dailyShare(remainingV, diffDays);
        const todayWatchTimeTarget = dailyShare(remainingDurationSec, diffDays);

        return {
            diffDays,
            remainingQ,
            perDayQ,
            dailyTimeQ,
            remainingV,
            perDayV,
            dailyTimeV,
            todayKey,
            todayQuestionTarget,
            todayVideoTarget,
            todayWatchTimeTarget,
            questionDoneToday,
            videoDoneToday,
            videoDoneSecondsToday
        };
    }, [topics, a2zCompleted, a2zSubmissions, targetDate, now]);

    const todayQuestionPercent = stats.todayQuestionTarget ? Math.min(100, stats.questionDoneToday / stats.todayQuestionTarget * 100) : 0;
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
                        <div className="target-metric-top"><span className="target-metric-name">Questions</span><span className="target-left-count"><strong>{stats.remainingQ}</strong> left</span></div>
                        <div className="target-rate"><strong>{stats.perDayQ}</strong><span>per day</span></div>
                        <div className="target-time"><Clock size={12} />{stats.dailyTimeQ.replace('/Day', '')} study time / day</div>
                    </article>
                    <article className="target-metric target-video-metric">
                        <div className="target-metric-top"><span className="target-metric-name">A2Z videos</span><span className="target-left-count"><strong>{stats.remainingV}</strong> left</span></div>
                        <div className="target-rate"><strong>{stats.perDayV}</strong><span>per day</span></div>
                        <div className="target-time"><Clock size={12} />{stats.dailyTimeV.replace('/Day', '')} watch time / day</div>
                    </article>
                </div>
                <section className="target-today-summary" aria-label="Today's study target">
                    <div className="target-today-heading"><div><span className="target-today-dot" /><strong>Today</strong></div><time dateTime={stats.todayKey}>{now.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</time></div>
                    <div className="target-today-line"><span>Questions</span><strong>{stats.questionDoneToday}<i> / {stats.todayQuestionTarget}</i></strong><div className="target-today-track"><span style={{ width: `${todayQuestionPercent}%` }} /></div></div>
                    <div className="target-today-line"><span>Videos</span><strong>{stats.videoDoneToday}<i> / {stats.todayVideoTarget}</i></strong><div className="target-today-track video"><span style={{ width: `${todayVideoPercent}%` }} /></div></div>
                    <div className="target-today-line"><span>Watch time</span><strong>{formatWatchTime(stats.videoDoneSecondsToday)}<i> / {formatWatchTime(stats.todayWatchTimeTarget)}</i></strong><div className="target-today-track time"><span style={{ width: `${todayWatchPercent}%` }} /></div></div>
                </section>
            </div>
        </div>
    );
};

export default TargetWidget;
