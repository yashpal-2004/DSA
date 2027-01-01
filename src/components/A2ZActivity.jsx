import { getStudyDateKey, localDateKey as keyOf } from '../utils/studyDay';
import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, PlayCircle } from 'lucide-react';
import './ActivityTracker.css';

const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function A2ZActivity({ submissions, initialYear }) {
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
    const years = records.map(s => Number(s.date.slice(0,4)));
    const min = Math.min(studyToday.getFullYear(), ...years);
    const max = Math.max(studyToday.getFullYear(), ...years);
    const selected = records.filter(s => s.date.startsWith(year + '-'));
    const days = new Map();
    selected.forEach(s => { if (!days.has(s.date)) days.set(s.date, []); days.get(s.date).push(s); });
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
    const monthGroups = months.map((name, index) => ({
        name, index, dates: [...days.entries()].filter(([key]) => Number(key.slice(5,7)) === index+1)
            .sort(([a],[b]) => b.localeCompare(a))
    })).filter(m => m.dates.length).reverse();
    return <>
        <section className="glass-card activity-heatmap">
            <div className="activity-year-toolbar">
                <strong>{selected.length} videos completed in {year}</strong>
                <div className="activity-year-controls">
                    <button disabled={year<=min} onClick={() => setYear(y=>y-1)} aria-label="Previous year"><ChevronLeft size={18}/></button>
                    <strong>{year}</strong>
                    <button disabled={year>=max} onClick={() => setYear(y=>y+1)} aria-label="Next year"><ChevronRight size={18}/></button>
                </div>
            </div>
            <p className="a2z-year-stats">Active days {days.size} · Current streak {current} · Max streak {maxStreak} · Expected max {expectedMax}</p>
            <div className="activity-calendar-scroll">
                <div className="activity-calendar">{months.map((name, m) => {
                    const first=new Date(year,m,1).getDay(), count=new Date(year,m+1,0).getDate();
                    return <div className="activity-calendar-month" key={name}>
                        <div className="activity-calendar-cells" style={{'--weeks':Math.ceil((first+count)/7)}}>
                            {Array.from({length:first},(_,i)=><span key={'b'+i}/>)}
                            {Array.from({length:count},(_,i)=>{
                                const key=keyOf(new Date(year,m,i+1));
                                const n=days.get(key)?.length || 0;
                                const d=new Date(year,m,i+1,12);
                                const gap=!n && days.has(keyOf(shift(d,-1))) && days.has(keyOf(shift(d,1)));
                                return <span key={key} title={key+': '+n+' videos'} style={{background:gap?'#fca5a5':n>5?'#216e39':n>2?'#30a14e':n?'#9be9a8':'#ebedf0'}}/>;
                            })}
                        </div><span>{name}</span>
                    </div>;
                })}</div>
            </div>
            <div className="a2z-calendar-legend">Less {['#ebedf0','#9be9a8','#40c463','#30a14e','#216e39'].map(c=><i key={c} style={{background:c}}/>)} More</div>
        </section>
        <div className="activity-year-toolbar"><div><span className="activity-year-eyebrow">Activity history</span><h2>Monthly timeline</h2></div><strong>{year}</strong></div>
        <div className="activity-month-grid">
            {!monthGroups.length && <p>No video activity in {year}.</p>}
            {monthGroups.map(month=><section className="activity-month" key={month.name}>
                <div className="activity-month-heading"><h2>{month.name} {year}</h2><span>{month.dates.reduce((n,[,items])=>n+items.length,0)} videos</span></div>
                {month.dates.map(([date,items])=><div className="activity-day" key={date}>
                    <div className="activity-day-heading"><strong>{new Date(date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</strong></div>
                    <div className="a2z-timeline-videos">{items.map((video,i)=><a key={i} href={'https://www.youtube.com/watch?v='+encodeURIComponent(video.videoId)} target="_blank" rel="noopener noreferrer"><PlayCircle size={16}/>{video.title}</a>)}</div>
                </div>)}
            </section>)}
        </div>
    </>;
}
