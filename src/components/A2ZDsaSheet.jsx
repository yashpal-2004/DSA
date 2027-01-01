import NoteEditor, { NotePreview } from './NoteEditor';
import SortDropdown from './SortDropdown';
import A2ZActivity from './A2ZActivity';
import A2ZVideoPlayer from './A2ZVideoPlayer';
import LaterButton from './LaterButton';
import './A2ZBadges.css';
import StudyLoader from './StudyLoader';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'framer-motion';
const Motion = motion;
import { 
    Target, Trophy, Search, Play, CheckCircle, 
    ExternalLink, RotateCcw, Award, Calendar, List, History, ChevronDown,
    Sparkles, Film, ArrowLeft, Check, Flame,
    ArrowRight, Bookmark, MessageCircle, Clock, Zap, Cpu, Crown, Footprints, Medal, CalendarCheck, CircleGauge, Mountain, CircuitBoard, Gem, ListChecks, Network, Eye, EyeOff
} from 'lucide-react';
import { videosData } from '../data/a2zData';
import { useLocation } from 'react-router-dom';
import { getLeetCodeIds, getLeetCodeNumber } from '../data/a2zLeetcodeMap';
import { TOPIC_TIERS } from '../data/topicTiers';
import { SEVENTY_FIVE_DAY_SECTIONS } from '../data/seventyFiveDaySheet';
import { getUniqueQuestions } from '../utils/questionIdentity';

// ---- Firebase Configuration for A2Z DSA ----
const a2zFirebaseConfig = {
    apiKey: "AIzaSyBQF_MD3goWyEdF-CLKbIS6yStN9yD_ypg",
    authDomain: "dsa-450-4fa5e.firebaseapp.com",
    projectId: "dsa-450-4fa5e",
    storageBucket: "dsa-450-4fa5e.firebasestorage.app",
    messagingSenderId: "363783581030",
    appId: "1:363783581030:web:4b354091054db1c151eca7",
    measurementId: "G-5E57MSK5ZL"
};

// Initialize secondary Firebase app to target original A2Z DSA database
const a2zApp = getApps().find(app => app.name === 'a2z_dsa') 
    || initializeApp(a2zFirebaseConfig, 'a2z_dsa');
const a2zDb = getFirestore(a2zApp);

const userId = 'shared_global_user';

// ---- Helper Functions ----
function getCategory(title) {
    const t = title.toLowerCase();
    if (t.includes('recursion') || t.includes('re ')) return 'Recursion';
    if (t.includes('hashing') || t.includes('maps')) return 'Hashing';
    if (t.includes('sorting') || t.includes('sort ')) return 'Sorting';
    if (t.includes('linkedlist') || t.includes('ll') || t.includes('dll') || t.includes('linked list')) return 'Linked List';
    if (t.includes('stack') || t.includes('queue') || t.includes('parenthes') || t.includes('postfix') || t.includes('infix')) return 'Stack & Queue';
    if (t.includes('tree') || t.includes('bst') || t.includes('preorder') || t.includes('inorder') || t.includes('postorder')) return 'Trees & BST';
    if (t.includes('graph') || t.includes('bfs') || t.includes('dfs') || t.includes('dijkstra') || t.includes('kruskal') || t.includes('topological') || t.includes('provinces') || t.includes('islands') || t.includes('word ladder') || t.includes('safe states')) return 'Graphs';
    if (t.includes('dp ') || t.includes('dynamic programming') || t.includes('knapsack') || t.includes('lcs') || t.includes('subsequence') || t.includes('stairs') || t.includes('frog jump') || t.includes('house robber') || t.includes("ninja's training") || t.includes('grid') || t.includes('triangle') || t.includes('edit distance') || t.includes('stock') || t.includes('lis') || t.includes('mcm') || t.includes('stick') || t.includes('balloon') || t.includes('rectangle')) return 'Dynamic Programming';
    if (t.includes('sliding window') || t.includes('2 pointers') || t.includes('pointers') || t.includes('nice subarrays') || t.includes('substring')) return 'Sliding Window';
    if (t.includes('greedy') || t.includes('cookies') || t.includes('lemonade') || t.includes('jump game') || t.includes('sjf') || t.includes('sequencing') || t.includes('meeting') || t.includes('platforms') || t.includes('candy')) return 'Greedy';
    if (t.includes('maths') || t.includes('prime') || t.includes('divisors') || t.includes('sieve') || t.includes('exponentiation')) return 'Maths';
    if (t.includes('array') || t.includes('matrix') || t.includes('subarray')) return 'Arrays';
    return 'Basics & STL';
}

function formatDuration(seconds) {
    if (!seconds || seconds <= 0) return '0:00';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
        return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatDurationSummary(seconds) {
    if (!seconds || seconds <= 0) return '0h 00m';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${hrs}h ${mins.toString().padStart(2, '0')}m`;
}

// Prepare video items statically
const processedVideos = videosData.map((v, index) => ({
    ...v,
    index: index + 1,
    category: getCategory(v.title),
    leetcode: getLeetCodeNumber(v.title)
}));

const normalizeQuestionWords = value => value
    .toLowerCase()
    .replace(/\b(ll|linked list)\b/g, ' linkedlist ')
    .replace(/\bbt\b/g, ' binarytree ')
    .replace(/\bbst\b/g, ' binarysearchtree ')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter(word => word && !['the', 'a', 'an', 'in', 'on', 'of', 'with', 'from', 'to', 'for', 'and', 'or', 'given', 'problem', 'problems'].includes(word))
    .map(word => ({ '2': 'two', '0': 'zero', '1': 'one' }[word] || (word.length > 4 && word.endsWith('s') ? word.slice(0, -1) : word)));

function findA2ZVideoForQuestion(questionTitle) {
    const queryWords = [...new Set(normalizeQuestionWords(questionTitle))];
    if (!queryWords.length) return null;
    const ranked = processedVideos.map(video => {
        const normalizedTitle = video.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ');
        const titleWords = new Set(normalizeQuestionWords(video.title));
        const query = questionTitle.toLowerCase();
        if (query.includes('xor') && !titleWords.has('xor')) return null;
        if (query.includes('median') && !titleWords.has('median')) return null;
        if (query.includes('largest') && !titleWords.has('largest')) return null;
        if (query.includes('smallest') && !titleWords.has('smallest')) return null;
        if (query.includes('iii') && !normalizedTitle.includes('iii')) return null;
        if (query.includes('sliding window maximum') && !(titleWords.has('sliding') && titleWords.has('maximum'))) return null;
        if (query.includes('palindrome partitioning') && !query.includes('ii') && normalizedTitle.includes('partitioning ii')) return null;
        const matchedWords = queryWords.filter(word => titleWords.has(word));
        return { video, score: matchedWords.length / queryWords.length, matched: matchedWords.length };
    }).filter(match => match && match.matched >= Math.min(2, queryWords.length) && match.score >= 0.72)
      .sort((a, b) => b.score - a.score || b.matched - a.matched);
    return ranked[0]?.video || null;
}

const storedLcIsSolved = value => typeof value === 'object' && value !== null ? Boolean(value.solved) : Boolean(value);

function findMainSheetQuestionForVideo(topics, item, video) {
    const ids = (video.leetcode?.num || '').match(/\d+/g) || [];
    const slug = video.leetcode?.slug;
    const candidates = getUniqueQuestions(topics).filter(question => {
        const questionSlug = (question.leetcodeLink || question.url || '').match(/\/problems\/([^/]+)/i)?.[1]?.toLowerCase();
        return ids.includes(String(question.id)) || (slug && questionSlug === slug.toLowerCase());
    });
    if (!candidates.length) return null;
    if (candidates.length === 1) return candidates[0];
    const titleWords = new Set(normalizeQuestionWords(item?.title || video.title));
    return candidates.map(question => {
        const words = normalizeQuestionWords(question.title);
        return { question, score: words.filter(word => titleWords.has(word)).length / Math.max(words.length, titleWords.size) };
    }).sort((a, b) => b.score - a.score)[0]?.question || candidates[0];
}

function isVideoLeetCodeSolved(topics, solvedMap, video) {
    if (!video.leetcode) return false;
    const ids = getLeetCodeIds(video.title);
    const questions = getUniqueQuestions(topics).filter(question => ids.includes(String(question.id)));
    return questions.length ? questions.every(question => Boolean(question.solved)) : storedLcIsSolved(solvedMap[video.id]);
}

// Achievement badges definitions
const BADGES = [
    { id: 'first_step', title: 'First Step', desc: 'Any progress made', threshold: 0.01, tier: 'bronze', icon: Footprints },
    { id: 'dedicated', title: 'Dedicated', desc: '10% of course time watched', threshold: 10, tier: 'bronze', icon: Medal },
    { id: 'consistent', title: 'Consistent', desc: '25% of course time watched', threshold: 25, tier: 'silver', icon: CalendarCheck },
    { id: 'halfway_hero', title: 'Halfway Hero', desc: '50% of course time watched', threshold: 50, tier: 'gold', icon: CircleGauge },
    { id: 'grinder', title: 'Grinder', desc: '75% of course time watched', threshold: 75, tier: 'gold', icon: Mountain },
    { id: 'algorithm_pro', title: 'Algorithm Pro', desc: '90% of course time watched', threshold: 90, tier: 'platinum', icon: CircuitBoard },
    { id: 'dsa_master', title: 'DSA Master', desc: 'Full A2Z course completed', threshold: 100, tier: 'diamond', icon: Gem }
];

const CATEGORIES = [
    'All',
    'Basics & STL',
    'Maths',
    'Recursion',
    'Hashing',
    'Sorting',
    'Arrays',
    'Linked List',
    'Sliding Window',
    'Greedy',
    'Stack & Queue',
    'Trees & BST',
    'Graphs',
    'Dynamic Programming'
];

// ---- Circular Progress Ring component ----
const ProgressCircle = ({ pct }) => {
    const radius = 50;
    const strokeWidth = 8;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (pct / 100) * circumference;

    return (
        <div style={{ position: 'relative', width: '120px', height: '120px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid meet" style={{ transform: 'rotate(-90deg)', width: '120px', height: '120px', overflow: 'visible' }}>
                <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="transparent"
                    stroke="rgba(255, 247, 237, .28)"
                    strokeWidth={strokeWidth}
                />
                <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="transparent"
                    stroke="#f1d4ad"
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 0.35s' }}
                />
            </svg>
            <div style={{ position: 'absolute', fontSize: '1.4rem', fontWeight: 800, color: '#fff7ed' }}>
                {pct}%
            </div>
        </div>
    );
};

// Module-level cache to eliminate network load latency when switching tabs
let cachedCompletedMap = null;
let cachedLcSolvedMap = null;
let cachedSubmissionsList = null;
let cachedAnnotations = null;

// ---- A2Z DSA Tracker Page ----
const A2ZDsaSheet = ({ topics = [], onToggleSolved, onImportSolvedQuestions, onToggleBookmark, onSaveComment }) => {
    const location = useLocation();
    const [completedMap, setCompletedMap] = useState(cachedCompletedMap || {});
    const [lcSolvedMap, setLcSolvedMap] = useState(cachedLcSolvedMap || {});
    const [submissionsList, setSubmissionsList] = useState(cachedSubmissionsList || []);
    const [loading, setLoading] = useState(!cachedCompletedMap);
    
    const [activeTab, setActiveTab] = useState(() => new URLSearchParams(window.location.search).get('view') === 'heatmap' ? 'heatmap' : 'dashboard');
    const [expanded75Sections, setExpanded75Sections] = useState(() => [SEVENTY_FIVE_DAY_SECTIONS[0]?.title].filter(Boolean));
    const [hideNonLeetCode75, setHideNonLeetCode75] = useState(() => {
        try { return localStorage.getItem('a2z-75day-hide-non-leetcode-v1') === 'true'; }
        catch { return false; }
    });
    const [annotations, setAnnotations] = useState(cachedAnnotations || {});
    const [editingNote, setEditingNote] = useState(null);
    const [editing75Note, setEditing75Note] = useState(null);
    const [note75Text, setNote75Text] = useState('');
    const [noteText, setNoteText] = useState('');
    const [annotationError, setAnnotationError] = useState('');
    const lcProgressMigrationDone = useRef(false);
    const annotationRef = useMemo(() => doc(a2zDb, 'users', userId, 'preferences', 'videoNotes'), []);
    const updateAnnotation = (id, patch) => {
        const item = { ...annotations[id], ...patch };
        const next = { ...annotations, [id]: item };
        cachedAnnotations = next;
        setAnnotations(next);
        setAnnotationError('');
        setDoc(annotationRef, { items: { [id]: item } }, { merge: true })
            .catch(() => setAnnotationError('Could not sync your video notes or saved status. Please try again.'));
    };
    useEffect(() => {
        let cancelled = false;
        getDoc(annotationRef).then(snap => {
            if (!cancelled && snap.exists()) {
                const items = snap.data().items || {};
                cachedAnnotations = items;
                setAnnotations(items);
            }
        }).catch(() => {});
        return () => { cancelled = true; };
    }, [annotationRef]);

    const [topicOrder, setTopicOrder] = useState('study');
    const [editingThreshold, setEditingThreshold] = useState(null);
    const [thresholds, setThresholds] = useState(() => {
        try { return JSON.parse(localStorage.getItem('a2z-topic-thresholds-v1') || '{}'); }
        catch { return {}; }
    });
    const updateThreshold = (name, value) => {
        const next = { ...thresholds, [name]: Math.max(1, Math.min(100, Number(value))) };
        setThresholds(next);
        try { localStorage.setItem('a2z-topic-thresholds-v1', JSON.stringify(next)); } catch { /* Storage unavailable */ }
    };
    const [activeCategory, setActiveCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'completed', 'incomplete', 'leetcode-solved', 'leetcode-unsolved'
    const [activeVideo, setActiveVideo] = useState(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    const allFilterOptions = [
        { value: 'all', label: 'All Progress' },
        { value: 'completed', label: 'Completed Only' },
        { value: 'incomplete', label: 'Incomplete Only' },
        { value: 'leetcode-solved', label: 'LeetCode Solved' },
        { value: 'leetcode-unsolved', label: 'LeetCode Unsolved' },
        { value: 'saved', label: 'All saved' },
        { value: 'bookmarked', label: 'Bookmarked' },
        { value: 'later', label: 'Do later' },
        { value: 'notes', label: 'With notes' }
    ];

    const filterOptions = activeTab === 'saved'
        ? allFilterOptions.filter(option => ['saved', 'bookmarked', 'later', 'notes'].includes(option.value))
        : allFilterOptions.filter(option => ['all', 'completed', 'incomplete', 'leetcode-solved', 'leetcode-unsolved'].includes(option.value));

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (!editingNote) return;
        const onKeyDown = event => { if (event.key === 'Escape') setEditingNote(null); };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [editingNote]);

    // Close the player with Escape and prevent the page scrolling behind it.
    useEffect(() => {
        if (!activeVideo) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') setActiveVideo(null);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [activeVideo]);

    // Fetch progress from Firebase
    useEffect(() => {
        const fetchProgress = async () => {
            try {
                const docRef = doc(a2zDb, 'users', userId);
                const snap = await getDoc(docRef);
                if (snap.exists()) {
                    const data = snap.data();
                    const completed = data.completed || {};
                    const lcSolved = data.lcSolved || {};
                    let submissions = data.submissions || [];
                    
                    // Auto-migrate completed items to submissions if submissions log is empty
                    if (submissions.length === 0 && Object.keys(completed).length > 0) {
                        submissions = Object.entries(completed).map(([videoId, timestamp]) => {
                            const video = processedVideos.find(v => v.id === videoId);
                            return {
                                videoId,
                                title: video ? video.title : 'Migrated Video',
                                timestamp: typeof timestamp === 'number' ? timestamp : new Date(timestamp).getTime()
                            };
                        });
                        
                        // Persist the migrated logs to Firebase immediately
                        setDoc(docRef, {
                            completed,
                            lcSolved,
                            submissions,
                            lastUpdated: new Date()
                        }).catch(err => console.error("Auto-migration save failed:", err));
                    }
                    
                    cachedCompletedMap = completed;
                    cachedLcSolvedMap = lcSolved;
                    cachedSubmissionsList = submissions;

                    setCompletedMap(completed);
                    setLcSolvedMap(lcSolved);
                    setSubmissionsList(submissions);
                }
            } catch (err) {
                console.warn("Failed to load progress from Firestore:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchProgress();
    }, []);

    // Import previously tracked A2Z LeetCode completions into the main sheet
    // once every mapped LC ID has a canonical main-sheet question.
    useEffect(() => {
        if (loading || !topics.length || lcProgressMigrationDone.current) return;
        const questionsById = new Map(getUniqueQuestions(topics).map(question => [String(question.id), question]));
        const legacySolvedById = new Map();
        processedVideos.forEach(video => {
            if (!storedLcIsSolved(lcSolvedMap[video.id])) return;
            const saved = lcSolvedMap[video.id];
            const date = typeof saved === 'object' ? saved.firstSolvedAt || saved.solvedAt || null : null;
            getLeetCodeIds(video.title).forEach(id => {
                if (questionsById.has(String(id)) && !legacySolvedById.has(String(id))) legacySolvedById.set(String(id), date);
            });
        });
        const imports = [...legacySolvedById].flatMap(([id, solvedAt]) => {
            const question = questionsById.get(id);
            return question && !question.solved ? [{ topicId: question.topicId, questionId: question.id, solvedAt }] : [];
        });
        if (imports.length) onImportSolvedQuestions?.(imports);

        const nextLcSolved = { ...lcSolvedMap };
        let removedLegacyEntries = false;
        processedVideos.forEach(video => {
            const ids = getLeetCodeIds(video.title);
            if (ids.length && ids.every(id => questionsById.has(String(id))) && Object.hasOwn(nextLcSolved, video.id)) {
                delete nextLcSolved[video.id];
                removedLegacyEntries = true;
            }
        });
        if (removedLegacyEntries) {
            setLcSolvedMap(nextLcSolved);
            saveProgress(completedMap, nextLcSolved, submissionsList);
        }
        lcProgressMigrationDone.current = true;
    }, [loading, topics, lcSolvedMap, completedMap, submissionsList, onImportSolvedQuestions]);

    // Helper to persist changes
    const saveProgress = async (newCompleted, newLc, newSubmissions) => {
        cachedCompletedMap = newCompleted;
        cachedLcSolvedMap = newLc;
        cachedSubmissionsList = newSubmissions;

        try {
            const docRef = doc(a2zDb, 'users', userId);
            await setDoc(docRef, {
                completed: newCompleted,
                lcSolved: newLc,
                submissions: newSubmissions,
                lastUpdated: new Date()
            });
        } catch (err) {
            console.error("Failed to save progress to Firestore:", err);
        }
    };

    // Toggles completed state for a video
    const handleToggleCompleted = (videoId) => {
        const nextCompleted = { ...completedMap };
        const nextSubmissions = [...submissionsList];
        
        if (nextCompleted[videoId]) {
            delete nextCompleted[videoId];
        } else {
            const now = Date.now();
            nextCompleted[videoId] = now;
            // Record check event as a contribution log
            const video = processedVideos.find(v => v.id === videoId);
            nextSubmissions.push({
                videoId,
                title: video ? video.title : 'Unknown Video',
                timestamp: now
            });
        }
        setCompletedMap(nextCompleted);
        setSubmissionsList(nextSubmissions);
        saveProgress(nextCompleted, lcSolvedMap, nextSubmissions);
    };

    // Toggles solved state for a LeetCode problem
    const handleToggleLcSolved = (videoId) => {
        const video = processedVideos.find(item => item.id === videoId);
        const mainQuestions = video ? getUniqueQuestions(topics).filter(question => getLeetCodeIds(video.title).includes(String(question.id))) : [];
        if (mainQuestions.length && onToggleSolved) {
            const markSolved = !mainQuestions.every(question => question.solved);
            mainQuestions.filter(question => Boolean(question.solved) !== markSolved)
                .forEach(question => onToggleSolved(question.topicId, question.id));
            return;
        }
        const nextLc = { ...lcSolvedMap };
        const current = nextLc[videoId];
        const firstSolvedAt = current && typeof current === 'object'
            ? current.firstSolvedAt || current.solvedAt || null
            : null;
        if (storedLcIsSolved(current)) {
            nextLc[videoId] = { solved: false, firstSolvedAt };
        } else {
            const originalSolveDate = firstSolvedAt || new Date().toISOString();
            nextLc[videoId] = { solved: true, firstSolvedAt: originalSolveDate, solvedAt: originalSolveDate };
        }
        setLcSolvedMap(nextLc);
        saveProgress(completedMap, nextLc, submissionsList);
    };

    // Reset progress action
    const handleResetProgress = () => {
        if (window.confirm("Are you sure you want to reset all progress for Striver's A2Z DSA?")) {
            setCompletedMap({});
            setLcSolvedMap({});
            setSubmissionsList([]);
            saveProgress({}, {}, []);
        }
    };

    // Statistics Calculations
    const totalVideos = processedVideos.length;
    const completedVideosCount = Object.keys(completedMap).length;
    const remainingVideosCount = totalVideos - completedVideosCount;

    const { totalDuration, completedDuration } = useMemo(() => {
        let totalDuration = 0, completedDuration = 0;
        for (const video of processedVideos) {
            totalDuration += video.duration || 0;
            if (completedMap[video.id]) completedDuration += video.duration || 0;
        }
        return { totalDuration, completedDuration };
    }, [completedMap]);
    const { totalLcCount, solvedLcCount } = useMemo(() => {
        const videosById = new Map();
        processedVideos.forEach(video => getLeetCodeIds(video.title).forEach(id => {
            const matches = videosById.get(String(id)) || [];
            matches.push(video);
            videosById.set(String(id), matches);
        }));
        const mainQuestionsById = new Map(getUniqueQuestions(topics).map(question => [String(question.id), question]));
        let solved = 0;
        videosById.forEach((videos, id) => {
            const mainQuestion = mainQuestionsById.get(id);
            if (mainQuestion ? mainQuestion.solved : videos.some(video => storedLcIsSolved(lcSolvedMap[video.id]))) solved++;
        });
        return { totalLcCount: videosById.size, solvedLcCount: solved };
    }, [lcSolvedMap, topics]);
    const remainingDuration = totalDuration - completedDuration;
    const remainingLcCount = totalLcCount - solvedLcCount;

    const pct = totalDuration > 0
        ? parseFloat(((completedDuration / totalDuration) * 100).toFixed(2))
        : 0;

    // Motivational Label logic
    const getMotivationalLabel = () => {
        if (pct === 0)        return "Let's get started!";
        if (pct < 10)    return 'First steps taken. Keep it up!';
        if (pct < 20)    return 'Warming up nicely!';
        if (pct < 30)    return 'Great start! You are building momentum.';
        if (pct < 40)    return 'Almost a third done. Solid work!';
        if (pct < 50)    return 'Approaching halfway. Stay consistent!';
        if (pct < 60)    return 'Past halfway! The hard part is behind you.';
        if (pct < 70)    return 'Over 60% done. You are on fire!';
        if (pct < 80)    return 'Three-quarters there. Incredible effort!';
        if (pct < 90)    return 'Almost there. Do not stop now!';
        if (pct < 100)   return 'Final stretch. Finish what you started!';
        return 'Masterclass complete. Legend status!';
    };

    // Categorized video summary counts
    const topicProgress = useMemo(() => {
        const topicMap = new Map();
        const mainQuestionsById = new Map(getUniqueQuestions(topics).map(question => [String(question.id), question]));
        processedVideos.forEach(video => {
            const topic = topicMap.get(video.category) || { name: video.category, total: 0, completed: 0, watchedTime: 0, remainingTime: 0, lcQuestions: new Map() };
            topic.total += 1;
            if (completedMap[video.id]) {
                topic.completed += 1;
                topic.watchedTime += video.duration || 0;
            } else {
                topic.remainingTime += video.duration || 0;
            }
            getLeetCodeIds(video.title).forEach(key => {
                const mainQuestion = mainQuestionsById.get(String(key));
                const solved = mainQuestion ? Boolean(mainQuestion.solved) : storedLcIsSolved(lcSolvedMap[video.id]);
                topic.lcQuestions.set(String(key), solved || !!topic.lcQuestions.get(String(key)));
            });
            topicMap.set(video.category, topic);
        });
        return [...topicMap.values()];
    }, [completedMap, lcSolvedMap, topics]);

    const topicMastery = useMemo(() => {
        const entries = topicProgress.map(topic => {
            const threshold = thresholds[topic.name] ?? 75;
            const required = Math.ceil(topic.total * threshold / 100);
            return { ...topic, threshold, required, needed: Math.max(0, required - topic.completed),
                percent: Math.round(topic.completed / topic.total * 100), complete: topic.completed >= required };
        });
        const ordered = [...entries];
        if (topicOrder === 'solved') ordered.sort((a, b) => b.completed - a.completed);
        if (topicOrder === 'remaining') ordered.sort((a, b) => (b.total - b.completed) - (a.total - a.completed));
        if (topicOrder === 'high') ordered.sort((a, b) => b.percent - a.percent);
        if (topicOrder === 'low') ordered.sort((a, b) => a.percent - b.percent);
        return { ordered, total: entries.length, complete: entries.filter(topic => topic.complete).length };
    }, [topicProgress, thresholds, topicOrder]);

    const a2zTierSections = useMemo(() => TOPIC_TIERS.map(tier => {
        const topics = topicMastery.ordered.filter(topic => tier.a2zCategories.includes(topic.name));
        const videosTotal = topics.reduce((sum, topic) => sum + topic.total, 0);
        const videosCompleted = topics.reduce((sum, topic) => sum + topic.completed, 0);
        const durationCompleted = topics.reduce((sum, topic) => sum + topic.watchedTime, 0);
        const durationLeft = topics.reduce((sum, topic) => sum + topic.remainingTime, 0);
        const lcQuestions = new Map();
        topics.forEach(topic => topic.lcQuestions.forEach((solved, id) => {
            lcQuestions.set(id, !!solved || !!lcQuestions.get(id));
        }));
        const lcSolved = [...lcQuestions.values()].filter(Boolean).length;
        const topicsDone = topics.filter(topic => topic.completed === topic.total).length;
        const progressPercent = videosTotal ? Math.round(videosCompleted / videosTotal * 100) : 0;
        return {
            ...tier,
            topics,
            videosTotal,
            videosCompleted,
            videosLeft: videosTotal - videosCompleted,
            durationTotal: durationCompleted + durationLeft,
            durationCompleted,
            durationLeft,
            topicsDone,
            topicsAtThreshold: topics.filter(topic => topic.complete).length,
            lcTotal: lcQuestions.size,
            lcSolved,
            lcLeft: lcQuestions.size - lcSolved,
            progressPercent,
            readinessGap: Math.max(0, tier.readinessTarget - progressPercent)
        };
    }), [topicMastery.ordered]);

    const categoryCounts = useMemo(() => {
        const counts = { All: totalVideos };
        processedVideos.forEach(v => {
            counts[v.category] = (counts[v.category] || 0) + 1;
        });
        return counts;
    }, [totalVideos]);

    // Filtered Video Selection
    const filteredVideos = useMemo(() => {
        return processedVideos.filter(v => {
            // Category filter
            if (activeCategory !== 'All' && v.category !== activeCategory) return false;

            // Search query filter
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                const titleMatch = v.title.toLowerCase().includes(query);
                const leetcodeMatch = v.leetcode && (v.leetcode.num.toLowerCase().includes(query) || v.leetcode.slug.toLowerCase().includes(query));
                if (!titleMatch && !leetcodeMatch) return false;
            }

            if (statusFilter === 'saved' && !annotations[v.id]?.bookmarked && !annotations[v.id]?.later && !annotations[v.id]?.note?.trim()) return false;
            if (statusFilter === 'bookmarked' && !annotations[v.id]?.bookmarked) return false;
            if (statusFilter === 'later' && !annotations[v.id]?.later) return false;
            if (statusFilter === 'notes' && !annotations[v.id]?.note?.trim()) return false;
            // Status filter
            if (statusFilter === 'completed' && !completedMap[v.id]) return false;
            if (statusFilter === 'incomplete' && completedMap[v.id]) return false;
            const leetcodeSolved = isVideoLeetCodeSolved(topics, lcSolvedMap, v);
            if (statusFilter === 'leetcode-solved' && (!v.leetcode || !leetcodeSolved)) return false;
            if (statusFilter === 'leetcode-unsolved' && (!v.leetcode || leetcodeSolved)) return false;

            return true;
        });
    }, [activeCategory, searchQuery, statusFilter, completedMap, lcSolvedMap, annotations, topics]);

    const seventyFiveDayMatches = useMemo(() => SEVENTY_FIVE_DAY_SECTIONS.map(section => ({
        title: section.title,
        items: section.items.map(item => ({ ...item, video: findA2ZVideoForQuestion(item.title) })).filter(item => item.video)
    })).filter(section => section.items.length), []);
    const seventyFiveMatchedCount = seventyFiveDayMatches.reduce((sum, section) => sum + section.items.length, 0);
    const visible75DayMatches = hideNonLeetCode75
        ? seventyFiveDayMatches.map(section => ({ ...section, items: section.items.filter(item => item.video.leetcode) })).filter(section => section.items.length)
        : seventyFiveDayMatches;
    const visible75DayCount = visible75DayMatches.reduce((sum, section) => sum + section.items.length, 0);
    const seventyFiveProgress = useMemo(() => {
        const items = visible75DayMatches.flatMap(section => section.items);
        const questionDone = items.filter(item => isVideoLeetCodeSolved(topics, lcSolvedMap, item.video)).length;
        const videoIds = new Set(items.map(item => item.video.id));
        const videoDone = [...videoIds].filter(id => completedMap[id]).length;
        return {
            questionsTotal: items.length,
            questionsDone: questionDone,
            videosTotal: videoIds.size,
            videosDone: videoDone
        };
    }, [visible75DayMatches, topics, lcSolvedMap, completedMap]);
    useEffect(() => {
        try { localStorage.setItem('a2z-75day-hide-non-leetcode-v1', String(hideNonLeetCode75)); }
        catch { /* Preference storage may be unavailable in private browsing. */ }
    }, [hideNonLeetCode75]);
    if (loading) {
        return <StudyLoader message="Syncing your A2Z progress" compact />;
    }

    return (
        <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '5rem', minHeight: '100vh', boxSizing: 'border-box' }}>
            {/* Header */}
            <header style={{ marginBottom: '2rem', position: 'relative' }}>
                <div className="a2z-header-badge"><Target size={14} /> Striver's A2Z </div>
                <h1 className="section-title">A2Z DSA Course</h1>
                <p style={{ color: 'var(--text-muted)' }}>Track your course progress and practice by topic.</p>
                <section className="a2z-banner-stats" aria-label="A2Z course statistics">
                    <div className="a2z-banner-progress">
                        <ProgressCircle pct={pct} />
                        <div className="a2z-banner-progress-copy">
                            <span>{getMotivationalLabel()}</span>
                            <small>Course duration completed</small>
                        </div>
                    </div>
                    <div className="a2z-banner-stat-groups">
                        <div className="a2z-banner-stat-group">
                            <h2>Videos</h2>
                            <div><strong>{totalVideos}</strong><span>Total</span></div>
                            <div><strong>{completedVideosCount}</strong><span>Completed</span></div>
                            <div><strong>{remainingVideosCount}</strong><span>Left</span></div>
                        </div>
                        <div className="a2z-banner-stat-group">
                            <h2>Course time</h2>
                            <div><strong>{formatDurationSummary(totalDuration)}</strong><span>Total</span></div>
                            <div><strong>{formatDurationSummary(completedDuration)}</strong><span>Watched</span></div>
                            <div><strong>{formatDurationSummary(remainingDuration)}</strong><span>Left</span></div>
                        </div>
                        <div className="a2z-banner-stat-group">
                            <h2>Unique LeetCode questions</h2>
                            <div><strong>{totalLcCount}</strong><span>Total</span></div>
                            <div><strong>{solvedLcCount}</strong><span>Solved</span></div>
                            <div><strong>{remainingLcCount}</strong><span>Left</span></div>
                        </div>
                    </div>
                </section>
            </header>

            {/* Tabs View Selector */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', borderBottom: '1px solid #dfcfc0', paddingBottom: '0.5rem' }}>
                <button type="button" className={'a2z-dashboard-tab' + (activeTab === 'saved' ? ' active' : '')}
                    onClick={() => { setActiveCategory('All'); setSearchQuery(''); setStatusFilter('saved'); setActiveTab('saved'); }}>
                    <Bookmark size={18} /> Saved
                </button>
                <button type="button" className={'a2z-dashboard-tab' + (activeTab === 'dashboard' ? ' active' : '')}
                    onClick={() => setActiveTab('dashboard')}><Trophy size={18} /> Dashboard</button>
                <button type="button" className={'a2z-dashboard-tab' + (activeTab === '75days' ? ' active' : '')}
                    onClick={() => setActiveTab('75days')}><ListChecks size={18} /> 75 Days <span className="a2z-tab-count">{seventyFiveMatchedCount}</span></button>
                <button 
                    onClick={() => { if (activeTab !== 'checklist') { setStatusFilter('all'); setActiveCategory('All'); setSearchQuery(''); } setActiveTab('checklist'); }} 
                    style={{
                        display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem', 
                        border: 'none', background: 'none', cursor: 'pointer', 
                        fontWeight: 700, fontSize: '0.95rem', color: activeTab === 'checklist' ? '#50182a' : '#725b61',
                        borderBottom: activeTab === 'checklist' ? '2px solid #50182a' : 'none',
                        transition: 'all 0.2s'
                    }}
                >
                    <List size={18} />
                    Checklist
                </button>
                <button 
                    onClick={() => setActiveTab('heatmap')} 
                    style={{
                        display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem', 
                        border: 'none', background: 'none', cursor: 'pointer', 
                        fontWeight: 700, fontSize: '0.95rem', color: activeTab === 'heatmap' ? '#50182a' : '#725b61',
                        borderBottom: activeTab === 'heatmap' ? '2px solid #50182a' : 'none',
                        transition: 'all 0.2s'
                    }}
                >
                    <Calendar size={18} />
                    Activity Heatmap
                </button>
            </div>

            {activeTab === '75days' && <section className="a2z-75day-sheet">
                <div className="a2z-75day-overview">
                    <div className="a2z-75day-heading">
                        <div>
                            <span className="a2z-75day-kicker">Curated challenge</span>
                            <h2>75 Days of DSA</h2>
                            <p>Questions from the list that match a lesson in the A2Z course.</p>
                        </div>
                        <div className="a2z-75day-count"><strong>{visible75DayCount}</strong><span>{hideNonLeetCode75 ? 'LeetCode matches' : 'matched in A2Z'}</span><small>{hideNonLeetCode75 ? `of ${seventyFiveMatchedCount} A2Z matches` : 'of 75 questions'}</small></div>
                    </div>
                    <div className="a2z-75day-progress" aria-label="75 Days of DSA progress">
                        <section className="a2z-75day-progress-group" aria-label="Question progress">
                            <strong>Questions</strong><div className="a2z-75day-progress-chips">
                                <span className="is-done"><CheckCircle size={13} />Done <b>{seventyFiveProgress.questionsDone}</b></span>
                                <span className="is-left"><Target size={13} />Left <b>{seventyFiveProgress.questionsTotal - seventyFiveProgress.questionsDone}</b></span>
                            </div><small>{seventyFiveProgress.questionsTotal} total</small>
                        </section>
                        <section className="a2z-75day-progress-group" aria-label="Video progress">
                            <strong>Videos</strong><div className="a2z-75day-progress-chips">
                                <span className="is-done"><CheckCircle size={13} />Done <b>{seventyFiveProgress.videosDone}</b></span>
                                <span className="is-left"><Play size={12} />Left <b>{seventyFiveProgress.videosTotal - seventyFiveProgress.videosDone}</b></span>
                            </div><small>{seventyFiveProgress.videosTotal} total</small>
                        </section>
                    </div>
                </div>
                <div className="a2z-75day-controls">
                    <div className="a2z-75day-control-summary">
                        <button type="button" className={'a2z-75day-filter' + (hideNonLeetCode75 ? ' is-active' : '')} aria-pressed={hideNonLeetCode75} onClick={() => setHideNonLeetCode75(value => !value)}>
                            {hideNonLeetCode75 ? <EyeOff size={15} /> : <Eye size={15} />}
                            {hideNonLeetCode75 ? 'Showing LeetCode only' : 'Hide non-LeetCode'}
                        </button>
                        <span>{expanded75Sections.filter(title => visible75DayMatches.some(section => section.title === title)).length} of {visible75DayMatches.length} topics expanded</span>
                    </div>
                    <div>
                        <button type="button" onClick={() => setExpanded75Sections(visible75DayMatches.map(section => section.title))}><ChevronDown size={15} /> Expand all</button>
                        <button type="button" onClick={() => setExpanded75Sections([])}><ChevronDown size={15} className="is-flipped" /> Collapse all</button>
                    </div>
                </div>
                {visible75DayMatches.length ? <div className="a2z-75day-sections">
                    {visible75DayMatches.map(section => {
                        const SectionIcon = ({ 'Arrays and Hashing': CircuitBoard, 'Binary Search and Search on Answer': Search, 'Sliding Window and Two Pointers': Zap, 'Linked Lists': List, 'Stacks, Queues, Heaps and Caches': Cpu, 'Greedy and Intervals': Flame, 'Binary Trees and BST': Cpu, 'Recursion, Backtracking and Tries': RotateCcw, 'Graphs, Shortest Paths and DSU': Network, 'Dynamic Programming': Sparkles, 'String Matching': Film, 'Number Theory': Target })[section.title] || ListChecks;
                        const isExpanded = expanded75Sections.includes(section.title);
                        return <section key={section.title} className="a2z-75day-topic">
                        <header><button type="button" className="a2z-75day-topic-toggle" aria-expanded={isExpanded} onClick={() => setExpanded75Sections(current => current.includes(section.title) ? current.filter(title => title !== section.title) : [...current, section.title])}><div className="a2z-75day-topic-title"><span><SectionIcon size={17} /></span><div><h3>{section.title}</h3><small>Matched A2Z problems</small></div></div><span className="a2z-75day-topic-count">{section.items.length}<small>matched</small></span><ChevronDown size={18} className={'a2z-75day-chevron' + (isExpanded ? ' is-open' : '')} /></button></header>
                        {isExpanded && <div className="a2z-75day-list">
                            {section.items.map((item, itemIndex) => {
                                const video = item.video;
                                const isCompleted = !!completedMap[video.id];
                                const leetcodeNumber = video.leetcode?.num?.match(/\d+/)?.[0];
                                const mainQuestion = findMainSheetQuestionForVideo(topics, item, video);
                                const isMainQuestionSolved = !!mainQuestion?.solved;
                                return <article key={section.title + item.title} className="a2z-75day-item">
                                    <span className="a2z-75day-index">{String(itemIndex + 1).padStart(2, '0')}</span>
                                    <div className="a2z-75day-question">
                                        <div className="a2z-75day-question-title"><strong>{item.title}</strong><span className={'a2z-75day-level level-' + item.level.toLowerCase()}>{item.level === 'Core' ? <CheckCircle size={12} /> : <Flame size={12} />}{item.level}</span></div>
                                        <span className="a2z-75day-lesson"><Film size={13} /> A2Z lesson: {video.title}{leetcodeNumber && <> · LeetCode #{leetcodeNumber}</>}</span>
                                    </div>
                                    <div className="a2z-75day-actions">
                                        <button type="button" className={'a2z-75day-state' + (isCompleted ? ' is-done' : '')}
                                            onClick={() => handleToggleCompleted(video.id)} aria-pressed={isCompleted}
                                            title={isCompleted ? 'Mark A2Z video incomplete' : 'Mark A2Z video complete'}
                                            aria-label={isCompleted ? `Mark ${item.title} A2Z video incomplete` : `Mark ${item.title} A2Z video complete`}>
                                            {isCompleted ? <CheckCircle size={13} /> : <Play size={12} />}{isCompleted ? 'Video done' : 'Mark video done'}
                                        </button>
                                        {mainQuestion && <button type="button" className={'a2z-75day-check' + (isMainQuestionSolved ? ' is-done' : '')} onClick={() => onToggleSolved?.(mainQuestion.topicId, mainQuestion.id)} aria-pressed={isMainQuestionSolved} title={isMainQuestionSolved ? 'Mark main sheet question unsolved' : 'Mark main sheet question solved'} aria-label={isMainQuestionSolved ? 'Mark ' + item.title + ' unsolved in the main sheet' : 'Mark ' + item.title + ' solved in the main sheet'}>
                                            <CheckCircle size={19} strokeWidth={2.3} />
                                        </button>}
                                        {mainQuestion && <span className={'a2z-75day-state' + (isMainQuestionSolved ? ' is-done' : '')}>{isMainQuestionSolved ? <CheckCircle size={13} /> : <Target size={12} />}{isMainQuestionSolved ? 'Main solved' : 'Main sheet'}</span>}
                                        <button type="button" className="a2z-75day-play" onClick={() => setActiveVideo(video)}><Play size={14} fill="currentColor" /> Watch lesson</button>
                                        {mainQuestion && <>
                                            <button type="button" className={'a2z-75day-action' + (mainQuestion.bookmarked ? ' is-active' : '')} aria-pressed={!!mainQuestion.bookmarked} title={mainQuestion.bookmarked ? 'Remove bookmark' : 'Save question'} onClick={() => onToggleBookmark?.(mainQuestion.topicId, mainQuestion.id)}><Bookmark size={15} /><span>{mainQuestion.bookmarked ? 'Saved' : 'Save'}</span></button>
                                            <LaterButton topicId={mainQuestion.topicId} questionId={mainQuestion.id} showLabel />
                                            <button type="button" className={'a2z-75day-action' + (mainQuestion.comment?.trim() ? ' is-active' : '')} title="Edit question notes" onClick={() => { setEditing75Note(mainQuestion); setNote75Text(mainQuestion.comment || ''); }}><MessageCircle size={15} /><span>Notes</span></button>
                                        </>}
                                        {video.leetcode && <a className="a2z-75day-open" href={'https://leetcode.com/problems/' + video.leetcode.slug + '/'} target="_blank" rel="noopener noreferrer" aria-label={'Open ' + item.title + ' on LeetCode'} title="Open on LeetCode"><ExternalLink size={15} /></a>}
                                    </div>
                                </article>;
                            })}
                        </div>}
                    </section>})}
                </div> : <div className="a2z-75day-empty">No LeetCode-linked A2Z questions match the current list.</div>}
            </section>}

            {activeTab === 'dashboard' && <>
                <section className="a2z-topic-progress">
                    <div className="a2z-mastery-heading"><h2>Topic mastery</h2>
                        <SortDropdown value={topicOrder} onChange={setTopicOrder} />
                    </div>
                    <div className="a2z-mastery-summary">
                        <span><b>{topicMastery.complete}</b> threshold reached</span>
                        <span><b>{topicMastery.total - topicMastery.complete}</b> topics left</span>
                        <span><b>{topicMastery.total}</b> total topics</span>
                    </div>
                    <div className="a2z-tier-list">
                    {a2zTierSections.map(tier => <section key={tier.id} className={'a2z-tier-panel a2z-tier-' + tier.id} aria-labelledby={'a2z-tier-heading-' + tier.id}>
                        <header className="a2z-tier-heading">
                            <div className="a2z-tier-title">
                                <h3 id={'a2z-tier-heading-' + tier.id}>{tier.title}</h3>
                                <span className="a2z-tier-salary">{tier.salary}</span>
                                <span className="a2z-tier-progress-chip">{tier.progressPercent}% complete</span>
                                <span className={'a2z-tier-readiness-chip' + (tier.readinessGap > 0 ? ' is-pending' : ' is-reached')}>
                                    Readiness target {tier.readinessTarget}%{tier.readinessGap > 0 ? ` · ${tier.readinessGap}% to go` : ' · reached'}
                                </span>
                            </div>
                            <p>{tier.description}</p>
                        </header>
                        <div className="a2z-tier-overview-row" aria-label={`${tier.title} course progress and company examples`}>
                            <div className="a2z-tier-stat"><span>Total topics</span><strong>{tier.topics.length}</strong></div>
                            <div className="a2z-tier-stat"><span>Done topics</span><strong>{tier.topicsDone}</strong></div>
                            <div className="a2z-tier-stat"><span>Topics left</span><strong>{tier.topics.length - tier.topicsDone}</strong></div>
                            <div className="a2z-tier-stat"><span>Threshold reached</span><strong>{tier.topicsAtThreshold}</strong></div>
                            <div className="a2z-tier-stat"><span>Total videos</span><strong>{tier.videosTotal}</strong><small>{formatDurationSummary(tier.durationTotal)}</small></div>
                            <div className="a2z-tier-stat"><span>Videos done</span><strong>{tier.videosCompleted}</strong><small>{formatDurationSummary(tier.durationCompleted)} watched</small></div>
                            <div className="a2z-tier-stat"><span>Videos left</span><strong>{tier.videosLeft}</strong><small>{formatDurationSummary(tier.durationLeft)} to watch</small></div>
                            <div className="a2z-tier-stat"><span>LC total</span><strong>{tier.lcTotal}</strong></div>
                            <div className="a2z-tier-stat"><span>LC solved</span><strong>{tier.lcSolved}</strong></div>
                            <div className="a2z-tier-stat"><span>LC left</span><strong>{tier.lcLeft}</strong></div>
                            <div className="a2z-tier-company-group">
                                <span className="a2z-tier-companies-label">Company examples</span>
                                <div className="a2z-tier-company-list">
                                    {tier.companies.map(company => <a key={company.name} href={company.url} target="_blank" rel="noreferrer" title={`${company.name}: ${company.pay}`}>
                                        <strong>{company.name}</strong><small>{company.pay}</small>
                                    </a>)}
                                </div>
                            </div>
                        </div>
                        <div className="a2z-topic-grid">
                        {tier.topics.map(topic => {
                            const percent = topic.percent;
                            const lcTotal = topic.lcQuestions.size;
                            const lcDone = [...topic.lcQuestions.values()].filter(Boolean).length;
                            return <article key={topic.name}
                                className={'a2z-topic-card' + (topic.complete ? ' complete' : '')}>
                                <div className="a2z-topic-heading">
                                    <div className="a2z-topic-title-group"><strong>{topic.name}</strong><span>{topic.completed} / {topic.total} videos</span></div>
                                    <b>{percent}%</b>
                                </div>
                                <span className="a2z-topic-bar" role="progressbar" aria-label={topic.name + ' progress'}
                                    aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                                    <span style={{ width: percent + '%' }} />
                                    <i style={{ left: topic.threshold + '%' }} />
                                </span>
                                <div className="a2z-threshold-status"><span>Threshold {topic.threshold}%</span><strong>{topic.complete ? 'Reached' : `${topic.needed} videos to go`}</strong></div>
                                <div className="a2z-topic-actions">
                                    <button type="button" className="a2z-topic-open" onClick={() => {
                                        setActiveCategory(topic.name);
                                        setSearchQuery('');
                                        setStatusFilter('all');
                                        setActiveTab('checklist');
                                    }}>Open checklist</button>
                                    <button type="button" className="a2z-topic-edit" aria-expanded={editingThreshold === topic.name}
                                        onClick={() => setEditingThreshold(open => open === topic.name ? null : topic.name)}>
                                        {editingThreshold === topic.name ? 'Close threshold' : 'Edit threshold'}
                                    </button>
                                </div>
                                {editingThreshold === topic.name && <div className="a2z-threshold-editor">
                                    <label><span>Completion target</span><strong>{topic.threshold}%</strong></label>
                                    <input type="range" min="1" max="100" value={topic.threshold}
                                            onChange={event => updateThreshold(topic.name, event.target.value)} />
                                    <button type="button" onClick={() => updateThreshold(topic.name, 75)}>Reset to 75%</button>
                                </div>}
                                <span className="a2z-topic-times">
                                    <span><small>Watched</small><b>{formatDurationSummary(topic.watchedTime)}</b></span>
                                    <span><small>Time left</small><b>{formatDurationSummary(topic.remainingTime)}</b></span>
                                </span>
                                <span className="a2z-topic-lc">
                                    <strong>Unique LeetCode questions</strong>
                                    <span className="a2z-lc-counts"><span><b>{lcDone}</b> done</span><span><b>{lcTotal - lcDone}</b> left</span><span><b>{lcTotal}</b> total</span></span>
                                </span>
                            </article>;
                        })}
                        </div>
                    </section>)}
                    </div>
                </section>

                <section className="a2z-dashboard-achievements">
                    <h2>Achievements</h2>
                    <div className="a2z-dashboard-badges">{BADGES.map(badge => {
                        const Icon = badge.icon;
                        const earned = pct >= badge.threshold;
                        return <article key={badge.id} className={`achievement-badge tier-${badge.tier} ${earned ? 'earned' : 'locked'}`}>
                            <div className="achievement-emblem"><Icon size={23} /></div>
                            <div className="achievement-copy"><div className="achievement-tier">{badge.tier}</div>
                                <h4>{badge.title}</h4><p>{badge.desc}</p>
                                <span className="achievement-state">{earned ? 'Earned' : 'Locked'}</span>
                            </div>
                        </article>;
                    })}</div>
                </section>
            </>}

            {/* Checklist View */}
            {(activeTab === 'checklist' || activeTab === 'saved') && (
                <div>
                    {/* Controls Row */}
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '2rem' }}>
                        {/* Search */}
                        <div style={{ position: 'relative', flex: '1 1 300px' }}>
                            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#987e79' }} />
                            <input 
                                type="text"
                                placeholder="Search videos by title or LeetCode mapping..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                style={{
                                    width: '100%', padding: '0.75rem 1rem 0.75rem 2.75rem',
                                    border: '1px solid #dfcfc0', borderRadius: '0.75rem',
                                    fontSize: '0.95rem', background: 'var(--bg-card)', boxSizing: 'border-box',
                                    color: 'var(--text-main)'
                                }}
                            />
                        </div>

                        {/* Status Filter Custom Dropdown */}
                        <div ref={dropdownRef} style={{ position: 'relative', width: '220px', userSelect: 'none' }}>
                            <div 
                                onClick={() => setDropdownOpen(!dropdownOpen)}
                                style={{
                                    padding: '0.75rem 1.25rem',
                                    border: '1px solid #dfcfc0',
                                    borderRadius: '0.75rem',
                                    background: 'var(--bg-card)',
                                    fontWeight: 700,
                                    color: '#475569',
                                    fontSize: '0.95rem',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    transition: 'all 0.2s',
                                    boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.borderColor = '#cbb8aa';
                                    e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.04)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.borderColor = '#dfcfc0';
                                    e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.02)';
                                }}
                            >
                                <span>{filterOptions.find(o => o.value === statusFilter)?.label}</span>
                                <Motion.div
                                    animate={{ rotate: dropdownOpen ? 180 : 0 }}
                                    transition={{ duration: 0.2 }}
                                    style={{ display: 'inline-flex', alignItems: 'center', color: '#725b61' }}
                                >
                                    <ChevronDown size={16} />
                                </Motion.div>
                            </div>

                            <AnimatePresence>
                                {dropdownOpen && (
                                    <Motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 10 }}
                                        transition={{ duration: 0.15 }}
                                        style={{
                                            position: 'absolute',
                                            top: '105%',
                                            left: 0,
                                            width: '100%',
                                            background: 'var(--bg-card)',
                                            border: '1px solid #dfcfc0',
                                            borderRadius: '0.75rem',
                                            boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
                                            zIndex: 50,
                                            overflow: 'hidden',
                                            padding: '0.35rem 0'
                                        }}
                                    >
                                        {filterOptions.map(option => {
                                            const isSelected = option.value === statusFilter;
                                            return (
                                                <div
                                                    key={option.value}
                                                    onClick={() => {
                                                        setStatusFilter(option.value);
                                                        setDropdownOpen(false);
                                                    }}
                                                    style={{
                                                        padding: '0.65rem 1rem',
                                                        fontSize: '0.9rem',
                                                        fontWeight: isSelected ? 800 : 600,
                                                        color: isSelected ? '#50182a' : '#475569',
                                                        background: isSelected ? '#f3e5e4' : 'transparent',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.15s'
                                                    }}
                                                    onMouseEnter={(e) => {
                                                        if (!isSelected) {
                                                            e.currentTarget.style.background = '#f5eee5';
                                                            e.currentTarget.style.color = '#351b24';
                                                        }
                                                    }}
                                                    onMouseLeave={(e) => {
                                                        if (!isSelected) {
                                                            e.currentTarget.style.background = 'transparent';
                                                            e.currentTarget.style.color = '#475569';
                                                        }
                                                    }}
                                                >
                                                    {option.label}
                                                </div>
                                            );
                                        })}
                                    </Motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Reset Button */}
                        <button 
                            onClick={handleResetProgress}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '0.5rem',
                                padding: '0.75rem 1.5rem', border: '1px solid #fecaca',
                                borderRadius: '0.75rem', background: '#fef2f2', color: '#ef4444',
                                fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer',
                                transition: 'all 0.2s', marginLeft: 'auto'
                            }}
                        >
                            <RotateCcw size={16} />
                            Reset Progress
                        </button>
                    </div>

                    {/* Category tabs */}
                    <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '1rem', marginBottom: '2rem', scrollbarWidth: 'none' }}>
                        {CATEGORIES.map(cat => (
                            <button
                                key={cat}
                                onClick={() => setActiveCategory(cat)}
                                style={{
                                    whiteSpace: 'nowrap', padding: '0.5rem 1.25rem',
                                    borderRadius: '2rem', border: '1px solid',
                                    borderColor: activeCategory === cat ? '#50182a' : '#dfcfc0',
                                    background: activeCategory === cat ? '#f3e5e4' : 'white',
                                    color: activeCategory === cat ? '#50182a' : '#725b61',
                                    fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                            >
                                {cat} <span style={{ marginLeft: '0.25rem', fontSize: '0.75rem', opacity: 0.6 }}>({categoryCounts[cat] || 0})</span>
                            </button>
                        ))}
                    </div>

                    {/* Content Split Layout */}
                    <div className="a2z-split-layout">
                        
                        {/* Video List Grid Column */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                            {filteredVideos.length === 0 ? (
                                <div className="glass-card" style={{ padding: '4rem 2rem', textAlign: 'center', background: 'var(--bg-card)' }}>
                                    <Film size={48} style={{ opacity: 0.1, marginBottom: '1.5rem', color: '#725b61' }} />
                                    <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>No videos match your filter</h3>
                                    <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem', margin: 0 }}>Try clearing your search query or choosing another status filter.</p>
                                    <button type="button" className="a2z-topic-open" style={{ marginTop: '1rem' }}
                                        onClick={() => { setActiveTab('checklist'); setStatusFilter('all'); setActiveCategory('All'); setSearchQuery(''); }}>
                                        Show all videos
                                    </button>
                                </div>
                            ) : (
                                <div className="a2z-video-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(340px, 100%), 1fr))', gap: '1.25rem' }}>
                                    {filteredVideos.map(video => {
                                        const isCompleted = !!completedMap[video.id];
                                        const isLcSolved = isVideoLeetCodeSolved(topics, lcSolvedMap, video);
                                        const completionTime = completedMap[video.id];
                                        const mainQuestion = findMainSheetQuestionForVideo(topics, { title: video.title }, video);
                                        const leetcodeUrl = mainQuestion?.leetcodeLink || (video.leetcode?.slug
                                            ? `https://leetcode.com/problems/${video.leetcode.slug}/`
                                            : null);
                                        const leetcodeNumber = video.leetcode?.num?.match(/\d+/)?.[0] || mainQuestion?.id;
                                        
                                        return (
                                            <article key={video.id} className={'glass-card a2z-video-card' + (isCompleted ? ' is-completed' : '')}>
                                                <div className="a2z-reference-top">
                                                    <button type="button" className="a2z-reference-status" onClick={() => handleToggleCompleted(video.id)} aria-pressed={isCompleted} title={isCompleted ? 'Mark incomplete' : 'Mark completed'}>
                                                        {isCompleted && <Check size={12} strokeWidth={3} />}{isCompleted ? 'Completed' : 'Mark complete'}
                                                    </button>
                                                    <span>Lecture #{String(video.index).padStart(2, '0')}</span>
                                                </div>
                                                <button type="button" className="a2z-video-thumb" onClick={() => setActiveVideo(video)} aria-label={'Play ' + video.title}>
                                                    <img src={'https://img.youtube.com/vi/' + video.id + '/mqdefault.jpg'} alt="" loading="lazy" decoding="async" />
                                                    <span className="a2z-play-overlay"><Play size={19} fill="currentColor" /></span>
                                                </button>
                                                <div className="a2z-reference-meta">
                                                    <span><Clock size={13} /> {formatDuration(video.duration)}</span><span>Striver</span>
                                                </div>
                                                <h4 className="a2z-video-title" onClick={() => setActiveVideo(video)}>{video.title}</h4>
                                                <div className="a2z-video-source">{video.category}</div>
                                                {isCompleted && completionTime && <div className="a2z-completed-date">
                                                    <Calendar size={12} />
                                                    <span>Completed on</span>
                                                    <time>{new Date(completionTime).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
                                                </div>}
                                                <div className="a2z-reference-actions">
                                                    <div className="a2z-reference-tools">
                                                        <button type="button" aria-label="Edit video note" title="Notes" onClick={() => { setEditingNote(video); setNoteText(annotations[video.id]?.note || ''); }}><MessageCircle size={15} /></button>
                                                        <button type="button" aria-label={annotations[video.id]?.bookmarked ? 'Remove saved video' : 'Save video'} aria-pressed={!!annotations[video.id]?.bookmarked} title={annotations[video.id]?.bookmarked ? 'Saved' : 'Save'} onClick={() => updateAnnotation(video.id, { bookmarked: !annotations[video.id]?.bookmarked })}><Bookmark size={15} fill={annotations[video.id]?.bookmarked ? 'currentColor' : 'none'} /></button>
                                                        <button type="button" aria-label={annotations[video.id]?.later ? 'Remove from watch later' : 'Watch later'} aria-pressed={!!annotations[video.id]?.later} title={annotations[video.id]?.later ? 'In watch later' : 'Later'} onClick={() => updateAnnotation(video.id, { later: !annotations[video.id]?.later })}><Clock size={15} /></button>
                                                    </div>
                                                    <div className="a2z-reference-links">
                                                        {leetcodeUrl && leetcodeNumber && <a className="a2z-reference-question-link" href={leetcodeUrl} target="_blank" rel="noopener noreferrer" title={`Open LeetCode question ${leetcodeNumber}`}><ExternalLink size={13} /> LC {leetcodeNumber}</a>}
                                                        {video.leetcode && <button type="button" className="a2z-reference-lc" aria-pressed={isLcSolved} aria-label={isLcSolved ? `Mark LeetCode ${leetcodeNumber} unsolved` : `Mark LeetCode ${leetcodeNumber} solved`} title={isLcSolved ? `LeetCode ${leetcodeNumber} solved` : `Mark LeetCode ${leetcodeNumber} solved`} onClick={() => handleToggleLcSolved(video.id)}>{isLcSolved ? <Check size={14} strokeWidth={3} /> : 'LC'}</button>}
                                                        <a className="a2z-reference-open" href={'https://www.youtube.com/watch?v=' + video.id} target="_blank" rel="noopener noreferrer" title="Open on YouTube" aria-label="Open on YouTube"><ExternalLink size={14} /></a>
                                                    </div>
                                                </div>
                                                {annotations[video.id]?.note && <NotePreview text={annotations[video.id].note} />}
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </div>


                    </div>
                </div>
            )}

            {activeTab === 'heatmap' && <A2ZActivity submissions={submissionsList} lcSolvedMap={lcSolvedMap} topics={topics} initialYear={Number(new URLSearchParams(location.search).get('year')) || undefined} />}
            {annotationError && <p role="alert">{annotationError}</p>}
            {editingNote && createPortal(
                <div className="a2z-note-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setEditingNote(null); }}>
                    <section className="glass-card a2z-note-dialog" role="dialog" aria-modal="true" aria-label="Video study note">
                        <h2>Study note</h2><p>{editingNote.title}</p>
                        <NoteEditor value={noteText} onChange={setNoteText} />
                        <div className="a2z-note-footer">
                            <button type="button" onClick={() => setEditingNote(null)}>Cancel</button>
                            <button type="button" onClick={() => { updateAnnotation(editingNote.id, { note: noteText }); setEditingNote(null); }}>Save note</button>
                        </div>
                    </section>
                </div>, document.body
            )}
            {editing75Note && createPortal(
                <div className="a2z-note-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setEditing75Note(null); }}>
                    <section className="glass-card a2z-note-dialog" role="dialog" aria-modal="true" aria-label="Main sheet question notes">
                        <h2>Question notes</h2><p>{editing75Note.title}</p>
                        <NoteEditor value={note75Text} onChange={setNote75Text} />
                        <div className="a2z-note-footer">
                            <button type="button" onClick={() => setEditing75Note(null)}>Cancel</button>
                            <button type="button" onClick={() => { onSaveComment?.(editing75Note.topicId, editing75Note.id, note75Text); setEditing75Note(null); }}>Save note</button>
                        </div>
                    </section>
                </div>, document.body
            )}


            <A2ZVideoPlayer video={activeVideo} onClose={() => setActiveVideo(null)} />
        </div>
    );
};

export default A2ZDsaSheet;
