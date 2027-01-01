import { createContext, useContext } from 'react';

export const QuestionHistoryContext = createContext({
    questionHistory: [],
    a2zCompleted: {},
    a2zSubmissions: [],
    a2zHistoryReady: false
});

export function useQuestionHistory() {
    return useContext(QuestionHistoryContext);
}
