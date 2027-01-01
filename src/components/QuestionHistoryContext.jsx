import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getApps, initializeApp } from 'firebase/app';
import { doc, getFirestore, onSnapshot } from 'firebase/firestore';
import { buildQuestionHistory } from '../utils/questionHistory';

const firebaseConfig = {
    apiKey: 'AIzaSyBQF_MD3goWyEdF-CLKbIS6yStN9yD_ypg', authDomain: 'dsa-450-4fa5e.firebaseapp.com',
    projectId: 'dsa-450-4fa5e', storageBucket: 'dsa-450-4fa5e.firebasestorage.app',
    messagingSenderId: '363783581030', appId: '1:363783581030:web:4b354091054db1c151eca7', measurementId: 'G-5E57MSK5ZL'
};
const app = getApps().find(item => item.name === 'a2z_dsa') || initializeApp(firebaseConfig, 'a2z_dsa');
const db = getFirestore(app);
const QuestionHistoryContext = createContext({ questionHistory: [], a2zCompleted: {}, a2zSubmissions: [], a2zHistoryReady: false });

export function QuestionHistoryProvider({ topics, children }) {
    const [a2zCompleted, setA2zCompleted] = useState({});
    const [a2zSubmissions, setA2zSubmissions] = useState([]);
    const [a2zHistoryReady, setA2zHistoryReady] = useState(false);

    useEffect(() => onSnapshot(doc(db, 'users', 'shared_global_user'), snapshot => {
        const data = snapshot.exists() ? snapshot.data() : {};
        setA2zCompleted(data.completed || {});
        setA2zSubmissions(data.submissions || []);
        setA2zHistoryReady(true);
    }, error => {
        console.warn('Could not load shared question and video history:', error);
        setA2zHistoryReady(true);
    }), []);

    const questionHistory = useMemo(() => buildQuestionHistory(topics, a2zSubmissions), [topics, a2zSubmissions]);
    const value = useMemo(() => ({ questionHistory, a2zCompleted, a2zSubmissions, a2zHistoryReady }), [questionHistory, a2zCompleted, a2zSubmissions, a2zHistoryReady]);
    return <QuestionHistoryContext.Provider value={value}>{children}</QuestionHistoryContext.Provider>;
}

export function useQuestionHistory() {
    return useContext(QuestionHistoryContext);
}
