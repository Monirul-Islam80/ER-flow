export enum Tool {
  SELECT = "SELECT",
  ENTITY = "ENTITY",
  RELATIONSHIP = "RELATIONSHIP",
}

export enum Cardinality {
  ONE = "ONE",
  MANY = "MANY",
}

export interface Element {
  id: string;
  text: string;
}

export interface AttributeDetail {
  id: string;
  name: string;
  dataType: string;
  isPK: boolean;
  isFK: boolean;
  isNullable: boolean;
  isUnique: boolean;
  attributeType: "simple" | "derived" | "multivalued" | "composite";
  classicX?: number;
  classicY?: number;
}

export interface ShapeStyle {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
}

export interface Entity extends Element {
  type: "entity";
  x: number;
  y: number;
  width: number;
  height: number;
  styles: ShapeStyle;
  attributes: AttributeDetail[];
  entityType: "strong" | "weak";
}

export interface Relationship extends Element {
  fromEntity: string;
  toEntity: string;
  fromAttribute: string;
  toAttribute: string;
  fromCardinality: Cardinality;
  toCardinality: Cardinality;
  relationshipType: "normal" | "identifying";
  fromParticipation: "total" | "partial";
  toParticipation: "total" | "partial";
}

export interface Point {
  x: number;
  y: number;
}

export interface DiagramState {
  entities: Entity[];
  relationships: Relationship[];
}
