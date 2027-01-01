import A2ZMatchBadge from './A2ZMatchBadge';
import { isA2ZMatch } from '../utils/a2zMatch';
import A2ZVideoButton from './A2ZVideoButton';
import LaterButton from './LaterButton';
import NoteEditor, { NoteContent, NotePreview } from './NoteEditor';
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { Search, ChevronLeft, ExternalLink, CheckCircle, Bookmark, Filter, MessageSquare, MessageCircle, X, Send, CalendarCheck2, ArrowUpDown } from 'lucide-react';
import { motion } from 'framer-motion';
import { getQuestionIdentity } from '../utils/questionIdentity';
import { useQuestionHistory } from '../utils/questionHistoryContext';
const Motion = motion;
import './TopicDetail.css';

const TopicDetail = ({ topics, onToggleSolved, onToggleBookmark, onSaveComment, isGfgOrigin }) => {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const topic = topics.find(t => t.id === id);
    const { questionHistory } = useQuestionHistory();
    const solveDateByIdentity = useMemo(() => new Map(questionHistory.map(event => [event.identity, event.date])), [questionHistory]);

    const [searchTerm, setSearchTerm] = useState(() => searchParams.get('q') || '');
    const [searchMode, setSearchMode] = useState(() => searchParams.get('m') === 'title' ? 'title' : 'id');
    const [difficultyFilter, setDifficultyFilter] = useState('All');
    const [statusFilter, setStatusFilter] = useState('All');
    const [a2zOnly, setA2zOnly] = useState(false);
    const [sortOrder, setSortOrder] = useState('default');

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    // Comment State
    const [activeCommentQuestion, setActiveCommentQuestion] = useState(null);
    const [commentText, setCommentText] = useState('');

    const openCommentModal = (q) => {
        setActiveCommentQuestion(q);
        setCommentText(q.comment || '');
    };

    const handleSave = () => {
        onSaveComment(topic.id, activeCommentQuestion.id, commentText);
        setActiveCommentQuestion(null);
    };

    const getSolveDate = useCallback(question =>
        solveDateByIdentity.get(getQuestionIdentity(question, id)) || question.firstSolvedAt || question.solvedAt || '',
    [solveDateByIdentity, id]);

    const filteredQuestions = useMemo(() => {
        if (!topic) return [];
        const DIFF_ORDER = { Easy: 1, Medium: 2, Hard: 3 };
        const filtered = topic.questions.filter(q => {
            const term = searchTerm.trim();
            const matchesSearch = !term
                ? true
                : searchMode === 'id'
                    ? String(q.id) === term.replace('#', '')
                    : q.title.toLowerCase().includes(term.toLowerCase());
            const matchesDifficulty = difficultyFilter === 'All' || q.difficulty === difficultyFilter;
            const matchesStatus = statusFilter === 'All' ||
                (statusFilter === 'Solved' ? q.solved :
                    statusFilter === 'Unsolved' ? !q.solved :
                        statusFilter === 'Bookmarked' ? q.bookmarked :
                            statusFilter === 'With Comments' ? (q.comment?.trim()?.length > 0) : true);
            return matchesSearch && matchesDifficulty && matchesStatus && (!a2zOnly || isA2ZMatch(q.id, topic.id));
        });

        const sorted = [...filtered];
        switch (sortOrder) {
            case 'diff-asc': sorted.sort((a, b) => (DIFF_ORDER[a.difficulty] || 0) - (DIFF_ORDER[b.difficulty] || 0)); break;
            case 'diff-desc': sorted.sort((a, b) => (DIFF_ORDER[b.difficulty] || 0) - (DIFF_ORDER[a.difficulty] || 0)); break;
            case 'solved-first': sorted.sort((a, b) => (b.solved ? 1 : 0) - (a.solved ? 1 : 0)); break;
            case 'unsolved-first': sorted.sort((a, b) => (a.solved ? 1 : 0) - (b.solved ? 1 : 0)); break;
            case 'id-asc': sorted.sort((a, b) => Number(a.id) - Number(b.id)); break;
            case 'id-desc': sorted.sort((a, b) => Number(b.id) - Number(a.id)); break;
            case 'title-az': sorted.sort((a, b) => a.title.localeCompare(b.title)); break;
            case 'title-za': sorted.sort((a, b) => b.title.localeCompare(a.title)); break;
            case 'date-newest': sorted.sort((a, b) => getSolveDate(b).localeCompare(getSolveDate(a))); break;
            case 'date-oldest': sorted.sort((a, b) => (getSolveDate(a) || '9999-12-31').localeCompare(getSolveDate(b) || '9999-12-31')); break;
            default: break;
        }
        return sorted;
    }, [topic, searchTerm, searchMode, difficultyFilter, statusFilter, sortOrder, a2zOnly, getSolveDate]);

    useEffect(() => {
        const queryTerm = searchParams.get('q');
        if (!queryTerm || searchParams.get('m') !== 'id') return;
        const frame = requestAnimationFrame(() => {
            document.getElementById('question-' + queryTerm.replace(/^#/, ''))?.scrollIntoView({
                block: 'center',
                behavior: 'smooth'
            });
        });
        return () => cancelAnimationFrame(frame);
    }, [filteredQuestions, searchParams]);

    if (!topic) return <div className="loader-container">Topic not found</div>;

    const solvedCount = topic.questions.filter(q => q.solved).length;
    const progress = topic.questions.length ? Math.round((solvedCount / topic.questions.length) * 100) : 0;

    const resetFilters = () => {
        setSearchTerm(''); setSearchMode('id'); setDifficultyFilter('All');
        setStatusFilter('All'); setSortOrder('default'); setA2zOnly(false);
    };

    return (
        <div className="container topic-page">
            <header>
                <div className="topic-header-content">
                    <Link className="topic-back" to={isGfgOrigin ? '/gfg' : '/'} aria-label="Back to collection"><ChevronLeft size={20} /></Link>
                    <div className="topic-heading">
                        <div className="topic-eyebrow">Topic practice</div>
                        <h1 className="section-title">{topic.topicName}</h1>
                        <div className="topic-progress-label"><span>{solvedCount} of {topic.questions.length} solved</span><strong>{progress}%</strong></div>
                        <div className="topic-progress-track"><span style={{ width: progress + '%' }} /></div>
                    </div>
                </div>
            </header>
            <section className="topic-filters" aria-label="Problem filters">
                <div className="topic-search">
                    <div className="topic-mode">
                        <button aria-pressed={searchMode === 'id'} onClick={() => { setSearchMode('id'); setSearchTerm(''); }}>ID</button>
                        <button aria-pressed={searchMode === 'title'} onClick={() => { setSearchMode('title'); setSearchTerm(''); }}>Title</button>
                    </div>
                    <Search size={16} />
                    <input type="text" value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)} aria-label={'Search by ' + searchMode}
                        placeholder={searchMode === 'id' ? 'Search question ID' : 'Search problem title'} />
                </div>
                <select aria-label="Difficulty" value={difficultyFilter} onChange={e => setDifficultyFilter(e.target.value)}>
                    <option value="All">All levels</option><option>Easy</option><option>Medium</option><option>Hard</option>
                </select>
                <select aria-label="Progress" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                    <option value="All">All progress</option><option value="Solved">Solved</option><option value="Unsolved">Unsolved</option>
                    <option value="Bookmarked">Starred</option><option value="With Comments">With notes</option>
                </select>
                <select aria-label="Sort problems" value={sortOrder} onChange={e => setSortOrder(e.target.value)}>
                    <option value="default">Default order</option><option value="diff-asc">Easy to hard</option><option value="diff-desc">Hard to easy</option>
                    <option value="solved-first">Solved first</option><option value="unsolved-first">Unsolved first</option>
                    <option value="id-asc">ID ascending</option><option value="id-desc">ID descending</option>
                    <option value="title-az">Title A–Z</option><option value="title-za">Title Z–A</option>
                    <option value="date-newest">Newest solved</option><option value="date-oldest">Oldest solved</option>
                </select>
                {!isGfgOrigin && <button type="button" className="topic-a2z-filter" aria-pressed={a2zOnly}
                    onClick={() => setA2zOnly(value => !value)}>A2Z only</button>}
                <button className="topic-reset" onClick={resetFilters}>Reset</button>
            </section>
            <div className="topic-list-heading"><h2>Problems</h2><span>{filteredQuestions.length} shown</span></div>
            <div className="topic-problems">
                {filteredQuestions.map(q => <article className="topic-problem" id={"question-" + q.id} key={q.id}>
                    <button className={'topic-solve' + (q.solved ? ' is-solved' : '')}
                        onClick={() => onToggleSolved(topic.id, q.id)} aria-pressed={!!q.solved}
                        aria-label={(q.solved ? 'Mark unsolved: ' : 'Mark solved: ') + q.title}><CheckCircle size={21} /></button>
                    <div className="topic-problem-main">
                        <div className="topic-problem-meta"><span>#{q.id}</span><A2ZMatchBadge id={q.id} topicId={topic.id} />{q.tag && <span className="topic-tag">{q.tag}</span>}</div>
                        <h3>{q.leetcodeLink ? <a href={q.leetcodeLink} target="_blank" rel="noopener noreferrer">{q.title} <ExternalLink size={14} /></a> : q.title}</h3>
                        <NotePreview text={q.comment} />
                        {getSolveDate(q) && <div className="topic-date"><CalendarCheck2 size={14} /> {new Date(/^\d{4}-\d{2}-\d{2}$/.test(getSolveDate(q)) ? `${getSolveDate(q)}T12:00:00` : getSolveDate(q)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</div>}
                    </div>
                    <span className={'badge badge-' + (q.difficulty || 'Easy').toLowerCase()}>{q.difficulty || 'Easy'}</span>
                    <div className="topic-actions">
                        <A2ZVideoButton id={q.id} topicId={topic.id} />
                        <LaterButton topicId={topic.id} questionId={q.id} showLabel />
                        <button onClick={() => openCommentModal(q)} aria-label={'Edit note for ' + q.title} title="Edit note"><MessageCircle size={18} /></button>
                        <button className={q.bookmarked ? 'is-starred' : ''} onClick={() => onToggleBookmark(topic.id, q.id)}
                            aria-pressed={!!q.bookmarked} aria-label={'Toggle bookmark for ' + q.title} title="Toggle bookmark"><Bookmark size={18} fill={q.bookmarked ? 'currentColor' : 'none'} /></button>
                    </div>
                </article>)}
                {!filteredQuestions.length && <div className="topic-empty"><Search size={24} /><h3>No matching problems</h3>
                    <p>Try changing your search or filters.</p><button onClick={resetFilters}>Clear filters</button></div>}
            </div>

            {/* Comment Modal */}
            {activeCommentQuestion && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
                    <Motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="glass-card"
                        style={{ width: '100%', maxWidth: '500px', padding: '2rem', background: 'var(--bg-card)', position: 'relative', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)' }}
                    >
                        <button onClick={() => setActiveCommentQuestion(null)} style={{ position: 'absolute', right: '1.5rem', top: '1.5rem', background: 'none', border: 'none', cursor: 'pointer', color: '#725b61' }}>
                            <X size={24} />
                        </button>

                        <header style={{ marginBottom: '1.5rem' }}>
                            <div style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 800, textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '0.05em' }}>Personal Study Notes</div>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>{activeCommentQuestion.title}</h2>
                        </header>

                        <NoteEditor value={commentText} onChange={setCommentText} />

                        <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                            <button
                                onClick={() => setActiveCommentQuestion(null)}
                                style={{ padding: '0.75rem 1.5rem', borderRadius: '0.75rem', border: '1px solid #dfcfc0', background: 'none', fontWeight: 700, cursor: 'pointer', color: '#725b61' }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSave}
                                style={{
                                    padding: '0.75rem 1.75rem',
                                    borderRadius: '0.75rem',
                                    border: 'none',
                                    background: 'var(--primary)',
                                    color: 'white',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    boxShadow: '0 8px 16px -4px rgba(59, 130, 246, 0.4)'
                                }}
                            >
                                <Send size={18} />
                                Save Note
                            </button>
                        </div>
                    </Motion.div>
                </div>
            )}
        </div>
    );
};

export default TopicDetail;
