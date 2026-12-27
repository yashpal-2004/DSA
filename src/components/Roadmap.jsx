import React from 'react';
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
        return { ...step, total, solved, available: !!topic };
    });
    const next = milestones.find(step => step.available && step.solved < step.total);
    return (
        <div className="container planning-page">
            <header>
                <div className="planning-eyebrow">Learning path</div>
                <h1 className="section-title">DSA Roadmap</h1>
                <p>Explore topics in sequence and track each milestone.</p>
            </header>
            {next && <div className="planning-next">
                <div><div className="planning-eyebrow">Next milestone</div><strong>{next.title}</strong></div>
                <button onClick={() => navigate('/topic/' + next.topicId)}>Continue <ArrowRight size={16} /></button>
            </div>}
            {phases.map(phase => {
                const steps = milestones.filter(step => step.phase === phase);
                const completed = steps.filter(step => step.total > 0 && step.solved === step.total).length;
                return <section className="planning-phase" key={phase}>
                    <div className="planning-phase-heading"><h2>Phase {phase}</h2><span>{completed} of {steps.length} complete</span></div>
                    <div className="planning-grid">{steps.map(step => {
                        const percent = step.total ? Math.round(step.solved / step.total * 100) : 0;
                        return <article className="planning-card" key={step.topicId}>
                            <div className="planning-icon">{step.icon}</div>
                            <h3>{step.title}</h3>
                            <div className="planning-progress"><span>{step.solved} / {step.total} solved</span><strong>{percent}%</strong></div>
                            <div className="planning-track"><span style={{ width: percent + '%' }} /></div>
                            <button disabled={!step.available} onClick={() => navigate('/topic/' + step.topicId)}>Open topic <ArrowRight size={15} /></button>
                        </article>;
                    })}</div>
                </section>;
            })}
        </div>
    );
};

export default Roadmap;
