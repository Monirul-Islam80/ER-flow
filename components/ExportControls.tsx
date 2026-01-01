import React from "react";
import { SaveIcon, ImageIcon, UploadIcon } from "./icons";

interface ExportControlsProps {
  onExport: (type: "json" | "svg") => void;
  onImport: () => void;
}

const ExportControls: React.FC<ExportControlsProps> = ({
  onExport,
  onImport,
}) => {
  return (
    <div className="absolute top-4 right-4 bg-gray-800 border border-gray-700 rounded-lg shadow-lg p-2 flex items-center space-x-1 z-10">
      <button
        onClick={onImport}
        className="p-3 rounded-md transition-colors duration-200 text-gray-400 hover:bg-gray-700 hover:text-white"
        title="Import from JSON"
      >
        <UploadIcon />
      </button>
      <button
        onClick={() => onExport("json")}
        className="p-3 rounded-md transition-colors duration-200 text-gray-400 hover:bg-gray-700 hover:text-white"
        title="Export as JSON"
      >
        <SaveIcon />
      </button>
      <button
        onClick={() => onExport("svg")}
        className="p-3 rounded-md transition-colors duration-200 text-gray-400 hover:bg-gray-700 hover:text-white"
        title="Export as SVG Image"
      >
        <ImageIcon />
      </button>
    </div>
  );
};

export default ExportControls;
