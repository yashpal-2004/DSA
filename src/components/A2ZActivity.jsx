import { getStudyDateKey, localDateKey as keyOf } from '../utils/studyDay';
import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Code2, ExternalLink, PlayCircle } from 'lucide-react';
import { videosData } from '../data/a2zData';
import { getLeetCodeNumber } from '../data/a2zLeetcodeMap';
import { useQuestionHistory } from './QuestionHistoryContext';
import { getUniqueQuestions } from '../utils/questionIdentity';
import './ActivityTracker.css';

const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function A2ZActivity({ submissions, lcSolvedMap = {}, topics = [], initialYear }) {
    const { questionHistory } = useQuestionHistory();
    const today = new Date();
    const studyToday = new Date(getStudyDateKey(today) + 'T12:00:00');
    const [year, setYear] = useState(() => Number.isInteger(initialYear) && initialYear >= 1970 && initialYear <= 2200 ? initialYear : studyToday.getFullYear());
    const records = useMemo(() => {
        const seen = new Set();
        return submissions
            .filter(s => s.videoId && s.timestamp && Number.isFinite(new Date(s.timestamp).getTime()))
            .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
            .filter(s => {
                const id = String(s.videoId);
                if (seen.has(id)) return false;
                seen.add(id);
                return true;
            })
            .map(s => ({ ...s, date: getStudyDateKey(s.timestamp) }));
    }, [submissions]);
    const selected = records.filter(s => s.date.startsWith(year + '-'));
    const days = new Map();
    selected.forEach(s => { if (!days.has(s.date)) days.set(s.date, []); days.get(s.date).push(s); });
    const a2zLeetCodeVideos = useMemo(() => new Map(videosData.flatMap(video => {
        const mapping = getLeetCodeNumber(video.title);
        const id = mapping?.num?.match(/\d+/)?.[0];
        return id ? [[String(id), { video, url: mapping.slug ? `https://leetcode.com/problems/${mapping.slug}/` : null }]] : [];
    })), []);
    const questionEventsByDay = useMemo(() => {
        const events = new Map();
        const seenIds = new Set();
        const addEvent = event => {
            const id = String(event.id);
            if (seenIds.has(id)) return;
            seenIds.add(id);
            if (!events.has(event.date)) events.set(event.date, []);
            events.get(event.date).push(event);
        };
        questionHistory.forEach(event => {
            if (!a2zLeetCodeVideos.has(String(event.id)) || !event.date) return;
            addEvent({ ...event, source: 'main' });
        });
        getUniqueQuestions(topics).forEach(question => {
            const id = String(question.id);
            const timestamp = question.firstSolvedAt || question.solvedAt;
            if (!a2zLeetCodeVideos.has(id) || !timestamp) return;
            const date = /^\d{4}-\d{2}-\d{2}$/.test(String(timestamp)) ? String(timestamp) : getStudyDateKey(timestamp);
            if (!date) return;
            addEvent({
                identity: `leetcode:${id}`,
                id,
                date,
                question,
                source: 'sheet'
            });
        });
        Object.entries(lcSolvedMap).forEach(([videoId, value]) => {
            const video = videosData.find(item => String(item.id) === String(videoId));
            const mapping = getLeetCodeNumber(video?.title || '');
            const id = mapping?.num?.match(/\d+/)?.[0];
            const timestamp = value && typeof value === 'object' ? value.firstSolvedAt || value.solvedAt : null;
            if (!id || !timestamp || !a2zLeetCodeVideos.has(String(id))) return;
            const date = getStudyDateKey(timestamp);
            if (!date) return;
            const existing = questionHistory.find(event => String(event.id) === String(id));
            addEvent({
                identity: `leetcode:${id}`,
                id: String(id),
                date,
                question: existing?.question || { id: String(id), title: a2zLeetCodeVideos.get(String(id)).video.title },
                source: 'a2z'
            });
        });
        return events;
    }, [questionHistory, a2zLeetCodeVideos, lcSolvedMap, topics]);
    const questionCountsByDay = useMemo(() => new Map(
        [...questionEventsByDay].map(([date, events]) => [date, events.length])
    ), [questionEventsByDay]);
    const years = [...records.map(s => Number(s.date.slice(0,4))), ...[...questionCountsByDay.keys()].map(key => Number(key.slice(0,4)))];
    const min = Math.min(studyToday.getFullYear(), ...years);
    const max = Math.max(studyToday.getFullYear(), ...years);
    const questionsSolvedThisYear = [...questionCountsByDay.entries()]
        .filter(([date]) => date.startsWith(year + '-'))
        .reduce((sum, [, count]) => sum + count, 0);
    const active = date => days.has(keyOf(date));
    const shift = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate()+n, 12);
    const start = new Date(year,0,1,12), end = new Date(year+1,0,1,12);
    let streak=0, expected=0, maxStreak=0, expectedMax=0;
    for (let d=start; d<end; d=shift(d,1)) {
        const hit=active(d);
        const gap=!hit && d>start && shift(d,1)<end && active(shift(d,-1)) && active(shift(d,1));
        streak=hit ? streak+1 : 0;
        expected=hit || gap ? expected+1 : 0;
        maxStreak=Math.max(maxStreak,streak); expectedMax=Math.max(expectedMax,expected);
    }
    let cursor=year === studyToday.getFullYear() ? studyToday : shift(end,-1);
    if (!active(cursor)) cursor=shift(cursor,-1);
    let current=0;
    while(cursor>=start && cursor<end && active(cursor)) { current++; cursor=shift(cursor,-1); }
    const monthGroups = months.map((name, index) => {
        const dateKeys = new Set([
            ...[...days.keys()].filter(key => key.startsWith(year + '-') && Number(key.slice(5,7)) === index + 1),
            ...[...questionCountsByDay.keys()].filter(key => key.startsWith(year + '-') && Number(key.slice(5,7)) === index + 1)
        ]);
        return { name, index, dates: [...dateKeys].sort((a, b) => b.localeCompare(a)) };
    }).filter(month => month.dates.length).reverse();
    return <>
        <section className="glass-card activity-heatmap">
            <div className="activity-year-toolbar">
                <strong>{selected.length} videos completed · {questionsSolvedThisYear} A2Z LeetCode questions solved in {year}</strong>
                <div className="activity-year-controls">
                    <button disabled={year<=min} onClick={() => setYear(y=>y-1)} aria-label="Previous year"><ChevronLeft size={18}/></button>
                    <strong>{year}</strong>
                    <button disabled={year>=max} onClick={() => setYear(y=>y+1)} aria-label="Next year"><ChevronRight size={18}/></button>
                </div>
            </div>
            <p className="a2z-year-stats">Video active days {days.size} · Current streak {current} · Max streak {maxStreak} · Expected max {expectedMax}</p>
            <div className="activity-calendar-scroll">
                <div className="activity-calendar">{months.map((name, m) => {
                    const first=new Date(year,m,1).getDay(), count=new Date(year,m+1,0).getDate();
                    return <div className="activity-calendar-month" key={name}>
                        <div className="activity-calendar-cells" style={{'--weeks':Math.ceil((first+count)/7)}}>
                            {Array.from({length:first},(_,i)=><span key={'b'+i}/>)}
                            {Array.from({length:count},(_,i)=>{
                                const key=keyOf(new Date(year,m,i+1));
                                const n=days.get(key)?.length || 0;
                                const questionCount=questionCountsByDay.get(key) || 0;
                                const d=new Date(year,m,i+1,12);
                                const gap=!n && days.has(keyOf(shift(d,-1))) && days.has(keyOf(shift(d,1)));
                                return <span key={key} className="a2z-heatmap-day" title={`${key}: ${n} videos${questionCount ? ` · ${questionCount} A2Z LeetCode question${questionCount === 1 ? '' : 's'} solved` : ''}`} style={{background:gap?'#fca5a5':n>5?'#216e39':n>2?'#30a14e':n?'#9be9a8':'#ebedf0'}}>
                                    {questionCount > 0 && <b className="a2z-heatmap-question-count">{questionCount}</b>}
                                </span>;
                            })}
                        </div><span>{name}</span>
                    </div>;
                })}</div>
            </div>
            <div className="a2z-calendar-legend">Less {['#ebedf0','#9be9a8','#40c463','#30a14e','#216e39'].map(c=><i key={c} style={{background:c}}/>)} More <span className="a2z-question-legend"><b>3</b> A2Z LeetCode questions solved</span></div>
        </section>
        <div className="activity-year-toolbar"><div><span className="activity-year-eyebrow">Activity history</span><h2>Monthly timeline</h2></div><strong>{year}</strong></div>
        <div className="activity-month-grid">
            {!monthGroups.length && <p>No activity in {year}.</p>}
            {monthGroups.map(month=><section className="activity-month" key={month.name}>
                <div className="activity-month-heading"><h2>{month.name} {year}</h2><span>{month.dates.reduce((n, date) => n + (days.get(date)?.length || 0), 0)} videos · {month.dates.reduce((n, date) => n + (questionCountsByDay.get(date) || 0), 0)} LC questions</span></div>
                {month.dates.map(date=><div className="activity-day" key={date}>
                    <div className="activity-day-heading"><strong>{new Date(date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</strong>
                        {!!questionCountsByDay.get(date) && <span className="a2z-timeline-question-count">{questionCountsByDay.get(date)} LC question{questionCountsByDay.get(date) === 1 ? '' : 's'} solved</span>}
                    </div>
                    {!!days.get(date)?.length && <div className="a2z-timeline-videos">{days.get(date).map((video,i)=><a key={i} href={'https://www.youtube.com/watch?v='+encodeURIComponent(video.videoId)} target="_blank" rel="noopener noreferrer"><PlayCircle size={16}/>{video.title}</a>)}</div>}
                    {!!questionEventsByDay.get(date)?.length && <div className="a2z-timeline-questions">{questionEventsByDay.get(date).map(event => {
                        const questionUrl = event.question.leetcodeLink || a2zLeetCodeVideos.get(String(event.id))?.url;
                        return <a key={event.identity} href={questionUrl} target="_blank" rel="noopener noreferrer"><Code2 size={16}/><span>LC #{event.id} · {event.question.title}</span><ExternalLink size={13}/></a>;
                    })}</div>}
                </div>)}
            </section>)}
        </div>
    </>;
}
