import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
const Motion = motion;
import { Search, Hash, Type, BookOpen, CheckCircle2, ArrowRight, CornerDownLeft, X } from 'lucide-react';
import './CommandPalette.css';

const scopes = ['All', 'ID', 'Title'];

const CommandPalette = ({ topics, onSearch, setSearchMode }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [scope, setScope] = useState('All');
    const [active, setActive] = useState(0);
    const inputRef = useRef(null);
    const listRef = useRef(null);
    const navigate = useNavigate();

    const close = () => {
        setIsOpen(false);
        setQuery('');
        setScope('All');
        setActive(0);
        onSearch('');
    };

    useEffect(() => {
        const handleKey = event => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                setIsOpen(true);
            }
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, []);

    useEffect(() => {
        if (isOpen) inputRef.current?.focus();
    }, [isOpen]);

    const results = useMemo(() => {
        const term = query.trim().toLowerCase();
        if (!term) return [];
        const idTerm = term.replace(/^#/, '');
        const numeric = /^\d+$/.test(idTerm);
        const found = [];
        if (scope !== 'ID') {
            topics.forEach(topic => {
                if (topic.topicName.toLowerCase().includes(term)) {
                    found.push({ type: 'topic', key: 't-' + topic.id, topicId: topic.id,
                        title: topic.topicName, count: topic.questions.length });
                }
            });
        }
        topics.forEach(topic => {
            topic.questions?.forEach(question => {
                const idMatch = numeric && String(question.id).startsWith(idTerm);
                const titleMatch = question.title?.toLowerCase().includes(term);
                const match = scope === 'ID' ? idMatch : scope === 'Title' ? titleMatch : idMatch || titleMatch;
                if (match) found.push({ type: 'question', key: 'q-' + topic.id + '-' + question.id,
                    topicId: topic.id, topicName: topic.topicName, id: question.id, title: question.title,
                    difficulty: question.difficulty, solved: question.solved });
            });
        });
        return found.slice(0, 15);
    }, [query, scope, topics]);

    const openResult = result => {
        const base = result.topicId.startsWith('babbar') ? '/gfg/topic/' : '/topic/';
        if (result.type === 'topic') navigate(base + result.topicId);
        else {
            const mode = scope === 'ID' || (scope === 'All' && /^#?\d+$/.test(query.trim())) ? 'id' : 'title';
            setSearchMode(mode);
            navigate(base + result.topicId + '?q=' + encodeURIComponent(mode === 'id' ? result.id : result.title) + '&m=' + mode);
        }
        close();
    };

    const handleInputKey = event => {
        const choices = query.trim() ? results : suggestions;
        if (event.key === 'Escape') { event.preventDefault(); close(); }
        else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (choices.length) setActive(index => (index + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length);
        } else if (event.key === 'Enter' && choices[active]) {
            event.preventDefault();
            openResult(query.trim() ? choices[active] : { type: 'topic', topicId: choices[active].id });
        }
    };

    useEffect(() => {
        listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    }, [active]);

    const suggestions = topics.filter(topic => !topic.id.startsWith('babbar') && topic.questions?.length).slice(0, 5);

    return <AnimatePresence>
        {isOpen && <div className="palette-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) close(); }}
            onKeyDown={event => { if (event.key === 'Escape' && event.target !== inputRef.current) close(); }}>
            <Motion.section className="palette-dialog" role="dialog" aria-modal="true" aria-label="Search AlgoAtlas"
                initial={{ opacity: 0, y: -10, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8 }} transition={{ duration: .15 }}>
                <div className="palette-heading">
                    <div className="palette-mark"><Search size={19} /></div>
                    <div><h2>Search library</h2><p>Find topics and practice problems</p></div>
                    <button className="palette-close" onClick={close} aria-label="Close search"><X size={18} /></button>
                </div>
                <div className="palette-input-wrap">
                    <Search size={19} />
                    <input ref={inputRef} value={query} onChange={event => { setQuery(event.target.value); setActive(0); }}
                        onKeyDown={handleInputKey} placeholder="Search by topic, title, or ID…"
                        aria-label="Search topics and problems" aria-controls="palette-results"
                        aria-activedescendant={query.trim()
                            ? (results[active] ? 'palette-' + results[active].key : undefined)
                            : (suggestions[active] ? 'palette-suggestion-' + suggestions[active].id : undefined)} />
                    {query && <button onClick={() => { setQuery(''); setActive(0); inputRef.current?.focus(); }} aria-label="Clear search"><X size={16} /></button>}
                </div>
                <div className="palette-scopes" aria-label="Search scope">
                    {scopes.map(item => <button key={item} aria-pressed={scope === item}
                        onClick={() => { setScope(item); setActive(0); inputRef.current?.focus(); }}>
                        {item === 'ID' ? <Hash size={13} /> : item === 'Title' ? <Type size={13} /> : null}{item}
                    </button>)}
                </div>
                <div className="palette-results" ref={listRef} id="palette-results" role="listbox" aria-label="Search results">
                    {!query.trim() ? <>
                        <div className="palette-caption">Explore topics</div>
                        {suggestions.map((topic, index) => <button key={topic.id} id={'palette-suggestion-' + topic.id}
                            className={'palette-result' + (index === active ? ' highlighted' : '')} role="option" aria-selected={index === active}
                            onMouseEnter={() => setActive(index)}
                            onClick={() => openResult({ type: 'topic', topicId: topic.id })}>
                            <span className="palette-result-icon"><BookOpen size={16} /></span>
                            <span className="palette-result-copy"><strong>{topic.topicName}</strong><small>Topic · {topic.questions.length} problems</small></span>
                            <ArrowRight size={16} />
                        </button>)}
                    </> : results.length ? <>
                        <div className="palette-caption">Results · {results.length}{results.length === 15 ? '+' : ''}</div>
                        {results.map((result, index) => <button key={result.key} id={'palette-' + result.key} role="option"
                            aria-selected={index === active} className={'palette-result' + (index === active ? ' highlighted' : '')}
                            onMouseEnter={() => setActive(index)} onClick={() => openResult(result)}>
                            <span className="palette-result-icon">{result.type === 'topic' ? <BookOpen size={16} /> :
                                result.solved ? <CheckCircle2 size={16} /> : <Hash size={16} />}</span>
                            <span className="palette-result-copy"><strong>{result.title}</strong>
                                <small>{result.type === 'topic' ? 'Topic · ' + result.count + ' problems' : '#' + result.id + ' · ' + result.topicName}</small></span>
                            {result.difficulty && <span className={'badge badge-' + result.difficulty.toLowerCase()}>{result.difficulty}</span>}
                        </button>)}
                    </> : <div className="palette-empty"><Search size={24} /><strong>No matches found</strong><span>Try a different title, ID, or search scope.</span></div>}
                </div>
                <footer className="palette-footer"><span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span>
                    <span><CornerDownLeft size={14} /> Open</span><span><kbd>Esc</kbd> Close</span></footer>
            </Motion.section>
        </div>}
    </AnimatePresence>;
};

export default CommandPalette;
