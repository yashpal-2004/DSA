import SortDropdown from './SortDropdown';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChartNoAxesCombined, CheckCircle2, Clock, SlidersHorizontal } from 'lucide-react';
import { DEFAULT_THRESHOLD, readThresholds, saveThresholds } from '../utils/roadmapThresholds';
import './Analytics.css';

const Dashboard = ({ topics, onToggleSolved }) => {
    const [order, setOrder] = useState('study');
    const [editing, setEditing] = useState(null);
    const changeThreshold = (id, value) => {
        const updated = { ...readThresholds(), [id]: Number(value) };
        setThresholds(updated);
        saveThresholds(updated);
    };
    const [thresholds, setThresholds] = useState(readThresholds);
    useEffect(() => {
        const refresh = () => setThresholds(readThresholds());
        window.addEventListener('storage', refresh);
        window.addEventListener('roadmap-thresholds-changed', refresh);
        return () => {
            window.removeEventListener('storage', refresh);
            window.removeEventListener('roadmap-thresholds-changed', refresh);
        };
    }, []);

    const cards = useMemo(() => topics.map(topic => {
        const total = topic.questions.length;
        const solved = topic.questions.filter(q => q.solved).length;
        const threshold = thresholds[topic.id] ?? DEFAULT_THRESHOLD;
        const last = topic.questions.filter(q => q.solved && q.solvedAt)
            .sort((a, b) => new Date(b.solvedAt) - new Date(a.solvedAt))[0];
        return {
            ...topic, total, solved, last, threshold, remaining: total - solved,
            needed: Math.max(0, Math.ceil(total * threshold / 100) - solved),
            complete: total > 0 && solved * 100 >= threshold * total,
            percent: total ? Math.round(solved / total * 100) : 0,
            levels: ['Easy', 'Medium', 'Hard'].map(level => {
                const questions = topic.questions.filter(q => q.difficulty === level);
                return { level, total: questions.length, solved: questions.filter(q => q.solved).length };
            })
        };
    }).filter(topic => topic.total > 0), [topics, thresholds]);

    const completedCount = cards.filter(topic => topic.complete).length;
    const ordered = [...cards].sort((a, b) => {
        if (order === 'solved') return b.solved - a.solved || b.percent - a.percent || a.topicName.localeCompare(b.topicName);
        if (order === 'remaining') return b.remaining - a.remaining || a.topicName.localeCompare(b.topicName);
        if (order === 'high') return b.percent - a.percent || b.solved - a.solved;
        if (order === 'low') return a.percent - b.percent || b.remaining - a.remaining;
        return 0;
    });

    return <section className="analytics-panel" aria-label="Topic analytics">
        <div className="analytics-heading">
            <div><div className="analytics-kicker"><ChartNoAxesCombined size={15} /> Analytics</div>
                <h2>Topic mastery</h2><p>Track solved questions and completion thresholds from the roadmap.</p></div>
            <SortDropdown value={order} onChange={setOrder} />
        </div>
        <div className="mastery-summary" aria-label="Topic threshold summary">
            <div><strong>{completedCount}</strong><span>Threshold reached</span></div>
            <div><strong>{cards.length - completedCount}</strong><span>Topics left</span></div>
            <div><strong>{cards.length}</strong><span>Total topics</span></div>
        </div>
        <div className="analytics-grid">
            {ordered.map(topic => <article className={'analytics-card ' + (topic.complete ? 'mastery-complete' : 'mastery-progress')}
                key={topic.id}>
                <div className="analytics-card-title">
                    <h3><Link to={'/topic/' + topic.id}>{topic.topicName}</Link></h3>
                    <div className="mastery-card-actions">
                        <button type="button" className="analytics-open" title="Edit threshold"
                            aria-label={'Edit threshold for ' + topic.topicName} aria-expanded={editing === topic.id}
                            onClick={() => setEditing(open => open === topic.id ? null : topic.id)}><SlidersHorizontal size={15} /></button>
                        <Link className="analytics-open" to={'/topic/' + topic.id} aria-label={'Open ' + topic.topicName}><ArrowRight size={17} /></Link>
                    </div>
                </div>
                <div className="analytics-progress"><span>{topic.solved} / {topic.total} solved</span><strong>{topic.percent}%</strong></div>
                <div className="analytics-track" role="img" aria-label={`${topic.solved} of ${topic.total} solved, threshold ${topic.threshold}%`}>
                    <span style={{ width: topic.percent + '%' }} />
                    <i style={{ left: topic.threshold + '%' }} />
                </div>
                <div className="mastery-status"><span>{topic.remaining} remaining</span>
                    <strong>{topic.complete ? <><CheckCircle2 size={13} /> Threshold reached</> : 'Below threshold'}</strong>
                </div>
                <div className="mastery-threshold">Threshold {topic.threshold}%</div>
                {editing === topic.id && <div className="mastery-threshold-editor">
                    <label htmlFor={'home-threshold-' + topic.id}>Completion threshold <strong>{topic.threshold}%</strong></label>
                    <input id={'home-threshold-' + topic.id} type="range" min="1" max="100" step="1"
                        value={topic.threshold} onChange={event => changeThreshold(topic.id, event.target.value)} />
                    <button type="button" onClick={() => changeThreshold(topic.id, DEFAULT_THRESHOLD)}>Reset to 75%</button>
                </div>}
                {topic.needed > 0 && <div className="mastery-needed-count">
                    {topic.needed} more question{topic.needed !== 1 ? 's' : ''} to reach threshold
                </div>}
                <div className="analytics-levels">{topic.levels.map(({ level, solved, total }) => <div key={level}>
                    <span className={'level-' + level.toLowerCase()}>{level}</span><strong>{solved}/{total}</strong>
                </div>)}</div>
                <div className="analytics-last">{topic.last ? <><Clock size={13} /><span title={topic.last.title}>Last: {topic.last.title}</span><time>{new Date(topic.last.solvedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</time></> :
                    <><CheckCircle2 size={13} /><span>No dated solves yet</span></>}</div>
            </article>)}
        </div>
    </section>;
};

export default Dashboard;
