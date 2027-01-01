import SortDropdown from './SortDropdown';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChartNoAxesCombined, CheckCircle2, Clock, SlidersHorizontal } from 'lucide-react';
import { DEFAULT_THRESHOLD, readThresholds, saveThresholds } from '../utils/roadmapThresholds';
import './Analytics.css';

const TOPIC_TIERS = [
    {
        id: 'basic',
        title: 'Basic',
        salary: '₹4–6 LPA',
        readinessTarget: 70,
        description: 'Core patterns and fundamentals for entry level DSA rounds.',
        companies: [
            { name: 'TCS', pay: '₹4.3 L median', url: 'https://www.weekday.works/post/fresher-salary-tcs-infosys-wipro-accenture' },
            { name: 'Infosys', pay: '₹5 L median', url: 'https://www.weekday.works/post/fresher-salary-tcs-infosys-wipro-accenture' },
            { name: 'Wipro', pay: '₹4.5 L median', url: 'https://www.weekday.works/post/fresher-salary-tcs-infosys-wipro-accenture' }
        ],
        topicIds: ['array', 'string', 'sorting', 'dictionary', 'set', 'tuple', 'matrix', 'two-pointer', 'prefix-sum']
    },
    {
        id: 'intermediate',
        title: 'Intermediate',
        salary: '₹6–12 LPA',
        readinessTarget: 80,
        description: 'Common interview structures and multi-step problem solving.',
        companies: [
            { name: 'Accenture', pay: '₹5.5–9.1 L typical', url: 'https://www.weekday.works/salary/what-salary-does-accenture-pay/software-engineer' },
            { name: 'TCS Digital / Prime', pay: '₹7–9+ L', url: 'https://www.weekday.works/post/fresher-salary-tcs-infosys-wipro-accenture' },
            { name: 'Infosys DSE / SP L1', pay: '₹7–11 L', url: 'https://www.weekday.works/post/fresher-salary-tcs-infosys-wipro-accenture' }
        ],
        topicIds: ['linked-list', 'binary-search', 'sliding-window', 'stacks', 'queues', 'trees', 'recursion', 'greedy', 'bit-manipulation', 'prime-numbers', 'oops']
    },
    {
        id: 'advanced',
        title: 'Advanced',
        salary: '₹12+ LPA',
        readinessTarget: 90,
        description: 'Higher complexity patterns used in advanced DSA interviews.',
        companies: [
            { name: 'Amazon', pay: '₹29.5 L+ reported', url: 'https://www.levels.fyi/companies/amazon/salaries/software-engineer/locations/india' },
            { name: 'Google', pay: '₹42 L L3 total comp', url: 'https://www.levels.fyi/companies/google/salaries/software-engineer/levels/l3/locations/india' },
            { name: 'Microsoft', pay: '₹26.9 L SDE total comp', url: 'https://www.levels.fyi/companies/microsoft/salaries/software-engineer/levels/sde/locations/india' }
        ],
        topicIds: ['backtracking', 'dp', 'trie', 'heaps', 'graph', 'topological-sort', 'shortest-paths']
    }
];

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
        if (order === 'threshold') return a.needed - b.needed || b.percent - a.percent || a.topicName.localeCompare(b.topicName);
        return 0;
    });
    const tierSections = TOPIC_TIERS.map(tier => ({
        ...tier,
        topics: ordered.filter(topic => tier.topicIds.includes(topic.id)),
        questionsTotal: ordered.filter(topic => tier.topicIds.includes(topic.id)).reduce((sum, topic) => sum + topic.total, 0),
        questionsSolved: ordered.filter(topic => tier.topicIds.includes(topic.id)).reduce((sum, topic) => sum + topic.solved, 0),
        questionsLeft: ordered.filter(topic => tier.topicIds.includes(topic.id)).reduce((sum, topic) => sum + topic.remaining, 0),
        topicsDone: ordered.filter(topic => tier.topicIds.includes(topic.id) && topic.solved === topic.total).length,
        topicsAtThreshold: ordered.filter(topic => tier.topicIds.includes(topic.id) && topic.complete).length
    }));
    tierSections.forEach(tier => {
        tier.progressPercent = tier.questionsTotal ? Math.round(tier.questionsSolved / tier.questionsTotal * 100) : 0;
        tier.readinessGap = Math.max(0, tier.readinessTarget - tier.progressPercent);
    });

    return <section className="analytics-panel" aria-label="Topic analytics">
        <div className="analytics-heading">
            <div>
                <h2>Topic mastery</h2>
                </div>
            <SortDropdown value={order} onChange={setOrder} includeThreshold />
        </div>
        <div className="mastery-summary" aria-label="Topic threshold summary">
            <div><strong>{completedCount}</strong><span>Threshold reached</span></div>
            <div><strong>{cards.length - completedCount}</strong><span>Topics left</span></div>
            <div><strong>{cards.length}</strong><span>Total topics</span></div>
        </div>
        <div className="topic-tier-list">
            {tierSections.map(tier => <section className={'topic-tier topic-tier-' + tier.id} key={tier.id} aria-labelledby={'topic-tier-' + tier.id}>
                <header className="topic-tier-heading">
                    <div className="topic-tier-title">
                        <h3 id={'topic-tier-' + tier.id}>{tier.title}</h3>
                        <span className="topic-tier-salary">{tier.salary}</span>
                        <span className="topic-tier-progress-chip">{tier.progressPercent}% complete</span>
                        <span className={`topic-tier-readiness-chip ${tier.readinessGap > 0 ? 'is-pending' : 'is-reached'}`}>
                            Readiness target {tier.readinessTarget}%{tier.readinessGap > 0 ? ` · ${tier.readinessGap}% to go` : ' · reached'}
                        </span>
                    </div>
                    <p>{tier.description}</p>
                </header>
                <div className="topic-tier-overview-row" aria-label={`${tier.title} progress and company examples`}>
                    <div className="topic-tier-stat"><span>Total topics</span><strong>{tier.topics.length}</strong></div>
                    <div className="topic-tier-stat"><span>Done topics</span><strong>{tier.topicsDone}</strong></div>
                    <div className="topic-tier-stat"><span>Topics left</span><strong>{tier.topics.length - tier.topicsDone}</strong></div>
                    <div className="topic-tier-stat"><span>Threshold reached</span><strong>{tier.topicsAtThreshold}</strong></div>
                    <div className="topic-tier-stat"><span>Total questions</span><strong>{tier.questionsTotal}</strong></div>
                    <div className="topic-tier-stat"><span>Questions solved</span><strong>{tier.questionsSolved}</strong></div>
                    <div className="topic-tier-stat"><span>Questions left</span><strong>{tier.questionsLeft}</strong></div>
                    <div className="topic-tier-company-group">
                        <span className="topic-tier-companies-label">Company examples</span>
                        <div className="topic-tier-company-list">
                            {tier.companies.map(company => <a key={company.name} href={company.url} target="_blank" rel="noreferrer" title={`${company.name}: ${company.pay}`}>
                                <strong>{company.name}</strong><small>{company.pay}</small>
                            </a>)}
                        </div>
                    </div>
                </div>
                <div className="analytics-grid">
            {tier.topics.map(topic => <article className={'analytics-card ' + (topic.complete ? 'mastery-complete' : 'mastery-progress')}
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
            </section>)}
        </div>
    </section>;
};

export default Dashboard;
