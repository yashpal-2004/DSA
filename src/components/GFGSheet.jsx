import SheetHero from './SheetHero';
import NoteEditor, { NoteContent, NotePreview } from './NoteEditor';
import React, { useState } from 'react';
import TopicCard from './TopicCard';
import { Target, Trophy, Clock, Search, BookOpen, ExternalLink, CheckCircle, Bookmark, MessageCircle, MessageSquare, X, Send } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const GFGSheet = ({ topics, searchTerm, searchMode, onToggleSolved, onToggleBookmark, onSaveComment }) => {
    const navigate = useNavigate();

    // Comment State
    const [activeCommentQuestion, setActiveCommentQuestion] = useState(null);
    const [commentText, setCommentText] = useState('');

    const openCommentModal = (q) => {
        setActiveCommentQuestion(q);
        setCommentText(q.comment || '');
    };

    const handleSave = () => {
        onSaveComment(activeCommentQuestion.topicId, activeCommentQuestion.id, commentText);
        setActiveCommentQuestion(null);
    };

    const allQuestions = topics.flatMap(t => t.questions);
    const totalSolved = allQuestions.filter(q => q.solved).length;
    const totalQuestions = allQuestions.length;
    const overallProgress = Math.round((totalSolved / totalQuestions) * 100) || 0;

    // Difficulty Stats
    const getDiffStats = (diff) => {
        const questions = allQuestions.filter(q => q.difficulty === diff);
        return {
            solved: questions.filter(q => q.solved).length,
            total: questions.length
        };
    };

    const easy = getDiffStats('Easy');
    const medium = getDiffStats('Medium');
    const hard = getDiffStats('Hard');

    const activeSearch = searchTerm || '';
    const isSearching = activeSearch.length > 0;

    // Get matching questions for search mode
    let matchedQuestions = [];
    if (isSearching) {
        const text = activeSearch.toLowerCase();
        const idMatchVal = activeSearch.replace('#', '');

        matchedQuestions = topics.flatMap(t => {
            const topicMatch = t.topicName.toLowerCase().includes(text);
            return t.questions
                .filter(q => {
                    if (searchMode === 'id') {
                        return String(q.id) === idMatchVal;
                    }
                    return topicMatch || q.title.toLowerCase().includes(text) || String(q.id).includes(idMatchVal);
                })
                .map(q => ({ ...q, topicId: t.id, topicName: t.topicName }));
        });
    }

    return (
        <div className="container" style={{ paddingTop: '1.5rem' }}>
            <SheetHero icon={BookOpen} eyebrow="Love Babbar 450 Sheet" title="Cracker Series"
                description="Practice the 450 curated DSA questions by Love Babbar." total={totalQuestions} solved={totalSolved} progress={overallProgress}
                levels={[{ label: 'Easy', ...easy }, { label: 'Medium', ...medium }, { label: 'Hard', ...hard }]} />

            <div style={{ marginBottom: '3rem' }}>
                {isSearching ? (
                    matchedQuestions.length === 0 ? (
                        <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', color: '#987e79' }}>
                            <Search size={40} style={{ marginBottom: '1rem', opacity: 0.2 }} />
                            <p style={{ fontWeight: 600 }}>No results found for <strong>"{activeSearch}"</strong></p>
                        </div>
                    ) : (
                        matchedQuestions.map((q, i) => (
                            <motion.div
                                key={`${q.topicId}-${q.id}`}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.01 }}
                                className={'glass-card sheet-problem' + (q.solved ? ' is-solved' : '')}
                                style={{
                                    padding: '1rem 1.5rem',
                                    marginBottom: '0.75rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '1rem',
                                    cursor: 'pointer',
                                    
                                    
                                }}
                            >
                                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '1rem' }} onClick={() => navigate(`/gfg/topic/${q.topicId}`)}>
                                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#987e79', minWidth: '40px' }}>#{q.id}</span>
                                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{q.title}</span>
                                        </div>
                                        <NotePreview text={q.comment} />
                                    </div>
                                    <span style={{ fontSize: '0.75rem', background: '#f3e5e4', color: 'var(--primary)', padding: '3px 10px', borderRadius: '6px', fontWeight: 700 }}>{q.topicName}</span>
                                    <span className={`badge badge-${q.difficulty?.toLowerCase() || 'easy'}`}>{q.difficulty}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', borderRight: '1px solid #dfcfc0', paddingRight: '1.25rem' }}>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onToggleSolved(q.topicId, q.id); }}
                                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                                            title="Mark Solved"
                                        >
                                            <CheckCircle size={22} color={q.solved ? '#10b981' : '#cbb8aa'} fill={q.solved ? '#10b98120' : 'none'} strokeWidth={2.5} />
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); openCommentModal(q); }}
                                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                                            title="Add Note"
                                        >
                                            <MessageCircle size={22} color={(q.comment?.trim()?.length > 0) ? 'var(--primary)' : '#cbb8aa'} fill={(q.comment?.trim()?.length > 0) ? 'var(--primary)20' : 'none'} strokeWidth={2.5} />
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onToggleBookmark(q.topicId, q.id); }}
                                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                                            title="Star Question"
                                        >
                                            <Bookmark size={22} color={q.bookmarked ? '#f59e0b' : '#cbb8aa'} fill={q.bookmarked ? '#f59e0b' : 'none'} strokeWidth={2.5} />
                                        </button>
                                    </div>
                                    <a
                                        href={q.leetcodeLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                            background: 'var(--primary)',
                                            color: 'white',
                                            padding: '0.5rem 1rem',
                                            borderRadius: '8px',
                                            textDecoration: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.85rem',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.5rem'
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        Solve <ExternalLink size={14} />
                                    </a>
                                </div>
                            </motion.div>
                        ))
                    )
                ) : (
                    <motion.div
                        layout
                        className="stagger-grid"
                    >
                        {topics.map((topic) => (
                            <TopicCard key={topic.id} topic={topic} customPath="/gfg/topic" />
                        ))}
                    </motion.div>
                )}
            </div>

            {/* Comment Modal */}
            {activeCommentQuestion && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
                    <motion.div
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
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default GFGSheet;
