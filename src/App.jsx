import React, { lazy, Suspense, useMemo, useState, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { collection, getDocs, getDoc, doc, updateDoc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { initialTopics } from './data/initialData';
import { babbarTopics } from './data/babbarData';
import { leet160Topics } from './data/leet160Data';
import { mergeA2ZLeetCodeQuestions } from './data/mergeA2ZLeetCodeQuestions';
import { getQuestionIdentity, syncSolvedAcrossIdentities } from './utils/questionIdentity';
import Navbar from './components/Navbar';
import './components/Workspace.css';




import ErrorBoundary from './components/ErrorBoundary';
import HomePage from './components/HomePage';

import CommandPalette from './components/CommandPalette';


import TargetWidget from './components/TargetWidget';
import StudyLoader from './components/StudyLoader';
import { NoteSuggestionsProvider } from './components/NoteSuggestions';
import { QuestionHistoryProvider } from './components/QuestionHistoryContext';


import './components/Interface.css';
import './components/CardGlass.css';

const GFGSheet = lazyPage(() => import('./components/GFGSheet'));
const TopicDetail = lazyPage(() => import('./components/TopicDetail'));
const BookmarkPage = lazyPage(() => import('./components/BookmarkPage'));
const Roadmap = lazyPage(() => import('./components/Roadmap'));
const ActivityTracker = lazyPage(() => import('./components/ActivityTracker'));
const LeetCodeSheet = lazyPage(() => import('./components/LeetCodeSheet'));
const Hot150Sheet = lazyPage(() => import('./components/Hot150Sheet'));
const StudyPlan = lazyPage(() => import('./components/StudyPlan'));
const WeeklyReview = lazyPage(() => import('./components/WeeklyReview'));
const SettingsPage = lazyPage(() => import('./components/SettingsPage'));
const A2ZDsaSheet = lazyPage(() => import('./components/A2ZDsaSheet'));

// Deploys replace Vite's hashed chunks. A tab left open across a deploy can
// still hold an older chunk URL; retry the document once with a fresh URL.
function lazyPage(importPage) {
  return lazy(() => importPage().then(module => {
    try {
      sessionStorage.removeItem('algoatlas-chunk-recovery');
      const url = new URL(window.location.href);
      if (url.searchParams.has('__asset_recovery')) {
        url.searchParams.delete('__asset_recovery');
        window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
      }
    } catch { /* Storage can be disabled; the page can still load normally. */ }
    return module;
  }).catch(error => {
    try {
      if (!sessionStorage.getItem('algoatlas-chunk-recovery')) {
        sessionStorage.setItem('algoatlas-chunk-recovery', '1');
        const url = new URL(window.location.href);
        url.searchParams.set('__asset_recovery', String(Date.now()));
        window.location.replace(url.toString());
        return new Promise(() => {});
      }
    } catch { /* Surface the normal error boundary when storage is unavailable. */ }
    throw error;
  }));
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (pathname === '/' && hash === '#analytics') {
      navigate('/', { replace: true });
      return;
    }
    const frame = requestAnimationFrame(() => {
      if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
      else window.scrollTo(0, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash, navigate]);

  return null;
}

function TopicDetailRoute(props) {
  const location = useLocation();
  return <TopicDetail key={`${location.pathname}${location.search}`} {...props} />;
}

function GlobalTargetWidget({ topics }) {
  const { pathname } = useLocation();
  const [targetSlot, setTargetSlot] = useState(null);

  useLayoutEffect(() => {
    if (pathname === '/') {
      return;
    }

    let slot = null;
    const attach = () => {
      if (slot) return;
      const header = document.querySelector('.study-workspace .container > header')
        || document.querySelector('.study-workspace .weekly-review > .weekly-review-hero');
      if (!header) return;
      slot = document.createElement('div');
      slot.className = 'workspace-target-slot';
      header.appendChild(slot);
      setTargetSlot(slot);
    };
    attach();
    const observer = new MutationObserver(attach);
    if (!slot) observer.observe(document.querySelector('.study-workspace') || document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      slot?.remove();
    };
  }, [pathname]);

  return pathname !== '/' && targetSlot ? createPortal(
    <>
      <div className="workspace-target-label">Study target</div>
      <TargetWidget topics={topics} inline />
    </>,
    targetSlot
  ) : null;
}

const ALL_INITIAL_TOPICS = [...mergeA2ZLeetCodeQuestions(initialTopics), ...babbarTopics, ...leet160Topics];

function App() {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchMode, setSearchMode] = useState('id'); // 'id' or 'title'
  const [zoomLevel, setZoomLevel] = useState(100);

  const coreTopics = useMemo(() => topics.filter(t => !t.id.startsWith('babbar') && t.id !== 'leetcode-top-150-plus'), [topics]);
  const gfgTopics = useMemo(() => topics.filter(t => t.id.startsWith('babbar')), [topics]);

  // Fetch topics and settings from Firestore
  useEffect(() => {
    const fetchData = async () => {
      let timeoutId;
      const timeout = new Promise((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error("Firebase Fetch Timeout")), 5000);
      });

      try {
        // Fetch Settings First or Parallel
        const settingsPromise = getDoc(doc(db, "settings", "global"));
        const topicsPromise = getDocs(collection(db, "topics"));

        const [settingsSnap, querySnapshot] = await Promise.race([
          Promise.all([settingsPromise, topicsPromise]),
          timeout
        ]);

        clearTimeout(timeoutId);
        // Handle Settings
        if (settingsSnap.exists() && settingsSnap.data().zoomLevel) {
          setZoomLevel(settingsSnap.data().zoomLevel);
        }

        // Handle Topics
        const dbTopics = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const dbTopicsById = new Map(dbTopics.map(topic => [topic.id, topic]));

        const mergedTopics = ALL_INITIAL_TOPICS.map(initialTopic => {
          const dbTopic = dbTopicsById.get(initialTopic.id);
          if (dbTopic) {
            const questionsById = new Map((dbTopic.questions || []).map(q => [String(q.id), q]));
            const mergedQuestions = initialTopic.questions.map(iq => {
              const dq = questionsById.get(String(iq.id));
              if (!dq) return {
                ...iq,
                firstSolvedAt: iq.firstSolvedAt || (iq.solved ? iq.solvedAt || new Date().toISOString() : null),
                solvedAt: iq.solved ? iq.solvedAt || iq.firstSolvedAt || new Date().toISOString() : null
              };
              const solved = Boolean(dq.solved || iq.solved);
              const firstSolvedAt = dq.firstSolvedAt || dq.solvedAt || iq.firstSolvedAt || (iq.solved ? iq.solvedAt || new Date().toISOString() : null);
              return {
                ...iq,
                ...dq,
                solved,
                bookmarked: dq.bookmarked || false,
                comment: dq.comment || "",
                firstSolvedAt,
                solvedAt: solved ? (dq.solvedAt || firstSolvedAt) : null
              };
            });
            return { ...initialTopic, questions: mergedQuestions };
          }
          return initialTopic;
        });

        const reconciledTopics = syncSolvedAcrossIdentities(mergedTopics);
        const reconciledById = new Map(reconciledTopics.map(topic => [topic.id, topic]));

        // Keep mirrored solve state consistent in Firestore without changing local notes/bookmarks.
        (async () => {
          const batch = writeBatch(db);
          let needsUpdate = false;

          ALL_INITIAL_TOPICS.forEach(it => {
            const dt = dbTopicsById.get(it.id);
            if (dt) {
              const questionsById = new Map((dt.questions || []).map(q => [String(q.id), q]));
              const dtIds = dt.questions?.map(q => String(q.id)) || [];
              const itIds = it.questions.map(q => String(q.id));
              const reconciledTopic = reconciledById.get(it.id) || it;

              const isSameStructure = JSON.stringify(dtIds) === JSON.stringify(itIds);
              const hasSolveStateMigration = reconciledTopic.questions.some(question => {
                const stored = questionsById.get(String(question.id));
                return Boolean(question.solved) !== Boolean(stored?.solved) ||
                  (question.solved && question.solvedAt && stored?.solvedAt !== question.solvedAt) ||
                  (question.firstSolvedAt && stored?.firstSolvedAt !== question.firstSolvedAt);
              });

              if (!isSameStructure || hasSolveStateMigration) {
                const preservedQuestions = reconciledTopic.questions.map(question => {
                  const existingQ = questionsById.get(String(question.id));
                  return existingQ ? {
                    ...question,
                    bookmarked: existingQ.bookmarked || false,
                    comment: existingQ.comment || "",
                    firstSolvedAt: question.firstSolvedAt || existingQ.firstSolvedAt || existingQ.solvedAt || null,
                    solvedAt: question.solved ? (question.solvedAt || question.firstSolvedAt || existingQ.solvedAt || null) : null
                  } : question;
                });

                const ref = doc(db, "topics", it.id);
                batch.update(ref, { questions: preservedQuestions });
                needsUpdate = true;
              }
            }
          });
          if (needsUpdate) await batch.commit();
        })();

        setTopics(reconciledTopics);
        setLoading(false);

        // Seed missing topics
        (async () => {
          try {
            const batch = writeBatch(db);
            let hasNewData = false;
            ALL_INITIAL_TOPICS.forEach((topic) => {
              const topicExists = dbTopicsById.has(topic.id);
              if (!topicExists) {
                const reconciledTopic = reconciledById.get(topic.id) || topic;
                const topicRef = doc(collection(db, "topics"), topic.id);
                batch.set(topicRef, {
                  topicName: reconciledTopic.topicName,
                  questions: reconciledTopic.questions
                });
                hasNewData = true;
              }
            });
            if (hasNewData) await batch.commit();
          } catch (seedError) {
            console.warn("Background merge/seed failed:", seedError);
          }
        })();

      } catch (error) {
        clearTimeout(timeoutId);
        console.error("Error fetching or timeout: ", error);
        setTopics(ALL_INITIAL_TOPICS);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const saveZoom = (level) => {
    const settingsRef = doc(db, "settings", "global");
    setDoc(settingsRef, { zoomLevel: level }, { merge: true })
      .catch(e => console.error("Failed to save zoom:", e));
  };

  // Keyboard shortcuts for zoom
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey) {
        if (e.key === '=' || e.key === '+') {
          e.preventDefault();
          const next = Math.min(zoomLevel + 10, 200);
          setZoomLevel(next);
          saveZoom(next);
        } else if (e.key === '-') {
          e.preventDefault();
          const next = Math.max(zoomLevel - 10, 50);
          setZoomLevel(next);
          saveZoom(next);
        } else if (e.key === '0') {
          e.preventDefault();
          setZoomLevel(100);
          saveZoom(100);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoomLevel]);

  const handleToggleSolved = (topicId, questionId) => {
    const clickedTopic = topics.find(topic => topic.id === topicId);
    const clickedQuestion = clickedTopic?.questions.find(question => String(question.id) === String(questionId));
    if (!clickedQuestion) return;

    const identity = getQuestionIdentity(clickedQuestion, topicId);
    const nowSolved = !clickedQuestion.solved;
    const identityHistory = topics
      .filter(topic => topic.questions.some(question => getQuestionIdentity(question, topic.id) === identity))
      .flatMap(topic => topic.questions.filter(question => getQuestionIdentity(question, topic.id) === identity)
        .map(question => question.firstSolvedAt || question.solvedAt).filter(Boolean))
      .sort((a, b) => new Date(a) - new Date(b))[0] || null;
    const firstSolvedAt = clickedQuestion.firstSolvedAt || identityHistory || clickedQuestion.solvedAt || null;
    const solvedAt = nowSolved ? (firstSolvedAt || new Date().toISOString()) : null;
    const retainedFirstSolvedAt = firstSolvedAt || (nowSolved ? solvedAt : null);
    const changedTopics = [];
    const nextTopics = topics.map(topic => {
      let changed = false;
      const questions = topic.questions.map(question => {
        if (getQuestionIdentity(question, topic.id) !== identity) return question;
        if (Boolean(question.solved) === nowSolved && question.solvedAt === solvedAt && question.firstSolvedAt === retainedFirstSolvedAt) return question;
        changed = true;
        return { ...question, solved: nowSolved, solvedAt, firstSolvedAt: retainedFirstSolvedAt };
      });
      if (!changed) return topic;
      const updatedTopic = { ...topic, questions };
      changedTopics.push(updatedTopic);
      return updatedTopic;
    });
    setTopics(nextTopics);

    Promise.all(changedTopics.map(topic =>
      updateDoc(doc(db, 'topics', topic.id), { questions: topic.questions })
    )).catch(error => console.error('Firestore shared solve update failed:', error));
  };

  const handleImportSolvedQuestions = (entries = []) => {
    const solvedByIdentity = new Map(entries.flatMap(entry => {
      const topic = topics.find(item => item.id === entry.topicId);
      const question = topic?.questions.find(item => String(item.id) === String(entry.questionId));
      return question ? [[getQuestionIdentity(question, topic.id), entry.solvedAt || null]] : [];
    }));
    if (!solvedByIdentity.size) return;
    const changedTopics = [];
    const nextTopics = topics.map(topic => {
      let changed = false;
      const questions = topic.questions.map(question => {
        const identity = getQuestionIdentity(question, topic.id);
        if (question.solved || !solvedByIdentity.has(identity)) return question;
        changed = true;
        const importedDate = solvedByIdentity.get(identity);
        const solvedAt = importedDate ? (typeof importedDate === 'number' ? new Date(importedDate).toISOString() : importedDate) : new Date().toISOString();
        return { ...question, solved: true, solvedAt, firstSolvedAt: question.firstSolvedAt || solvedAt };
      });
      if (!changed) return topic;
      const updatedTopic = { ...topic, questions };
      changedTopics.push(updatedTopic);
      return updatedTopic;
    });
    if (!changedTopics.length) return;
    setTopics(nextTopics);
    Promise.all(changedTopics.map(topic => updateDoc(doc(db, 'topics', topic.id), { questions: topic.questions })))
      .catch(error => console.error('A2Z LeetCode progress import failed:', error));
  };

  const handleAddQuestion = (topicId, question) => {
    const topic = topics.find(item => item.id === topicId);
    if (!topic || topic.questions.some(item => String(item.id) === String(question.id))) return;

    const firstSolvedAt = question.firstSolvedAt || question.solvedAt || new Date().toISOString();
    const newQuestion = {
      id: String(question.id),
      title: question.title,
      difficulty: question.difficulty || 'Easy',
      leetcodeLink: question.leetcodeLink || `https://leetcode.com/problems/${question.title.toLowerCase().replace(/ /g, '-')}/`,
      solved: true,
      solvedAt: question.solvedAt || firstSolvedAt,
      firstSolvedAt,
      comment: "",
      bookmarked: false
    };
    const updatedQuestions = [...topic.questions, newQuestion];
    setTopics(topics.map(item => item.id === topicId ? { ...item, questions: updatedQuestions } : item));
    updateDoc(doc(db, 'topics', topicId), { questions: updatedQuestions })
      .catch(e => console.error('Firestore update failed:', e));
  };

  const handleSaveComment = (topicId, questionId, comment) => {
    const topic = topics.find(item => item.id === topicId);
    if (!topic) return;
    const updatedQuestions = topic.questions.map(question =>
      String(question.id) === String(questionId) ? { ...question, comment } : question
    );
    setTopics(topics.map(item => item.id === topicId ? { ...item, questions: updatedQuestions } : item));
    updateDoc(doc(db, 'topics', topicId), { questions: updatedQuestions })
      .catch(e => console.error('Firestore update failed:', e));
  };

  const handleToggleBookmark = (topicId, questionId) => {
    const topic = topics.find(item => item.id === topicId);
    if (!topic) return;
    const updatedQuestions = topic.questions.map(question =>
      String(question.id) === String(questionId)
        ? { ...question, bookmarked: !question.bookmarked }
        : question
    );
    setTopics(topics.map(item => item.id === topicId ? { ...item, questions: updatedQuestions } : item));
    updateDoc(doc(db, 'topics', topicId), { questions: updatedQuestions })
      .catch(e => console.error('Firestore update failed:', e));
  };

  if (loading) {
    return <StudyLoader message="Syncing your study progress" />;
  }

  return (
    <Router>
      <ErrorBoundary>
        <ScrollToTop />
        <div className="app-main-wrapper" style={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: `calc(100vh / ${zoomLevel / 100})`,
          width: 'auto',
          minWidth: 0,
          background: 'transparent',
          color: 'var(--text-main)',
          zoom: `${zoomLevel}%`
        }}>
          <QuestionHistoryProvider topics={topics}>
          <Navbar topics={topics} />
          <CommandPalette
            topics={topics}
            onSearch={setSearchTerm}
            searchMode={searchMode}
            setSearchMode={setSearchMode}
          />
          <main className="study-workspace" style={{
            flex: 1,
            width: '100%',
            position: 'relative',
            padding: '1rem',
            minHeight: '100%',
            minWidth: 0
          }}>
            <NoteSuggestionsProvider topics={topics}>
            <GlobalTargetWidget topics={topics} />
            <Suspense fallback={<StudyLoader message="Loading page" />}>
            <Routes>
              <Route path="/" element={<HomePage topics={coreTopics} searchTerm={searchTerm} searchMode={searchMode} onToggleSolved={handleToggleSolved} onToggleBookmark={handleToggleBookmark} onSaveComment={handleSaveComment} />} />
              <Route path="/dashboard" element={<Navigate to="/" replace />} />
              <Route path="/gfg" element={<ErrorBoundary><GFGSheet topics={gfgTopics} searchTerm={searchTerm} searchMode={searchMode} onToggleSolved={handleToggleSolved} onToggleBookmark={handleToggleBookmark} onSaveComment={handleSaveComment} /></ErrorBoundary>} />
              <Route path="/topic/:id" element={<ErrorBoundary><TopicDetailRoute topics={topics} onToggleSolved={handleToggleSolved} onToggleBookmark={handleToggleBookmark} onSaveComment={handleSaveComment} /></ErrorBoundary>} />
              <Route path="/gfg/topic/:id" element={<ErrorBoundary><TopicDetailRoute topics={topics} onToggleSolved={handleToggleSolved} onToggleBookmark={handleToggleBookmark} onSaveComment={handleSaveComment} isGfgOrigin={true} /></ErrorBoundary>} />
              <Route path="/roadmap" element={<ErrorBoundary><Roadmap topics={topics} /></ErrorBoundary>} />
              <Route path="/bookmarks" element={<ErrorBoundary><BookmarkPage topics={topics} onToggleBookmark={handleToggleBookmark} onToggleSolved={handleToggleSolved} onSaveComment={handleSaveComment} /></ErrorBoundary>} />
              <Route path="/activity" element={<ErrorBoundary><ActivityTracker topics={topics} /></ErrorBoundary>} />
              <Route path="/plan" element={<ErrorBoundary><StudyPlan topics={topics} /></ErrorBoundary>} />
              <Route path="/review" element={<ErrorBoundary><WeeklyReview topics={coreTopics} /></ErrorBoundary>} />
              <Route path="/settings" element={<ErrorBoundary><SettingsPage /></ErrorBoundary>} />
              <Route path="/leetcode" element={<ErrorBoundary><LeetCodeSheet topics={coreTopics} searchTerm={searchTerm} searchMode={searchMode} onToggleSolved={handleToggleSolved} onToggleBookmark={handleToggleBookmark} onSaveComment={handleSaveComment} /></ErrorBoundary>} />
              <Route path="/hot150" element={<ErrorBoundary><Hot150Sheet topics={topics} searchTerm={searchTerm} searchMode={searchMode} onToggleSolved={handleToggleSolved} onToggleBookmark={handleToggleBookmark} onSaveComment={handleSaveComment} onAddQuestion={handleAddQuestion} /></ErrorBoundary>} />
              <Route path="/a2z-dsa" element={<ErrorBoundary><A2ZDsaSheet topics={coreTopics} onToggleSolved={handleToggleSolved} onImportSolvedQuestions={handleImportSolvedQuestions} onToggleBookmark={handleToggleBookmark} onSaveComment={handleSaveComment} /></ErrorBoundary>} />
            </Routes>
            </Suspense>
            </NoteSuggestionsProvider>
          </main>
          </QuestionHistoryProvider>
        </div>
      </ErrorBoundary>
    </Router>
  );
}

export default App;
