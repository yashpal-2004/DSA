import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Layers, Clock } from 'lucide-react';
import './TopicCard.css';

export default function TopicCard({ topic, customPath }) {
    const total = topic.questions.length;
    const solved = topic.questions.filter(q => q.solved).length;
    const percent = total ? Math.round(solved / total * 100) : 0;
    const last = topic.questions.filter(q => q.solved && q.solvedAt)
        .sort((a, b) => new Date(b.solvedAt) - new Date(a.solvedAt))[0];
    const path = customPath ? customPath + '/' + topic.id : '/topic/' + topic.id;
    return <Link className="topic-summary-card" to={path}>
        <div className="topic-summary-top">
            <span className="topic-summary-icon"><Layers size={17} /></span>
            <ArrowUpRight size={18} className="topic-summary-arrow" />
        </div>
        <h3>{topic.topicName}</h3>
        <div className="topic-summary-progress">
            <span>{solved} / {total} solved</span><strong>{percent}%</strong>
        </div>
        <div className="topic-summary-track" role="progressbar" aria-label="Topic progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: percent + '%' }} />
        </div>
        <div className="topic-summary-levels">
            {['Easy', 'Medium', 'Hard'].map(level => {
                const items = topic.questions.filter(q => q.difficulty === level);
                return <div key={level} className={level.toLowerCase()}>
                    <span>{level}</span><strong>{items.filter(q => q.solved).length}<small>/{items.length}</small></strong>
                </div>;
            })}
        </div>
        {last && <div className="topic-summary-last"><Clock size={13} /><span>Last solved · {last.title}</span></div>}
    </Link>;
}
