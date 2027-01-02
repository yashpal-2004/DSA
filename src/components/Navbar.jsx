import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
    PanelsTopLeft, LibraryBig, Activity, Route, CalendarDays, ClipboardCheck,
    Bookmark, BookOpen, CodeXml, Flame, Trophy, ListChecks, ExternalLink, ChevronDown, Clock3, Settings2, X,
} from 'lucide-react';
import './Navbar.css';
import './NavigationMenu.css';
import { getStudyDateKey } from '../utils/studyDay';
import { useQuestionHistory } from '../utils/questionHistoryContext';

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

function previousStudyDate(dateKey) {
    const [year, month, day] = dateKey.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);
}

function getStreakState(dateKeys, now = new Date()) {
    const today = getStudyDateKey(now);
    const todayActive = dateKeys.has(today);
    let cursor = todayActive ? today : previousStudyDate(today);
    let streak = 0;
    while (dateKeys.has(cursor)) {
        streak++;
        cursor = previousStudyDate(cursor);
    }
    return { streak, todayActive, broken: !todayActive && streak === 0 };
}

function NavbarStreaks() {
    const [now, setNow] = useState(() => new Date());
    const { questionHistory, a2zSubmissions } = useQuestionHistory();
    const videoDates = new Set(a2zSubmissions
        .filter(item => item?.timestamp && Number.isFinite(Number(item.timestamp)))
        .map(item => getStudyDateKey(new Date(Number(item.timestamp))))
        .filter(Boolean));

    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 60_000);
        return () => window.clearInterval(timer);
    }, []);

    const questionState = getStreakState(new Set(questionHistory.map(event => event.date).filter(Boolean)), now);
    const videoState = getStreakState(videoDates, now);
    const streakIcon = state => <span className={'navbar-streak-flame' + (!state.todayActive ? (state.broken ? ' is-broken' : ' is-idle') : '')} aria-hidden="true">
        <Flame size={15} fill="currentColor" />{state.broken && <X className="navbar-streak-flame-break" size={9} strokeWidth={3} />}
    </span>;

    return <div className="navbar-streaks" aria-label="Study streaks">
        <Link to={`/activity?year=${getStudyDateKey(now).slice(0, 4)}`} className="navbar-streak" title={`Open question activity heatmap · ${questionState.streak} ${questionState.streak === 1 ? 'day' : 'days'}`} aria-label={`Open question activity heatmap. Question streak: ${questionState.streak} ${questionState.streak === 1 ? 'day' : 'days'}. ${questionState.todayActive ? 'Activity logged today.' : questionState.broken ? 'Streak broken.' : 'No questions solved today yet.'}`}>
            <span className="navbar-streak-kind">Q</span>{streakIcon(questionState)}<strong>{questionState.streak}</strong>
        </Link>
        <Link to={`/a2z-dsa?view=heatmap&year=${getStudyDateKey(now).slice(0, 4)}`} className="navbar-streak" title={`Open A2Z video activity heatmap · ${videoState.streak} ${videoState.streak === 1 ? 'day' : 'days'}`} aria-label={`Open A2Z video activity heatmap. Video streak: ${videoState.streak} ${videoState.streak === 1 ? 'day' : 'days'}. ${videoState.todayActive ? 'Activity logged today.' : videoState.broken ? 'Streak broken.' : 'No videos completed today yet.'}`}>
            <span className="navbar-streak-kind">V</span>{streakIcon(videoState)}<strong>{videoState.streak}</strong>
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
        <div className="navbar-clock-copy">
            <time dateTime={now.toISOString()}>{now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time>
            <span className="navbar-reset-countdown" title="Time until the 5:30 AM study-day reset">5:30 AM in <strong>{countdown}</strong></span>
        </div>
    </div>;
}

const Navbar = () => {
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
            <NavbarStreaks />
            <NavbarClock />
        </header>
    );
};

export default Navbar;
