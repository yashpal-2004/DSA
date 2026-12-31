import React, { useEffect, useRef } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
    PanelsTopLeft, LibraryBig, Activity, Route, CalendarDays,
    Bookmark, BookOpen, CodeXml, Flame, Trophy, ListChecks, ExternalLink, ChevronDown,
} from 'lucide-react';
import './Navbar.css';
import './NavigationMenu.css';

const mainLinks = [
    { to: '/', icon: PanelsTopLeft, label: 'Overview' },
    { to: '/a2z-dsa', icon: BookOpen, label: 'A2Z DSA' },
    { to: '/activity', icon: Activity, label: 'Activity' },
    { to: '/roadmap', icon: Route, label: 'Roadmap' },
    { to: '/plan', icon: CalendarDays, label: 'Study Plan' },
    { to: '/bookmarks', icon: Bookmark, label: 'Saved' }
];

const sheets = [

    { to: '/leetcode', icon: CodeXml, label: 'LeetCode Bank' },
    { to: '/hot150', icon: Flame, label: 'Hot 150+' },
    { to: '/gfg', icon: Trophy, label: 'Babbar 450' }
];

const shortcuts = [
    { href: 'https://takeuforward.org/prep-hub/strivers-75-sheet', icon: ListChecks, label: "Striver's 75 Sheet" },
    { href: 'https://takeuforward.org/commit-45', icon: BookOpen, label: 'Commit 45' }
];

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
                            </div>
                        </details>}
                    </React.Fragment>
                ))}
            </nav>
            <nav className="navbar-shortcuts" aria-label="Take U Forward sheets">
                {shortcuts.map(({ href, icon: Icon, label }) => (
                    <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="navbar-shortcut">
                        <Icon size={16} strokeWidth={1.8} /><span>{label}</span>
                        <ExternalLink size={12} aria-hidden="true" />
                    </a>
                ))}
            </nav>
        </header>
    );
};

export default Navbar;
