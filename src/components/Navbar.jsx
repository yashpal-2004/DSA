import React, { useEffect, useRef } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
    PanelsTopLeft, LibraryBig, Activity, Route, CalendarDays,
    Bookmark, BookOpen, CodeXml, Flame, Trophy, ListChecks, ExternalLink, ChevronDown,
    ZoomIn, ZoomOut, RotateCcw
} from 'lucide-react';
import './Navbar.css';
import './NavigationMenu.css';

const mainLinks = [
    { to: '/', icon: PanelsTopLeft, label: 'Overview' },
    { to: '/activity', icon: Activity, label: 'Activity' },
    { to: '/roadmap', icon: Route, label: 'Roadmap' },
    { to: '/plan', icon: CalendarDays, label: 'Study Plan' },
    { to: '/bookmarks', icon: Bookmark, label: 'Saved' }
];

const sheets = [
    { to: '/a2z-dsa', icon: BookOpen, label: 'A2Z DSA Course' },
    { to: '/leetcode', icon: CodeXml, label: 'LeetCode Bank' },
    { to: '/hot150', icon: Flame, label: 'Hot 150+' },
    { to: '/gfg', icon: Trophy, label: 'Babbar 450' }
];

const shortcuts = [
    { href: 'https://takeuforward.org/prep-hub/strivers-75-sheet', icon: ListChecks, label: "Striver's 75 Sheet" },
    { href: 'https://takeuforward.org/commit-45', icon: BookOpen, label: 'Commit 45' }
];

const Navbar = ({ zoomLevel, setZoomLevel }) => {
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
                <span className="navbar-brand-name">AlgoAtlas</span>
            </Link>
            <nav id="main-navigation" className="navbar-links" aria-label="Main navigation">
                {mainLinks.map(({ to, icon: Icon, label }, index) => (
                    <React.Fragment key={to}>
                        <NavLink to={to} end={to === '/'} onClick={closeMenu}
                            className={({ isActive }) => 'navbar-link' + (isActive ? ' active' : '')}>
                            <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
                        </NavLink>
                        {index === 0 && <details className="sheet-menu" ref={menuRef}>
                            <summary className={'navbar-link sheet-menu-trigger' + (sheetActive ? ' active' : '')}>
                                <LibraryBig size={17} strokeWidth={1.8} />
                                <span>Sheets</span><ChevronDown className="sheet-chevron" size={14} />
                            </summary>
                            <div className="sheet-menu-panel">
                                <div className="sheet-menu-heading">Study sheets</div>
                                {sheets.map(({ to: sheetTo, icon: Icon, label }) => (
                                    <NavLink key={sheetTo} to={sheetTo} onClick={closeMenu}
                                        className={({ isActive }) => 'sheet-menu-item' + (isActive ? ' selected' : '')}>
                                        <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
                                    </NavLink>
                                ))}
                                <div className="sheet-menu-heading sheet-menu-divider">Take U Forward</div>
                                {shortcuts.map(({ href, icon: Icon, label }) => (
                                    <a key={href} href={href} target="_blank" rel="noopener noreferrer"
                                        className="sheet-menu-item" onClick={closeMenu}>
                                        <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
                                        <ExternalLink className="sheet-external" size={14} aria-label="Opens in a new tab" />
                                    </a>
                                ))}
                            </div>
                        </details>}
                    </React.Fragment>
                ))}
            </nav>
            <div className="navbar-zoom" aria-label="Display zoom">
                <button className="navbar-button" onClick={() => setZoomLevel(Math.max(zoomLevel - 10, 50))} title="Zoom out" aria-label="Zoom out"><ZoomOut size={17} /></button>
                <button className="navbar-button" onClick={() => setZoomLevel(100)} title="Reset zoom" aria-label={`Reset zoom, currently ${zoomLevel}%`}><RotateCcw size={15} /><span>{zoomLevel}%</span></button>
                <button className="navbar-button" onClick={() => setZoomLevel(Math.min(zoomLevel + 10, 200))} title="Zoom in" aria-label="Zoom in"><ZoomIn size={17} /></button>
            </div>
        </header>
    );
};

export default Navbar;
