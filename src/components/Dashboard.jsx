import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChartNoAxesCombined, CheckCircle2, Clock } from 'lucide-react';
import './Analytics.css';

const Dashboard = ({ topics }) => {
    const [order, setOrder] = useState('study');
    const cards = useMemo(() => topics.map(topic => {
        const total = topic.questions.length;
        const solved = topic.questions.filter(q => q.solved).length;
        const last = topic.questions.filter(q => q.solved && q.solvedAt)
            .sort((a, b) => new Date(b.solvedAt) - new Date(a.solvedAt))[0];
        return {
            ...topic, total, solved, last,
            percent: total ? Math.round(solved / total * 100) : 0,
            levels: ['Easy', 'Medium', 'Hard'].map(level => {
                const questions = topic.questions.filter(q => q.difficulty === level);
                return { level, total: questions.length, solved: questions.filter(q => q.solved).length };
            })
        };
    }).filter(topic => topic.total > 0), [topics]);
    const ordered = [...cards].sort((a, b) => order === 'high' ? b.percent - a.percent : order === 'low' ? a.percent - b.percent : 0);

    return <section className="analytics-panel" aria-label="Topic analytics">
        <div className="analytics-heading">
            <div><div className="analytics-kicker"><ChartNoAxesCombined size={15} /> Analytics</div>
                <h2>Topic mastery</h2><p>Progress and difficulty breakdown by topic.</p></div>
            <label>Sort by <select value={order} onChange={e => setOrder(e.target.value)}>
                <option value="study">Study order</option><option value="high">Highest progress</option><option value="low">Lowest progress</option>
            </select></label>
        </div>
        <div className="analytics-grid">
            {ordered.map(topic => <Link className="analytics-card" key={topic.id} to={'/topic/' + topic.id}>
                <div className="analytics-card-title"><h3>{topic.topicName}</h3><span className="analytics-open"><ArrowRight size={17} /></span></div>
                <div className="analytics-progress"><span>{topic.solved} / {topic.total} solved</span><strong>{topic.percent}%</strong></div>
                <div className="analytics-track"><span style={{ width: topic.percent + '%' }} /></div>
                <div className="analytics-levels">{topic.levels.map(({ level, solved, total }) => <div key={level}>
                    <span className={'level-' + level.toLowerCase()}>{level}</span><strong>{solved}/{total}</strong>
                </div>)}</div>
                <div className="analytics-last">{topic.last ? <><Clock size={13} /><span title={topic.last.title}>Last: {topic.last.title}</span><time>{new Date(topic.last.solvedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</time></> :
                    <><CheckCircle2 size={13} /><span>No dated solves yet</span></>}</div>
            </Link>)}
        </div>
    </section>;
};

export default Dashboard;
