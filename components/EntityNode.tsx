import React, { MouseEvent } from "react";
import { Entity } from "../types";

interface EntityNodeProps {
  entity: Entity;
  isSelected: boolean;
  selectedAttributeId: string | null;
  onClick: (e: MouseEvent, entityId: string, attributeId?: string) => void;
}

const ENTITY_HEADER_HEIGHT = 40;
const ATTRIBUTE_ROW_HEIGHT = 28;

const EntityNode: React.FC<EntityNodeProps> = ({
  entity,
  isSelected,
  selectedAttributeId,
  onClick,
}) => {
  const { backgroundColor, borderColor, textColor } = entity.styles;
  const strokeColor = isSelected ? "#3b82f6" : borderColor;

  return (
    <g
      transform={`translate(${entity.x}, ${entity.y})`}
      data-entity-id={entity.id}
      style={{ cursor: "grab" }}
      onClick={(e) => onClick(e, entity.id)}
    >
      <rect
        width={entity.width}
        height={entity.height}
        rx="5"
        fill={backgroundColor}
        stroke={strokeColor}
        strokeWidth={isSelected ? 2 : 1.5}
      />

      {entity.entityType === "weak" && (
        <rect
          x="4"
          y="4"
          width={entity.width - 8}
          height={entity.height - 8}
          rx="3"
          fill="none"
          stroke={strokeColor}
          strokeWidth={1}
        />
      )}

      <rect
        width={entity.width}
        height={ENTITY_HEADER_HEIGHT}
        fill={isSelected ? "#374151" : "#1f2937"}
        rx="5"
        ry="5"
      />
      <text
        x={entity.width / 2}
        y={ENTITY_HEADER_HEIGHT / 2}
        textAnchor="middle"
        dy=".3em"
        fill={textColor}
        fontWeight="bold"
        fontSize="16"
        pointerEvents="none"
      >
        {entity.text}
      </text>
      <line
        x1="0"
        y1={ENTITY_HEADER_HEIGHT}
        x2={entity.width}
        y2={ENTITY_HEADER_HEIGHT}
        stroke={borderColor}
        strokeWidth="1"
      />

      {entity.attributes.map((attr, index) => {
        const y = ENTITY_HEADER_HEIGHT + index * ATTRIBUTE_ROW_HEIGHT;
        const isAttrSelected = selectedAttributeId === attr.id;
        return (
          <g
            key={attr.id}
            data-attribute-id={attr.id}
            onClick={(e) => onClick(e, entity.id, attr.id)}
            style={{ cursor: "pointer" }}
          >
            <rect
              x="1"
              y={y}
              width={entity.width - 2}
              height={ATTRIBUTE_ROW_HEIGHT}
              fill={isAttrSelected ? "rgba(59, 130, 246, 0.3)" : "transparent"}
            />
            <text
              x="8"
              y={y + ATTRIBUTE_ROW_HEIGHT / 2}
              dy=".3em"
              fill={textColor}
              fontSize="12"
              pointerEvents="none"
            >
              <tspan fontWeight="bold">
                {attr.isPK ? "PK" : attr.isFK ? "FK" : "  "}
              </tspan>
              <tspan dx="12">{attr.name}</tspan>
            </text>
            <text
              x={entity.width - 8}
              y={y + ATTRIBUTE_ROW_HEIGHT / 2}
              dy=".3em"
              fill="#9ca3af"
              fontSize="11"
              textAnchor="end"
              pointerEvents="none"
            >
              {attr.dataType}
            </text>
          </g>
        );
      })}
    </g>
  );
};

export default EntityNode;
