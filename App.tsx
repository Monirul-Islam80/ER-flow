import React, {
  useState,
  useRef,
  MouseEvent,
  useCallback,
  useEffect,
  useMemo,
} from "react";
import {
  Entity,
  Relationship,
  Tool,
  Point,
  Element,
  Cardinality,
  AttributeDetail,
  DiagramState,
} from "./types";
import Toolbar from "./components/Toolbar";
import PropertiesPanel from "./components/PropertiesPanel";
import ZoomControls from "./components/ZoomControls";
import EntityNode from "./components/EntityNode";
import ExportControls from "./components/ExportControls";
import HistoryControls from "./components/HistoryControls";
import ViewModeToggle from "./components/ViewModeToggle";
import { useHistoryState } from "./hooks/useHistoryState";

const GRID_SIZE = 20;
const ENTITY_HEADER_HEIGHT = 40;
const ATTRIBUTE_ROW_HEIGHT = 28;

const ATTR_RX = 80;
const ATTR_RY = 40;
const ATTR_INITIAL_X_OFFSET = 150;
const ATTR_INITIAL_Y_SPACING = 100;

const App: React.FC = () => {
  const {
    state: diagramState,
    setState: setDiagramState,
    replaceState: replaceDiagramState,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useHistoryState<DiagramState>({
    entities: [],
    relationships: [],
  });
  const { entities, relationships } = diagramState;

  const [activeTool, setActiveTool] = useState<Tool>(Tool.SELECT);
  const [viewMode, setViewMode] = useState<"list" | "classic">("list");

  const [selectedElementId, setSelectedElementId] = useState<string | null>(
    null
  );
  const [selectedAttributeId, setSelectedAttributeId] = useState<string | null>(
    null
  );

  const [draggedItem, setDraggedItem] = useState<{
    type: "entity" | "attribute";
    id: string;
    parentId?: string;
  } | null>(null);
  const [dragOffset, setDragOffset] = useState<Point>({ x: 0, y: 0 });

  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Point>({ x: 0, y: 0 });
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);

  const [drawingRelationship, setDrawingRelationship] = useState<{
    fromEntity: string;
    fromAttribute: string;
    to: Point;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let needsUpdate = false;
    const newEntities = entities.map((entity) => {
      let hasMissingPositions = entity.attributes.some(
        (a) => a.classicX === undefined || a.classicY === undefined
      );
      if (!hasMissingPositions) return entity;

      needsUpdate = true;
      let maxY = -Infinity;
      entity.attributes.forEach((a) => {
        if (a.classicY !== undefined && a.classicY > maxY) {
          maxY = a.classicY;
        }
      });
      if (maxY === -Infinity) maxY = -ATTR_INITIAL_Y_SPACING;

      const updatedAttributes = entity.attributes.map((attr) => {
        if (attr.classicX !== undefined && attr.classicY !== undefined)
          return attr;
        maxY += ATTR_INITIAL_Y_SPACING;
        return {
          ...attr,
          classicX: entity.width + ATTR_INITIAL_X_OFFSET,
          classicY: maxY,
        };
      });
      return { ...entity, attributes: updatedAttributes };
    });

    if (needsUpdate) {
      setDiagramState((prev) => ({ ...prev, entities: newEntities }));
    }
  }, [entities, setDiagramState]);

  const getSVGPoint = (e: MouseEvent | React.WheelEvent): Point => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const svgP = pt.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
    return { x: (svgP.x - pan.x) / zoom, y: (svgP.y - pan.y) / zoom };
  };

  const addEntity = (pos: Point) => {
    const newAttribute: AttributeDetail = {
      id: `attr_${Date.now()}`,
      name: "id",
      dataType: "INT",
      isPK: true,
      isFK: false,
      isNullable: false,
      isUnique: true,
      attributeType: "simple",
      classicX: 200 + ATTR_INITIAL_X_OFFSET,
      classicY: ENTITY_HEADER_HEIGHT / 2,
    };
    const newEntity: Entity = {
      type: "entity",
      id: `entity_${Date.now()}`,
      text: "NewEntity",
      x: Math.round(pos.x / GRID_SIZE) * GRID_SIZE,
      y: Math.round(pos.y / GRID_SIZE) * GRID_SIZE,
      width: 200,
      height: ENTITY_HEADER_HEIGHT + ATTRIBUTE_ROW_HEIGHT,
      styles: {
        backgroundColor: "#1f2937",
        borderColor: "#4b5563",
        textColor: "#e5e7eb",
      },
      attributes: [newAttribute],
      entityType: "strong",
    };
    setDiagramState((prev) => ({
      ...prev,
      entities: [...prev.entities, newEntity],
    }));
    setSelectedElementId(newEntity.id);
    setSelectedAttributeId(null);
    setActiveTool(Tool.SELECT);
  };

  const handleMouseDown = (e: MouseEvent) => {
    const pos = getSVGPoint(e);
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      e.preventDefault();
      return;
    }

    const target = e.target as SVGElement;
    const entityElement = target.closest("[data-entity-id]");
    const attributeElement = target.closest("[data-attribute-id]");
    const relationshipId = target
      .closest("[data-relationship-id]")
      ?.getAttribute("data-relationship-id");

    const entityId = entityElement?.getAttribute("data-entity-id");
    const attributeId = attributeElement?.getAttribute("data-attribute-id");
    const parentId = attributeElement?.getAttribute("data-attribute-parent-id");

    if (activeTool === Tool.SELECT) {
      if (attributeId && parentId && viewMode === "classic") {
        setSelectedElementId(parentId);
        setSelectedAttributeId(attributeId);
        setDraggedItem({
          type: "attribute",
          id: attributeId,
          parentId: parentId,
        });
        const entity = entities.find((en) => en.id === parentId)!;
        const attribute = entity.attributes.find((a) => a.id === attributeId)!;
        const absAttrX = entity.x + (attribute.classicX || 0);
        const absAttrY = entity.y + (attribute.classicY || 0);
        setDragOffset({ x: pos.x - absAttrX, y: pos.y - absAttrY });
      } else if (entityId) {
        setSelectedElementId(entityId);
        setSelectedAttributeId(
          viewMode === "list" ? attributeId ?? null : null
        );
        const element = entities.find((s) => s.id === entityId)!;
        setDraggedItem({ type: "entity", id: entityId });
        setDragOffset({ x: pos.x - element.x, y: pos.y - element.y });
      } else if (relationshipId) {
        setSelectedElementId(relationshipId);
        setSelectedAttributeId(null);
      }
    } else if (
      activeTool === Tool.RELATIONSHIP &&
      attributeId &&
      (entityId || parentId)
    ) {
      const sourceEntityId = entityId || parentId!;
      setDrawingRelationship({
        fromEntity: sourceEntityId,
        fromAttribute: attributeId,
        to: pos,
      });
    }
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
      return;
    }
    const pos = getSVGPoint(e);
    if (draggedItem) {
      if (draggedItem.type === "entity") {
        const newX = Math.round((pos.x - dragOffset.x) / GRID_SIZE) * GRID_SIZE;
        const newY = Math.round((pos.y - dragOffset.y) / GRID_SIZE) * GRID_SIZE;
        replaceDiagramState((prev) => ({
          ...prev,
          entities: prev.entities.map((s) =>
            s.id === draggedItem.id ? { ...s, x: newX, y: newY } : s
          ),
        }));
      } else if (draggedItem.type === "attribute" && draggedItem.parentId) {
        const parentEntity = entities.find(
          (en) => en.id === draggedItem.parentId
        );
        if (parentEntity) {
          const newClassicX = pos.x - dragOffset.x - parentEntity.x;
          const newClassicY = pos.y - dragOffset.y - parentEntity.y;
          replaceDiagramState((prev) => ({
            ...prev,
            entities: prev.entities.map((en) =>
              en.id === draggedItem.parentId
                ? {
                    ...en,
                    attributes: en.attributes.map((a) =>
                      a.id === draggedItem.id
                        ? { ...a, classicX: newClassicX, classicY: newClassicY }
                        : a
                    ),
                  }
                : en
            ),
          }));
        }
      }
    } else if (drawingRelationship) {
      setDrawingRelationship((prev) => (prev ? { ...prev, to: pos } : null));
    }
  };

  const handleMouseUp = (e: MouseEvent) => {
    const pos = getSVGPoint(e);
    const target = e.target as SVGElement;
    const attributeElement = target.closest("[data-attribute-id]");
    const toAttributeId = attributeElement?.getAttribute("data-attribute-id");
    const toEntityId =
      attributeElement?.getAttribute("data-attribute-parent-id") ??
      target.closest("[data-entity-id]")?.getAttribute("data-entity-id");

    if (drawingRelationship && toEntityId && toAttributeId) {
      if (drawingRelationship.fromEntity !== toEntityId) {
        const newRelationship: Relationship = {
          id: `rel_${Date.now()}`,
          fromEntity: drawingRelationship.fromEntity,
          toEntity: toEntityId,
          fromAttribute: drawingRelationship.fromAttribute,
          toAttribute: toAttributeId,
          text: "relates",
          fromCardinality: Cardinality.ONE,
          toCardinality: Cardinality.MANY,
          relationshipType: "normal",
          fromParticipation: "partial",
          toParticipation: "partial",
        };
        setDiagramState((prev) => ({
          ...prev,
          relationships: [...prev.relationships, newRelationship],
        }));
        setSelectedElementId(newRelationship.id);
        setSelectedAttributeId(null);
      }
    }

    if (draggedItem) {
      setDiagramState(diagramState);
    }

    setIsPanning(false);
    setDraggedItem(null);
    setDrawingRelationship(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!svgRef.current) return;
    const zoomFactor = 1.1,
      { deltaY } = e;
    const newZoom = deltaY < 0 ? zoom * zoomFactor : zoom / zoomFactor;
    const clampedZoom = Math.max(0.2, Math.min(5, newZoom));
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const screenToSvg = pt.matrixTransform(
      svgRef.current.getScreenCTM()!.inverse()
    );
    setPan({
      x: screenToSvg.x - (screenToSvg.x - pan.x) * (clampedZoom / zoom),
      y: screenToSvg.y - (screenToSvg.y - pan.y) * (clampedZoom / zoom),
    });
    setZoom(clampedZoom);
  };

  const handleCanvasClick = (e: MouseEvent) => {
    const pos = getSVGPoint(e);
    const target = e.target as SVGElement;
    if (activeTool === Tool.ENTITY) {
      addEntity(pos);
    } else if (
      !target.closest("[data-entity-id]") &&
      !target.closest("[data-relationship-id]") &&
      !target.closest("[data-attribute-id]")
    ) {
      setSelectedElementId(null);
      setSelectedAttributeId(null);
    }
  };

  const handleElementClick = (
    e: MouseEvent,
    elementId: string,
    attributeId?: string | null
  ) => {
    e.stopPropagation();
    if (activeTool === Tool.SELECT) {
      setSelectedElementId(elementId);
      setSelectedAttributeId(attributeId || null);
    }
  };

  const handleDelete = useCallback(
    (id: string) => {
      setDiagramState((prev) => ({
        entities: prev.entities.filter((s) => s.id !== id),
        relationships: prev.relationships.filter(
          (r) => r.id !== id && r.fromEntity !== id && r.toEntity !== id
        ),
      }));
      if (selectedElementId === id) {
        setSelectedElementId(null);
        setSelectedAttributeId(null);
      }
    },
    [selectedElementId, setDiagramState]
  );

  const handleUpdateElement = (
    id: string,
    updates: Partial<Entity | Relationship>
  ) => {
    setDiagramState((prev) => ({
      ...prev,
      entities: prev.entities.map((s) =>
        s.id === id ? ({ ...s, ...updates } as Entity) : s
      ),
      relationships: prev.relationships.map((r) =>
        r.id === id ? ({ ...r, ...updates } as Relationship) : r
      ),
    }));
  };

  const handleUpdateAttribute = (
    entityId: string,
    attributeId: string,
    updates: Partial<AttributeDetail>
  ) => {
    setDiagramState((prev) => ({
      ...prev,
      entities: prev.entities.map((e) =>
        e.id === entityId
          ? {
              ...e,
              attributes: e.attributes.map((a) =>
                a.id === attributeId ? { ...a, ...updates } : a
              ),
            }
          : e
      ),
    }));
  };

  const handleAddAttribute = (entityId: string) => {
    setDiagramState((prev) => ({
      ...prev,
      entities: prev.entities.map((e) => {
        if (e.id !== entityId) return e;
        const lastAttr = e.attributes[e.attributes.length - 1];
        const newClassicY = (lastAttr?.classicY ?? 0) + ATTR_INITIAL_Y_SPACING;
        const newClassicX =
          lastAttr?.classicX ?? e.width + ATTR_INITIAL_X_OFFSET;

        const newAttr: AttributeDetail = {
          id: `attr_${Date.now()}`,
          name: "new_column",
          dataType: "VARCHAR(255)",
          isPK: false,
          isFK: false,
          isNullable: true,
          isUnique: false,
          attributeType: "simple",
          classicX: newClassicX,
          classicY: newClassicY,
        };

        const newAttributes = [...e.attributes, newAttr];
        return {
          ...e,
          attributes: newAttributes,
          height:
            ENTITY_HEADER_HEIGHT + newAttributes.length * ATTRIBUTE_ROW_HEIGHT,
        };
      }),
    }));
  };

  const handleDeleteAttribute = (entityId: string, attributeId: string) => {
    setDiagramState((prev) => {
      const newRelationships = prev.relationships.filter(
        (r) => r.fromAttribute !== attributeId && r.toAttribute !== attributeId
      );
      const newEntities = prev.entities.map((e) => {
        if (e.id !== entityId) return e;
        const newAttributes = e.attributes.filter((a) => a.id !== attributeId);
        return {
          ...e,
          attributes: newAttributes,
          height:
            ENTITY_HEADER_HEIGHT + newAttributes.length * ATTRIBUTE_ROW_HEIGHT,
        };
      });
      if (selectedAttributeId === attributeId) setSelectedAttributeId(null);
      return {
        ...prev,
        entities: newEntities,
        relationships: newRelationships,
      };
    });
  };

  const handleUndo = useCallback(() => undo(), [undo]);
  const handleRedo = useCallback(() => redo(), [redo]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === "z") {
          e.preventDefault();
          handleUndo();
        } else if (e.key === "y") {
          e.preventDefault();
          handleRedo();
        }
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedAttributeId && selectedElementId) {
          handleDeleteAttribute(selectedElementId, selectedAttributeId);
        } else if (selectedElementId) {
          handleDelete(selectedElementId);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    selectedElementId,
    selectedAttributeId,
    handleDelete,
    handleDeleteAttribute,
    handleUndo,
    handleRedo,
  ]);

  const selectedElement =
    entities.find((s) => s.id === selectedElementId) ||
    relationships.find((r) => r.id === selectedElementId) ||
    null;
  const selectedAttribute =
    selectedElement && "attributes" in selectedElement
      ? (selectedElement as Entity).attributes.find(
          (a) => a.id === selectedAttributeId
        ) || null
      : null;

  const getLineIntersectionWithRect = (
    rect: { x: number; y: number; width: number; height: number },
    externalPoint: Point
  ): Point => {
    const { x, y, width, height } = rect;
    const cx = x + width / 2;
    const cy = y + height / 2;
    const dx = externalPoint.x - cx;
    const dy = externalPoint.y - cy;
    const w_2 = width / 2;
    const h_2 = height / 2;

    if (Math.abs(dx) < 1e-6) return { x: cx, y: cy + Math.sign(dy) * h_2 };
    if (Math.abs(dy) < 1e-6) return { x: cx + Math.sign(dx) * w_2, y: cy };

    const t_x = w_2 / Math.abs(dx);
    const t_y = h_2 / Math.abs(dy);

    if (t_x < t_y) {
      return { x: cx + Math.sign(dx) * w_2, y: cy + dy * t_x };
    } else {
      return { x: cx + dx * t_y, y: cy + Math.sign(dy) * h_2 };
    }
  };

  const getEllipseIntersection = (
    shape: { x: number; y: number; rx: number; ry: number },
    externalPoint: Point
  ): Point => {
    const { x: cx, y: cy, rx, ry } = shape;
    const { x: ex, y: ey } = externalPoint;
    const dx = ex - cx,
      dy = ey - cy;
    if (dx === 0 && dy === 0) return { x: cx, y: cy };

    if (Math.abs(dx) < 0.001) {
      return { x: cx, y: cy + (dy < 0 ? -ry : ry) };
    }
    const m = dy / dx;
    const x =
      Math.sqrt(1 / (1 / (rx * rx) + (m * m) / (ry * ry))) * (dx < 0 ? -1 : 1);
    return { x: cx + x, y: cy + m * x };
  };

  const getDiamondPoints = (center: Point, width: number, height: number) => {
    return `M ${center.x} ${center.y - height / 2} L ${center.x + width / 2} ${
      center.y
    } L ${center.x} ${center.y + height / 2} L ${center.x - width / 2} ${
      center.y
    } Z`;
  };

  const classicViewAttributes = useMemo(() => {
    if (viewMode !== "classic") return [];

    return entities.flatMap((entity) => {
      return entity.attributes.map((attr) => {
        const shapeCenter: Point = {
          x: entity.x + (attr.classicX || 0),
          y: entity.y + (attr.classicY || 0),
        };
        const entityRectForIntersect = {
          x: entity.x,
          y: entity.y,
          width: entity.width,
          height: ENTITY_HEADER_HEIGHT,
        };
        const startPoint = getLineIntersectionWithRect(
          entityRectForIntersect,
          shapeCenter
        );
        const endPoint = getEllipseIntersection(
          { ...shapeCenter, rx: ATTR_RX, ry: ATTR_RY },
          entityRectForIntersect
        );

        return {
          id: attr.id,
          parentId: entity.id,
          shape: { ...shapeCenter, rx: ATTR_RX, ry: ATTR_RY, ...attr },
          line: {
            x1: startPoint.x,
            y1: startPoint.y,
            x2: endPoint.x,
            y2: endPoint.y,
          },
        };
      });
    });
  }, [viewMode, entities]);

  const getEntityRectForRelationship = (entity: Entity) => {
    if (viewMode === "list") return entity;
    return { ...entity, height: ENTITY_HEADER_HEIGHT };
  };

  const handleFitView = () => {
    if (entities.length === 0 || !svgRef.current) return;
    const { width, height } = svgRef.current.getBoundingClientRect();
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;

    const allElements = [
      ...entities.map((e) => ({
        ...e,
        height: viewMode === "classic" ? ENTITY_HEADER_HEIGHT : e.height,
      })),
      ...classicViewAttributes.map((attr) => ({
        x: attr.shape.x - attr.shape.rx,
        y: attr.shape.y - attr.shape.ry,
        width: attr.shape.rx * 2,
        height: attr.shape.ry * 2,
      })),
    ];

    allElements.forEach((e) => {
      minX = Math.min(minX, e.x);
      minY = Math.min(minY, e.y);
      maxX = Math.max(maxX, e.x + (e.width || 0));
      maxY = Math.max(maxY, e.y + (e.height || 0));
    });
    const contentWidth = maxX - minX,
      contentHeight = maxY - minY;
    if (contentWidth <= 0 || contentHeight <= 0) return;
    const padding = 50;
    const zoomX = width / (contentWidth + padding * 2),
      zoomY = height / (contentHeight + padding * 2);
    const newZoom = Math.min(1.5, zoomX, zoomY);
    setZoom(newZoom);
    setPan({
      x: (width - contentWidth * newZoom) / 2 - minX * newZoom,
      y: (height - contentHeight * newZoom) / 2 - minY * newZoom,
    });
  };

  const handleExport = (type: "json" | "svg") => {
    if (type === "json") {
      const data = JSON.stringify(diagramState, null, 2);
      const blob = new Blob([data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "diagram.json";
      a.click();
      URL.revokeObjectURL(url);
    } else if (type === "svg" && svgRef.current) {
      const svgData = new XMLSerializer().serializeToString(svgRef.current);
      const blob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "diagram.svg";
      a.click();
      URL.revokeObjectURL(url);
    }
  };
  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);

        const entities = (data.entities ?? []).map((entity: any) => ({
          type: "entity",
          entityType: entity.entityType ?? "strong",

          x: entity.x ?? 0,
          y: entity.y ?? 0,
          width: entity.width ?? 200,
          height:
            entity.height ??
            ENTITY_HEADER_HEIGHT +
              (entity.attributes?.length ?? 1) * ATTRIBUTE_ROW_HEIGHT,

          styles: {
            backgroundColor: entity.styles?.backgroundColor ?? "#1f2937",
            borderColor: entity.styles?.borderColor ?? "#4b5563",
            textColor: entity.styles?.textColor ?? "#e5e7eb",
          },

          attributes:
            entity.attributes?.length > 0
              ? entity.attributes.map((attr: any) => ({
                  id: attr.id ?? `attr_${Date.now()}`,
                  name: attr.name ?? "id",
                  dataType: attr.dataType ?? "INT",
                  isPK: attr.isPK ?? false,
                  isFK: attr.isFK ?? false,
                  isNullable: attr.isNullable ?? false,
                  isUnique: attr.isUnique ?? false,
                  attributeType: attr.attributeType ?? "simple",
                  classicX: attr.classicX ?? 200 + ATTR_INITIAL_X_OFFSET,
                  classicY: attr.classicY ?? ENTITY_HEADER_HEIGHT / 2,
                }))
              : [
                  {
                    id: `attr_${Date.now()}`,
                    name: "id",
                    dataType: "INT",
                    isPK: true,
                    isFK: false,
                    isNullable: false,
                    isUnique: true,
                    attributeType: "simple",
                    classicX: 200 + ATTR_INITIAL_X_OFFSET,
                    classicY: ENTITY_HEADER_HEIGHT / 2,
                  },
                ],

          ...entity, 
        }));

        setDiagramState({
          entities,
          relationships: data.relationships ?? [],
        });
      } catch (err) {
        console.error("Invalid JSON file", err);
      }
    };

    reader.readAsText(file);
    event.target.value = "";
  };

  const getDrawingRelationshipStartPoint = () => {
    if (!drawingRelationship) return { x: 0, y: 0 };
    const { fromEntity, fromAttribute } = drawingRelationship;
    const entity = entities.find((e) => e.id === fromEntity);
    if (!entity) return { x: 0, y: 0 };

    if (viewMode === "list") {
      const attrIndex = entity.attributes.findIndex(
        (a) => a.id === fromAttribute
      );
      const y =
        entity.y +
        ENTITY_HEADER_HEIGHT +
        attrIndex * ATTRIBUTE_ROW_HEIGHT +
        ATTRIBUTE_ROW_HEIGHT / 2;
      const lineStart = { x: entity.x + entity.width, y };
      return getLineIntersectionWithRect(entity, drawingRelationship.to);
    } else {
      const attribute = entity.attributes.find((a) => a.id === fromAttribute);
      if (attribute) {
        const absAttrCenter = {
          x: entity.x + (attribute.classicX || 0),
          y: entity.y + (attribute.classicY || 0),
          rx: ATTR_RX,
          ry: ATTR_RY,
        };
        return getEllipseIntersection(absAttrCenter, drawingRelationship.to);
      }
    }
    return getLineIntersectionWithRect(
      getEntityRectForRelationship(entity),
      drawingRelationship.to
    );
  };

  return (
    <div className="flex h-screen w-screen bg-gray-900 text-white font-sans overflow-hidden">
      <HistoryControls
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={canUndo}
        canRedo={canRedo}
      />
      <Toolbar activeTool={activeTool} setActiveTool={setActiveTool} />
      <ViewModeToggle viewMode={viewMode} setViewMode={setViewMode} />

      <input
        type="file"
        ref={importFileRef}
        onChange={handleImport}
        accept=".json"
        style={{ display: "none" }}
      />

      <div className="flex-grow h-full flex flex-col items-center justify-center relative">
        <svg
          ref={svgRef}
          className="w-full h-full"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onClick={handleCanvasClick}
          onWheel={handleWheel}
          style={{
            cursor: isPanning
              ? "grabbing"
              : activeTool === Tool.ENTITY
              ? "crosshair"
              : "default",
          }}
        >
          <defs>
            <pattern
              id="grid"
              width={GRID_SIZE}
              height={GRID_SIZE}
              patternUnits="userSpaceOnUse"
            >
              <path
                d={`M ${GRID_SIZE} 0 L 0 0 0 ${GRID_SIZE}`}
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="0.5"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {relationships.map((rel) => {
              const fromEntity = entities.find((e) => e.id === rel.fromEntity);
              const toEntity = entities.find((e) => e.id === rel.toEntity);
              if (!fromEntity || !toEntity) return null;

              const fromEntityRect = getEntityRectForRelationship(fromEntity);
              const toEntityRect = getEntityRectForRelationship(toEntity);

              const fromCenter = {
                x: fromEntityRect.x + fromEntityRect.width / 2,
                y: fromEntityRect.y + fromEntityRect.height / 2,
              };
              const toCenter = {
                x: toEntityRect.x + toEntityRect.width / 2,
                y: toEntityRect.y + toEntityRect.height / 2,
              };
              const midPoint = {
                x: (fromCenter.x + toCenter.x) / 2,
                y: (fromCenter.y + toCenter.y) / 2,
              };

              const diamondWidth = 100;
              const diamondHeight = 60;
              const diamondPoints = getDiamondPoints(
                midPoint,
                diamondWidth,
                diamondHeight
              );
              const diamondRect = {
                x: midPoint.x - diamondWidth / 2,
                y: midPoint.y - diamondHeight / 2,
                width: diamondWidth,
                height: diamondHeight,
              };

              const startPoint = getLineIntersectionWithRect(
                fromEntityRect,
                midPoint
              );
              const endPoint = getLineIntersectionWithRect(
                toEntityRect,
                midPoint
              );

              const lineToDiamondStart = getLineIntersectionWithRect(
                diamondRect,
                fromCenter
              );
              const lineFromDiamondEnd = getLineIntersectionWithRect(
                diamondRect,
                toCenter
              );

              const isRelSelected = selectedElementId === rel.id;
              const strokeColor = isRelSelected ? "#3b82f6" : "#9ca3af";

              return (
                <g
                  key={rel.id}
                  data-relationship-id={rel.id}
                  onClick={(e) => handleElementClick(e, rel.id)}
                >
                  <line
                    x1={startPoint.x}
                    y1={startPoint.y}
                    x2={lineToDiamondStart.x}
                    y2={lineToDiamondStart.y}
                    stroke={strokeColor}
                    strokeWidth={rel.fromParticipation === "total" ? 3 : 1.5}
                  />
                  <line
                    x1={lineFromDiamondEnd.x}
                    y1={lineFromDiamondEnd.y}
                    x2={endPoint.x}
                    y2={endPoint.y}
                    stroke={strokeColor}
                    strokeWidth={rel.toParticipation === "total" ? 3 : 1.5}
                  />

                  <path
                    d={diamondPoints}
                    fill="#1f2937"
                    stroke={strokeColor}
                    strokeWidth={isRelSelected ? 2.5 : 1.5}
                  />
                  {rel.relationshipType === "identifying" && (
                    <path
                      d={getDiamondPoints(
                        midPoint,
                        diamondWidth - 10,
                        diamondHeight - 10
                      )}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={1.5}
                    />
                  )}

                  <text
                    x={midPoint.x}
                    y={midPoint.y}
                    textAnchor="middle"
                    dy=".3em"
                    fill="#e5e7eb"
                    fontSize="14"
                  >
                    {rel.text}
                  </text>

                  <text
                    x={(lineToDiamondStart.x + startPoint.x) / 2 + 10}
                    y={(lineToDiamondStart.y + startPoint.y) / 2}
                    fill="#e5e7eb"
                    fontSize="12"
                  >
                    {rel.fromCardinality === Cardinality.ONE ? "1" : "N"}
                  </text>
                  <text
                    x={(lineFromDiamondEnd.x + endPoint.x) / 2 - 10}
                    y={(lineFromDiamondEnd.y + endPoint.y) / 2}
                    fill="#e5e7eb"
                    fontSize="12"
                  >
                    {rel.toCardinality === Cardinality.ONE ? "1" : "M"}
                  </text>
                </g>
              );
            })}

            {drawingRelationship && (
              <line
                x1={getDrawingRelationshipStartPoint().x}
                y1={getDrawingRelationshipStartPoint().y}
                x2={drawingRelationship.to.x}
                y2={drawingRelationship.to.y}
                stroke="#3b82f6"
                strokeWidth="2"
                strokeDasharray="5,5"
              />
            )}

            {viewMode === "list" ? (
              entities.map((entity) => (
                <EntityNode
                  key={entity.id}
                  entity={entity}
                  isSelected={selectedElementId === entity.id}
                  selectedAttributeId={selectedAttributeId}
                  onClick={handleElementClick}
                />
              ))
            ) : (
              <>
                {entities.map((entity) => {
                  const isSelected = selectedElementId === entity.id;
                  const strokeColor = isSelected
                    ? "#3b82f6"
                    : entity.styles.borderColor;
                  const headerFill = isSelected
                    ? "#374151"
                    : entity.styles.backgroundColor;

                  return (
                    <g
                      key={entity.id}
                      data-entity-id={entity.id}
                      transform={`translate(${entity.x}, ${entity.y})`}
                      onClick={(e) => handleElementClick(e, entity.id)}
                      style={{ cursor: "grab" }}
                    >
                      <rect
                        width={entity.width}
                        height={ENTITY_HEADER_HEIGHT}
                        rx="5"
                        ry="5"
                        fill={headerFill}
                        stroke={strokeColor}
                        strokeWidth={isSelected ? 2 : 1.5}
                      />
                      {entity.entityType === "weak" && (
                        <rect
                          width={entity.width - 6}
                          height={ENTITY_HEADER_HEIGHT - 6}
                          x="3"
                          y="3"
                          rx="3"
                          ry="3"
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={1.5}
                        />
                      )}
                      <text
                        x={entity.width / 2}
                        y={ENTITY_HEADER_HEIGHT / 2}
                        textAnchor="middle"
                        dy=".3em"
                        fill={entity.styles.textColor}
                        fontWeight="bold"
                        fontSize="16"
                        pointerEvents="none"
                      >
                        {entity.text}
                      </text>
                    </g>
                  );
                })}

                {classicViewAttributes.map((attr) => {
                  const isSelected = selectedAttributeId === attr.id;
                  const strokeColor = isSelected ? "#3b82f6" : "#9ca3af";
                  const cursorStyle =
                    activeTool === Tool.SELECT
                      ? "grab"
                      : activeTool === Tool.RELATIONSHIP
                      ? "crosshair"
                      : "default";
                  return (
                    <g
                      key={attr.id}
                      data-attribute-id={attr.id}
                      data-attribute-parent-id={attr.parentId}
                      onClick={(e) =>
                        handleElementClick(e, attr.parentId, attr.id)
                      }
                      style={{ cursor: cursorStyle }}
                    >
                      <line {...attr.line} stroke="#9ca3af" strokeWidth="1.5" />
                      <ellipse
                        cx={attr.shape.x}
                        cy={attr.shape.y}
                        rx={attr.shape.rx}
                        ry={attr.shape.ry}
                        fill="#1f2937"
                        stroke={strokeColor}
                        strokeWidth={isSelected ? 2 : 1.5}
                        strokeDasharray={
                          attr.shape.attributeType === "derived" ? "4 2" : ""
                        }
                      />
                      {attr.shape.attributeType === "multivalued" && (
                        <ellipse
                          cx={attr.shape.x}
                          cy={attr.shape.y}
                          rx={attr.shape.rx - 5}
                          ry={attr.shape.ry - 5}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth="1.5"
                        />
                      )}
                      <text
                        x={attr.shape.x}
                        y={attr.shape.y}
                        textAnchor="middle"
                        dy=".3em"
                        fill="#e5e7eb"
                        fontSize="14"
                        textDecoration={attr.shape.isPK ? "underline" : "none"}
                        pointerEvents="none"
                      >
                        {attr.shape.name}
                      </text>
                    </g>
                  );
                })}
              </>
            )}
          </g>
        </svg>
        <ExportControls
          onExport={handleExport}
          onImport={() => importFileRef.current?.click()}
        />
        <ZoomControls
          onZoomIn={() => setZoom((z) => Math.min(5, z * 1.2))}
          onZoomOut={() => setZoom((z) => Math.max(0.2, z / 1.2))}
          onReset={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          onFitView={handleFitView}
          zoomLevel={zoom}
        />
      </div>

      <PropertiesPanel
        selectedElement={selectedElement}
        selectedAttribute={selectedAttribute}
        onUpdateElement={handleUpdateElement}
        onUpdateAttribute={handleUpdateAttribute}
        onDelete={handleDelete}
        onAddAttribute={handleAddAttribute}
        onDeleteAttribute={handleDeleteAttribute}
      />
    </div>
  );
};

export default App;
