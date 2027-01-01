import { createContext, useContext } from 'react';

export const NoteSuggestionsContext = createContext([]);
export const useNoteSuggestions = () => useContext(NoteSuggestionsContext);
