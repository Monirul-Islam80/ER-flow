import React from 'react';
import { UndoIcon, RedoIcon } from './icons';

interface HistoryControlsProps {
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const HistoryControls: React.FC<HistoryControlsProps> = ({ onUndo, onRedo, canUndo, canRedo }) => {
  return (
    <div className="absolute top-4 left-4 bg-gray-800 border border-gray-700 rounded-lg shadow-lg p-2 flex items-center space-x-2 z-10">
      <button
        onClick={onUndo}
        disabled={!canUndo}
        className="p-3 rounded-md transition-colors duration-200 text-gray-400 hover:bg-gray-700 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
        title="Undo (Ctrl+Z)"
      >
        <UndoIcon />
      </button>
      <button
        onClick={onRedo}
        disabled={!canRedo}
        className="p-3 rounded-md transition-colors duration-200 text-gray-400 hover:bg-gray-700 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
        title="Redo (Ctrl+Y)"
      >
        <RedoIcon />
      </button>
    </div>
  );
};

export default HistoryControls;