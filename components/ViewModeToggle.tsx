import React from 'react';

interface ViewModeToggleProps {
  viewMode: 'list' | 'classic';
  setViewMode: (mode: 'list' | 'classic') => void;
}

const ViewModeToggle: React.FC<ViewModeToggleProps> = ({ viewMode, setViewMode }) => {
  return (
    <div className="absolute bottom-4 left-4 bg-gray-800 border border-gray-700 rounded-lg shadow-lg p-1 flex items-center space-x-1 z-10">
      <button
        onClick={() => setViewMode('list')}
        className={`px-3 py-1 text-sm rounded-md transition-colors ${
          viewMode === 'list' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-700'
        }`}
        title="View attributes as a list inside the entity"
      >
        List
      </button>      
      <button
        onClick={() => setViewMode('classic')}
        className={`px-3 py-1 text-sm rounded-md transition-colors ${
          viewMode === 'classic' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-700'
        }`}
        title="View attributes as separate shapes (Chen notation)"
      >
        Classic
      </button>
    </div>
  );
};

export default ViewModeToggle;
