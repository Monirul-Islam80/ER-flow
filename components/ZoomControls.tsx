import React from 'react';
import { ZoomInIcon, ZoomOutIcon, ZoomResetIcon, FitViewIcon } from './icons';

interface ZoomControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  onFitView: () => void;
  zoomLevel: number;
}

const ZoomControls: React.FC<ZoomControlsProps> = ({ onZoomIn, onZoomOut, onReset, onFitView, zoomLevel }) => {
  return (
    <div className="absolute bottom-4 right-4 bg-gray-800 border border-gray-700 rounded-lg shadow-lg p-2 flex items-center space-x-1 z-10">
      <button
        onClick={onZoomOut}
        className="p-2 rounded-md transition-colors duration-200 text-gray-400 hover:bg-gray-700 hover:text-white"
        title="Zoom Out"
      >
        <ZoomOutIcon />
      </button>
      <button 
        onClick={onReset}
        className="px-3 py-2 text-sm text-gray-300 bg-gray-700 rounded-md hover:bg-gray-600"
        title="Reset Zoom"
      >
        {Math.round(zoomLevel * 100)}%
      </button>
      <button
        onClick={onZoomIn}
        className="p-2 rounded-md transition-colors duration-200 text-gray-400 hover:bg-gray-700 hover:text-white"
        title="Zoom In"
      >
        <ZoomInIcon />
      </button>
      <button
        onClick={onFitView}
        className="p-2 rounded-md transition-colors duration-200 text-gray-400 hover:bg-gray-700 hover:text-white"
        title="Fit View"
      >
        <FitViewIcon />
      </button>
    </div>
  );
};

export default ZoomControls;