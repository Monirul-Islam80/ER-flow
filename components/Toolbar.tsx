import React from "react";
import { Tool } from "../types";
import { EntityIcon, RelationshipIcon, SelectIcon } from "./icons";

interface ToolbarProps {
  activeTool: Tool;
  setActiveTool: (tool: Tool) => void;
}

const tools = [
  { id: Tool.SELECT, icon: SelectIcon, name: "Select" },
  { id: Tool.ENTITY, icon: EntityIcon, name: "Entity" },
  { id: Tool.RELATIONSHIP, icon: RelationshipIcon, name: "Relationship" },
];

const Toolbar: React.FC<ToolbarProps> = ({ activeTool, setActiveTool }) => {
  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-gray-800 border border-gray-700 rounded-lg shadow-lg p-2 flex items-center space-x-2 z-10">
      {tools.map((tool) => (
        <button
          key={tool.id}
          onClick={() => setActiveTool(tool.id)}
          className={`p-3 rounded-md transition-colors duration-200 ${
            activeTool === tool.id
              ? "bg-blue-600 text-white"
              : "text-gray-400 hover:bg-gray-700 hover:text-white"
          }`}
          title={tool.name}
        >
          <tool.icon />
        </button>
      ))}
    </div>
  );
};

export default Toolbar;
