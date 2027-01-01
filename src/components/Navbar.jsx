import React, { useEffect, useRef, useState } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, doc, onSnapshot } from 'firebase/firestore';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
    PanelsTopLeft, LibraryBig, Activity, Route, CalendarDays, ClipboardCheck,
    Bookmark, BookOpen, CodeXml, Flame, Trophy, ListChecks, ExternalLink, ChevronDown, Clock3, Settings2,
} from 'lucide-react';
import './Navbar.css';
import './NavigationMenu.css';
import { submissionData } from '../data/submissions';
import { videosData } from '../data/a2zData';
import { getLeetCodeNumber } from '../data/a2zLeetcodeMap';
import { getStudyDateKey } from '../utils/studyDay';

const mainLinks = [
    { to: '/', icon: PanelsTopLeft, label: 'Overview' },
    { to: '/a2z-dsa', icon: BookOpen, label: 'A2Z DSA' },
    { to: '/activity', icon: Activity, label: 'Activity' },
    { to: '/roadmap', icon: Route, label: 'Roadmap' },
    { to: '/plan', icon: CalendarDays, label: 'Plan' },
    { to: '/review', icon: ClipboardCheck, label: 'Review' },
    { to: '/bookmarks', icon: Bookmark, label: 'Saved' },
    { to: '/settings', icon: Settings2, label: 'Settings' }
];

const sheets = [

    { to: '/leetcode', icon: CodeXml, label: 'LeetCode Bank' },
    { to: '/hot150', icon: Flame, label: 'Hot 150+' },
    { to: '/gfg', icon: Trophy, label: 'Babbar 450' }
];

const shortcuts = [
    { href: 'https://takeuforward.org/prep-hub/strivers-75-sheet', icon: ListChecks, label: "Striver's 75" },
    { href: 'https://takeuforward.org/commit-45', icon: BookOpen, label: 'Commit 45' }
];

const a2zFirebaseConfig = {
    apiKey: "AIzaSyBQF_MD3goWyEdF-CLKbIS6yStN9yD_ypg",
    authDomain: "dsa-450-4fa5e.firebaseapp.com",
    projectId: "dsa-450-4fa5e",
    storageBucket: "dsa-450-4fa5e.firebasestorage.app",
    messagingSenderId: "363783581030",
    appId: "1:363783581030:web:4b354091054db1c151eca7",
    measurementId: "G-5E57MSK5ZL"
};

const a2zApp = getApps().find(app => app.name === 'a2z_dsa') || initializeApp(a2zFirebaseConfig, 'a2z_dsa');
const a2zDb = getFirestore(a2zApp);

function previousStudyDate(dateKey) {
    const [year, month, day] = dateKey.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);
}

function getCurrentStreak(dateKeys, now = new Date()) {
    if (!dateKeys.size) return 0;
    let cursor = getStudyDateKey(now);
    if (!dateKeys.has(cursor)) cursor = previousStudyDate(cursor);
    let streak = 0;
    while (dateKeys.has(cursor)) {
        streak++;
        cursor = previousStudyDate(cursor);
    }
    return streak;
}

function NavbarStreaks({ topics }) {
    const [now, setNow] = useState(() => new Date());
    const [videoDates, setVideoDates] = useState(() => new Set());
    const [a2zSubmissions, setA2zSubmissions] = useState([]);

    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 60_000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => onSnapshot(doc(a2zDb, 'users', 'shared_global_user'), snapshot => {
        const submissions = snapshot.data()?.submissions || [];
        setA2zSubmissions(submissions);
        setVideoDates(new Set(submissions
            .filter(item => item?.timestamp && Number.isFinite(Number(item.timestamp)))
            .map(item => getStudyDateKey(new Date(Number(item.timestamp))))
            .filter(Boolean)));
    }, error => {
        console.error('Unable to load A2Z video streak:', error);
        setVideoDates(new Set());
    }), []);

    const questionStreak = (() => {
        const activeDates = new Set();
        const processedIds = new Set();
        const earliestA2zDateByQuestion = new Map();
        a2zSubmissions.forEach(submission => {
            const timestamp = Number(submission?.timestamp);
            if (!Number.isFinite(timestamp) || timestamp <= 0) return;
            const video = videosData.find(item => String(item.id) === String(submission.videoId));
            const questionId = getLeetCodeNumber(video?.title || '')?.num?.match(/\d+/)?.[0];
            if (!questionId) return;
            const date = getStudyDateKey(new Date(timestamp));
            if (!date) return;
            const previous = earliestA2zDateByQuestion.get(String(questionId));
            if (!previous || date < previous) earliestA2zDateByQuestion.set(String(questionId), date);
        });
        submissionData.forEach(item => {
            const id = String(item.id);
            if (item.status === 'Accepted' && item.date && !processedIds.has(id)) {
                activeDates.add(item.date);
                processedIds.add(id);
            }
        });
        topics.forEach(topic => topic.questions?.forEach(question => {
            const id = String(question.id);
            const firstSolvedAt = question.firstSolvedAt || question.solvedAt;
            if (question.solved && firstSolvedAt && !processedIds.has(id)) {
                const savedDate = getStudyDateKey(new Date(firstSolvedAt));
                const linkedA2zDate = earliestA2zDateByQuestion.get(id);
                activeDates.add(linkedA2zDate && linkedA2zDate < savedDate ? linkedA2zDate : savedDate);
                processedIds.add(id);
            }
        }));
        activeDates.delete('');
        return getCurrentStreak(activeDates, now);
    })();
    const videoStreak = getCurrentStreak(videoDates, now);

    return <div className="navbar-streaks" aria-label="Study streaks">
        <Link to={`/activity?year=${getStudyDateKey(now).slice(0, 4)}`} className="navbar-streak" title={`Open question activity heatmap · ${questionStreak} ${questionStreak === 1 ? 'day' : 'days'}`} aria-label={`Open question activity heatmap. Question streak: ${questionStreak} ${questionStreak === 1 ? 'day' : 'days'}`}>
            <span className="navbar-streak-kind">Q</span><Flame size={15} fill="currentColor" aria-hidden="true" /><strong>{questionStreak}</strong>
        </Link>
        <Link to={`/a2z-dsa?view=heatmap&year=${getStudyDateKey(now).slice(0, 4)}`} className="navbar-streak" title={`Open A2Z video activity heatmap · ${videoStreak} ${videoStreak === 1 ? 'day' : 'days'}`} aria-label={`Open A2Z video activity heatmap. Video streak: ${videoStreak} ${videoStreak === 1 ? 'day' : 'days'}`}>
            <span className="navbar-streak-kind">V</span><Flame size={15} fill="currentColor" aria-hidden="true" /><strong>{videoStreak}</strong>
        </Link>
    </div>;
}

function NavbarClock() {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    const nextReset = new Date(now);
    nextReset.setHours(5, 30, 0, 0);
    if (nextReset <= now) nextReset.setDate(nextReset.getDate() + 1);
    const secondsLeft = Math.max(0, Math.floor((nextReset.getTime() - now.getTime()) / 1000));
    const countdown = [
        Math.floor(secondsLeft / 3600),
        Math.floor((secondsLeft % 3600) / 60),
        secondsLeft % 60
    ].map(value => String(value).padStart(2, '0')).join(':');

    return <div className="navbar-clock" aria-label="Local time and study-day reset countdown">
        <Clock3 size={16} aria-hidden="true" />
        <time dateTime={now.toISOString()}>{now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time>
        <span className="navbar-clock-divider" aria-hidden="true" />
        <span className="navbar-reset-countdown" title="Time until the 5:30 AM study-day reset">5:30 AM in <strong>{countdown}</strong></span>
    </div>;
}

const Navbar = ({ topics = [] }) => {
    const menuRef = useRef(null);
    const { pathname } = useLocation();
    const sheetActive = sheets.some(({ to }) => pathname === to || pathname.startsWith(to + '/'));

    useEffect(() => {
        const closeOutside = (event) => {
            if (menuRef.current?.open && !menuRef.current.contains(event.target)) {
                menuRef.current.open = false;
            }
        };
        const handleEscape = (event) => {
            if (event.key === 'Escape' && menuRef.current?.open) {
                menuRef.current.open = false;
                menuRef.current.querySelector('summary')?.focus();
            }
        };
        document.addEventListener('pointerdown', closeOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('pointerdown', closeOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, []);

    const closeMenu = () => {
        if (menuRef.current) menuRef.current.open = false;
    };

    return (
        <header className="app-navbar">
            <Link to="/" className="navbar-brand" aria-label="AlgoAtlas overview" onClick={closeMenu}>
                <img className="navbar-logo" src="/algoatlas.svg" alt="" />
            </Link>
            <nav id="main-navigation" className="navbar-links" aria-label="Main navigation">
                {mainLinks.map(({ to, icon, label }, index) => {
                    const IconComponent = icon;
                    return (
                    <React.Fragment key={to}>
                        <NavLink to={to} end={to === '/'} onClick={closeMenu}
                            className={({ isActive }) => 'navbar-link' + (isActive ? ' active' : '')}>
                            <IconComponent size={17} strokeWidth={1.8} /><span>{label}</span>
                        </NavLink>
                        {index === 0 && <details className="sheet-menu" ref={menuRef}>
                            <summary className={'navbar-link sheet-menu-trigger' + (sheetActive ? ' active' : '')}>
                                <LibraryBig size={17} strokeWidth={1.8} />
                                <span>Sheets</span><ChevronDown className="sheet-chevron" size={14} />
                            </summary>
                            <div className="sheet-menu-panel">
                                <div className="sheet-menu-heading">Study sheets</div>
                                {sheets.map(({ to: sheetTo, icon, label }) => {
                                    const IconComponent = icon;
                                    return (
                                    <NavLink key={sheetTo} to={sheetTo} onClick={closeMenu}
                                        className={({ isActive }) => 'sheet-menu-item' + (isActive ? ' selected' : '')}>
                                        <IconComponent size={17} strokeWidth={1.8} /><span>{label}</span>
                                    </NavLink>
                                    );
                                })}
                            </div>
                        </details>}
                    </React.Fragment>
                    );
                })}
            </nav>
            <nav className="navbar-shortcuts" aria-label="Take U Forward sheets">
                {shortcuts.map(({ href, icon, label }) => {
                    const IconComponent = icon;
                    return (
                    <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="navbar-shortcut">
                        <IconComponent size={16} strokeWidth={1.8} /><span>{label}</span>
                        <ExternalLink size={12} aria-hidden="true" />
                    </a>
                    );
                })}
            </nav>
            <NavbarStreaks topics={topics} />
            <NavbarClock />
        </header>
    );
};

export default Navbar;
