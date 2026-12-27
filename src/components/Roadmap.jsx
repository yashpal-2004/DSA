import { DEFAULT_THRESHOLD, readThresholds, saveThresholds } from '../utils/roadmapThresholds';
import React, { useEffect, useState } from 'react';
import './Planning.css';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
    Flag,
    ChevronRight,
    Circle,
    CheckCircle2,
    ArrowRight,
    Code2,
    Blocks,
    Layers,
    Zap,
    Milestone,
    Target
} from 'lucide-react';

const Roadmap = ({ topics }) => {
    const navigate = useNavigate();
    const [thresholds, setThresholds] = useState(readThresholds);
    const [expandedThreshold, setExpandedThreshold] = useState(null);
    useEffect(() => {
        saveThresholds(thresholds);
    }, [thresholds]);
    const updateThreshold = (id, value) => {
        const threshold = Math.max(1, Math.min(100, Math.round(Number(value))));
        if (Number.isFinite(threshold)) setThresholds(previous => ({ ...previous, [id]: threshold }));
    };

    const roadmapData = [
        {
            phase: 1,
            title: "Array Foundations",
            topicId: "array",
            icon: <Layers size={24} />
        },
        {
            phase: 1,
            title: "String Processing",
            topicId: "string",
            icon: <Code2 size={24} />
        },
        {
            phase: 1,
            title: "Sorting & Searching",
            topicId: "sorting",
            icon: <Target size={24} />
        },
        {
            phase: 2,
            title: "Two Pointers Strategy",
            topicId: "two-pointer",
            icon: <ChevronRight size={24} />
        },
        {
            phase: 2,
            title: "Sliding Window",
            topicId: "sliding-window",
            icon: <Zap size={24} />
        },
        {
            phase: 2,
            title: "Prefix Sum Patterns",
            topicId: "prefix-sum",
            icon: <Blocks size={24} />
        },
        {
            phase: 3,
            title: "Linked Lists",
            topicId: "linked-list",
            icon: <Blocks size={24} />
        },
        {
            phase: 3,
            title: "Grid & Matrix Logic",
            topicId: "matrix",
            icon: <Layers size={21} />
        },
        {
            phase: 3,
            title: "Coordinate Mapping",
            topicId: "tuple",
            icon: <Circle size={20} />
        },
        {
            phase: 4,
            title: "Mapping & Uniqueness",
            topicId: "dictionary",
            icon: <Code2 size={24} />
        },
        {
            phase: 4,
            title: "Unique Collections",
            topicId: "set",
            icon: <Circle size={24} />
        },
        {
            phase: 5,
            title: "Recursive Thinking",
            topicId: "recursion",
            icon: <ArrowRight size={24} />
        },
        {
            phase: 5,
            title: "Backtracking Power",
            topicId: "backtracking",
            icon: <Milestone size={24} />
        },
        {
            phase: 6,
            title: "Tree Architectures",
            topicId: "trees",
            icon: <Flag size={24} />
        },
        {
            phase: 6,
            title: "Greedy Strategy",
            topicId: "greedy",
            icon: <Target size={24} />
        },
        {
            phase: 7,
            title: "Mathematical Foundations",
            topicId: "prime-numbers",
            icon: <Zap size={24} />
        },
        {
            phase: 7,
            title: "System Design (OOPS)",
            topicId: "oops",
            icon: <Blocks size={24} />
        },
        {
            phase: 8,
            title: "Dynamic Programming",
            topicId: "dp",
            icon: <Flag size={32} />
        }
    ];

    const phases = [...new Set(roadmapData.map(step => step.phase))];
    const milestones = roadmapData.map(step => {
        const topic = topics.find(item => item.id === step.topicId);
        const total = topic?.questions.length || 0;
        const solved = topic?.questions.filter(question => question.solved).length || 0;
        const threshold = thresholds[step.topicId] ?? DEFAULT_THRESHOLD;
        const required = Math.ceil(total * threshold / 100);
        const levels = ['Easy', 'Medium', 'Hard'].map(level => {
            const questions = topic?.questions.filter(q => q.difficulty === level) || [];
            return { level, total: questions.length, solved: questions.filter(q => q.solved).length };
        });
        return { ...step, total, solved, threshold, required, levels, complete: total > 0 && solved >= required, available: !!topic };
    });
    const next = milestones.find(step => step.available && !step.complete);
    return (
        <div className="container planning-page">
            <header>
                <div className="planning-eyebrow">Learning path</div>
                <h1 className="section-title">DSA Roadmap</h1>
                <p>Set a completion threshold for each topic. The next milestone updates as you reach your goals.</p>
            </header>
            {next && <div className="planning-next">
                <div><div className="planning-eyebrow">Next milestone</div><strong>{next.title}</strong></div>
                <button onClick={() => navigate('/topic/' + next.topicId)}>Continue <ArrowRight size={16} /></button>
            </div>}
            {!next && milestones.every(step => !step.available || step.complete) &&
                <div className="planning-next"><strong>All available milestones complete</strong><CheckCircle2 size={20} /></div>}
            {phases.map(phase => {
                const steps = milestones.filter(step => step.phase === phase);
                const completed = steps.filter(step => step.complete).length;
                const total = steps.reduce((sum, step) => sum + step.total, 0);
                const solved = steps.reduce((sum, step) => sum + step.solved, 0);
                const needed = steps.reduce((sum, step) => sum + Math.max(0, step.required - step.solved), 0);
                return <section className="planning-phase" key={phase}>
                    <div className="planning-phase-heading"><h2>Phase {phase}</h2><span>{completed} of {steps.length} complete</span></div>
                    <div className="roadmap-phase-stats">
                        <div className="roadmap-phase-metrics">
                            <span><strong>{solved}/{total}</strong> solved</span>
                            <span><strong>{total - solved}</strong> remaining</span>
                            <span><strong>{needed}</strong> needed for thresholds</span>
                            <span><strong>{completed}/{steps.length}</strong> topics complete</span>
                        </div>
                        <div className="planning-track"><span style={{ width: (total ? solved / total * 100 : 0) + '%' }} /></div>
                        <div className="roadmap-levels">{['Easy', 'Medium', 'Hard'].map(level => {
                            const entries = steps.map(step => step.levels.find(item => item.level === level));
                            return <span key={level} className={level.toLowerCase()}>{level} <strong>
                                {entries.reduce((sum, item) => sum + item.solved, 0)}/{entries.reduce((sum, item) => sum + item.total, 0)}
                            </strong></span>;
                        })}</div>
                    </div>
                    <div className="planning-grid">{steps.map(step => {
                        const percent = step.total ? Math.round(step.solved / step.total * 100) : 0;
                        return <article className={'planning-card roadmap-card' + (step.complete ? ' roadmap-complete' : '')} key={step.topicId}>
                            <button type="button" className="planning-icon roadmap-settings-trigger"
                                aria-label={`Edit completion threshold for ${step.title}`}
                                aria-expanded={expandedThreshold === step.topicId}
                                aria-controls={'threshold-panel-' + step.topicId}
                                title="Edit completion threshold"
                                onClick={() => setExpandedThreshold(open => open === step.topicId ? null : step.topicId)}>
                                {step.icon}
                            </button>
                            <h3>{step.title}</h3>
                            <div className="planning-progress"><span>{step.solved} / {step.total} solved</span><strong>{percent}%</strong></div>
                            <div className="planning-track"><span style={{ width: percent + '%' }} /></div>
                            <div className="roadmap-threshold" id={'threshold-panel-' + step.topicId}
                                hidden={expandedThreshold !== step.topicId}>
                                <label htmlFor={'threshold-' + step.topicId}>Completion threshold <strong>{step.threshold}%</strong></label>
                                <input id={'threshold-' + step.topicId} type="range" min="1" max="100" step="1"
                                    value={step.threshold} onChange={event => updateThreshold(step.topicId, event.target.value)} />
                                <div className="roadmap-threshold-meta">
                                    <span>{step.total ? `${step.required} of ${step.total} required` : 'No questions available'}</span>
                                    <button type="button" className="roadmap-reset" disabled={step.threshold === DEFAULT_THRESHOLD}
                                        onClick={() => updateThreshold(step.topicId, DEFAULT_THRESHOLD)}>Reset</button>
                                </div>
                            </div>
                            <div className="roadmap-levels">{step.levels.map(({ level, solved, total }) =>
                                <span key={level} className={level.toLowerCase()}>{level} <strong>{solved}/{total}</strong></span>
                            )}</div>
                            {!step.complete && step.available && <div className="roadmap-needed">
                                {Math.max(0, step.required - step.solved)} more to reach {step.threshold}%
                            </div>}
                            <div className="roadmap-status">{step.complete
                                ? <><CheckCircle2 size={15} /> Complete</>
                                : step.available ? 'In progress' : 'Unavailable'}</div>
                            <button disabled={!step.available} onClick={() => navigate('/topic/' + step.topicId)}>Open topic <ArrowRight size={15} /></button>
                        </article>;
                    })}</div>
                </section>;
            })}
        </div>
    );
};

export default Roadmap;
