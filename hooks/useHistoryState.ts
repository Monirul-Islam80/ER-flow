import { useState, useCallback } from 'react';

export const useHistoryState = <T>(initialState: T) => {
  const [history, setHistory] = useState<T[]>([initialState]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const state = history[currentIndex];

  const setState = useCallback((action: T | ((prevState: T) => T)) => {
    const resolvedState = typeof action === 'function' ? (action as (prevState: T) => T)(state) : action;
    if (JSON.stringify(resolvedState) === JSON.stringify(state)) return;

    const newHistory = history.slice(0, currentIndex + 1);
    newHistory.push(resolvedState);
    setHistory(newHistory);
    setCurrentIndex(newHistory.length - 1);
  }, [history, currentIndex, state]);

  const replaceState = useCallback((action: T | ((prevState: T) => T)) => {
      const resolvedState = typeof action === 'function' ? (action as (prevState: T) => T)(state) : action;
      const newHistory = [...history];
      newHistory[currentIndex] = resolvedState;
      setHistory(newHistory);
  }, [history, currentIndex, state]);

  const undo = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  }, [currentIndex]);

  const redo = useCallback(() => {
    if (currentIndex < history.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  }, [currentIndex, history.length]);

  const canUndo = currentIndex > 0;
  const canRedo = currentIndex < history.length - 1;

  return { state, setState, replaceState, undo, redo, canUndo, canRedo };
};