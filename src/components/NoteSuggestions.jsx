import React, { createContext, useContext, useMemo } from 'react';

const NoteSuggestionsContext = createContext([]);

export function NoteSuggestionsProvider({ topics, children }) {
    const suggestions = useMemo(() => {
        const groups = new Map();
        topics.forEach(topic => topic.questions?.forEach(question => {
            const text = question.comment?.trim();
            if (!text) return;
            const key = text.replace(/\r\n/g, '\n');
            if (!groups.has(key)) groups.set(key, { text, questions: new Set() });
            const questionKey = question.leetcodeLink || question.title?.trim().toLowerCase() || topic.id + ':' + question.id;
            groups.get(key).questions.add(questionKey);
        }));
        return Array.from(groups.values())
            .filter(group => group.questions.size > 3)
            .map(group => ({ text: group.text, count: group.questions.size }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
    }, [topics]);
    return <NoteSuggestionsContext.Provider value={suggestions}>{children}</NoteSuggestionsContext.Provider>;
}

export const useNoteSuggestions = () => useContext(NoteSuggestionsContext);
