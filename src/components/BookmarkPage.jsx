import NoteEditor, { NoteContent } from './NoteEditor';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookmarkMinus, CheckCircle2, ExternalLink, MessageCircle, Search, X } from 'lucide-react';
import './Collection.css';

const BookmarkPage = ({ topics, onToggleBookmark, onToggleSolved, onSaveComment }) => {
    const [filter, setFilter] = useState('All');
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState(null);
    const [note, setNote] = useState('');

    const saved = useMemo(() => topics.flatMap(topic =>
        topic.questions.filter(q => q.bookmarked).map(q => ({ ...q, topicName: topic.topicName, topicId: topic.id }))
    ), [topics]);
    const withNotes = saved.filter(q => q.comment?.trim()).length;
    const query = search.trim().toLowerCase();
    const visible = saved.filter(q =>
        (filter === 'All' || q.comment?.trim()) &&
        (!query || [q.title, q.topicName, String(q.id)].some(value => value?.toLowerCase().includes(query)))
    );

    useEffect(() => {
        if (!editing) return;
        const handleKey = event => { if (event.key === 'Escape') setEditing(null); };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [editing]);

    const editNote = q => { setEditing(q); setNote(q.comment || ''); };
    const saveNote = () => {
        onSaveComment(editing.topicId, editing.id, note);
        setEditing(null);
    };

    return (
        <div className="container collection-page">
            <header>
                <div>
                    <div className="collection-kicker"><Bookmark size={15} /> Revision library</div>
                    <h1 className="section-title">Starred Collection</h1>
                    <p>Your saved problems, notes, and revision progress.</p>
                </div>
            </header>
            <div className="collection-toolbar">
                <div className="collection-tabs" aria-label="Filter collection">
                    <button className={filter === 'All' ? 'selected' : ''} aria-pressed={filter === 'All'} onClick={() => setFilter('All')}>All saved <span>{saved.length}</span></button>
                    <button className={filter === 'Notes' ? 'selected' : ''} aria-pressed={filter === 'Notes'} onClick={() => setFilter('Notes')}>With notes <span>{withNotes}</span></button>
                </div>
                <label className="collection-search"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search saved problems" aria-label="Search saved problems" /></label>
            </div>
            {visible.length ? <div className="collection-grid">
                {visible.map(q => <article className="collection-card" key={q.topicId + ':' + q.id}>
                    <div className="collection-card-meta">
                        <Link to={'/topic/' + q.topicId} className="collection-topic">{q.topicName}</Link>
                        <span className={'badge badge-' + (q.difficulty || 'Easy').toLowerCase()}>{q.difficulty || 'Easy'}</span>
                    </div>
                    <h2>{q.leetcodeLink ? <a href={q.leetcodeLink} target="_blank" rel="noopener noreferrer">{q.title} <ExternalLink size={15} /></a> : q.title}</h2>
                    {q.comment?.trim() ? <div className="collection-note"><MessageCircle size={15} /><NoteContent text={q.comment} /></div> :
                        <button className="collection-add-note" onClick={() => editNote(q)}><MessageCircle size={15} /> Add a note</button>}
                    <div className="collection-actions">
                        <button className={q.solved ? 'solved' : ''} onClick={() => onToggleSolved(q.topicId, q.id)} aria-pressed={!!q.solved}><CheckCircle2 size={16} /> {q.solved ? 'Solved' : 'Mark solved'}</button>
                        <button onClick={() => editNote(q)}><MessageCircle size={16} /> {q.comment?.trim() ? 'Edit note' : 'Note'}</button>
                        <button className="remove" onClick={() => onToggleBookmark(q.topicId, q.id)} aria-label={'Remove ' + q.title + ' from collection'} title="Remove from collection"><BookmarkMinus size={17} /></button>
                    </div>
                </article>)}
            </div> : <div className="collection-empty">
                <Bookmark size={28} /><h2>{saved.length ? 'No matching problems' : 'Your collection is empty'}</h2>
                <p>{saved.length ? 'Try another search or filter.' : 'Star problems while studying to save them here.'}</p>
                {saved.length ? <button onClick={() => { setFilter('All'); setSearch(''); }}>Clear filters</button> : <Link to="/" className="btn btn-primary">Explore problems</Link>}
            </div>}
            {editing && <div className="collection-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setEditing(null); }}>
                <section className="collection-dialog" role="dialog" aria-modal="true" aria-label="Edit study note">
                    <div className="collection-dialog-heading"><div><div className="collection-kicker">Study note</div><h2>{editing.title}</h2></div>
                        <button onClick={() => setEditing(null)} aria-label="Close note editor"><X size={20} /></button></div>
                    <NoteEditor value={note} onChange={setNote} />
                    <div className="collection-dialog-actions"><button onClick={() => setEditing(null)}>Cancel</button><button onClick={saveNote}>Save note</button></div>
                </section>
            </div>}
        </div>
    );
};

export default BookmarkPage;
