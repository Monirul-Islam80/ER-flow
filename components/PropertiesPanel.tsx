import React, { useState, useEffect } from 'react';
import { Element, Entity, Relationship, Cardinality, ShapeStyle, AttributeDetail } from '../types';
import { TrashIcon } from './icons';

interface PropertiesPanelProps {
  selectedElement: Element | null;
  selectedAttribute: AttributeDetail | null;
  onUpdateElement: (id: string, updates: Partial<Entity | Relationship>) => void;
  onUpdateAttribute: (entityId: string, attributeId: string, updates: Partial<AttributeDetail>) => void;
  onDelete: (id: string) => void;
  onAddAttribute: (entityId: string) => void;
  onDeleteAttribute: (entityId: string, attributeId: string) => void;
}

const DATA_TYPES = ["INT", "VARCHAR(255)", "TEXT", "DATE", "BOOLEAN", "DECIMAL(10, 2)", "TIMESTAMP"];

const AttributeEditor: React.FC<{
    attribute: AttributeDetail;
    entityId: string;
    onUpdate: (entityId: string, attributeId: string, updates: Partial<AttributeDetail>) => void;
    onDelete: (entityId: string, attributeId: string) => void;
}> = ({ attribute, entityId, onUpdate, onDelete }) => {
    
    const handleCheckboxChange = (key: keyof AttributeDetail, value: boolean) => {
        const updates: Partial<AttributeDetail> = { [key]: value };
        if (key === 'isPK' && value) {
            updates.isUnique = true;
            updates.isNullable = false;
        }
        onUpdate(entityId, attribute.id, updates);
    };

    return (
        <div className="mt-4 pt-4 border-t border-gray-700">
            <h3 className="text-md font-semibold text-white mb-3">Attribute: {attribute.name}</h3>
            <div className="space-y-3">
                <div>
                    <label htmlFor="attrName" className="block text-sm font-medium text-gray-300 mb-1">Name</label>
                    <input type="text" id="attrName" value={attribute.name} onChange={e => onUpdate(entityId, attribute.id, { name: e.target.value })} className="w-full bg-gray-700 border border-gray-600 text-white rounded-md p-2" />
                </div>
                 <div>
                    <label htmlFor="attrType" className="block text-sm font-medium text-gray-300 mb-1">Attribute Type</label>
                    <select id="attrType" value={attribute.attributeType} onChange={e => onUpdate(entityId, attribute.id, { attributeType: e.target.value as any })} className="w-full bg-gray-700 border border-gray-600 text-white rounded-md p-2">
                        <option value="simple">Simple</option>
                        <option value="multivalued">Multivalued</option>
                        <option value="derived">Derived</option>
                        <option value="composite">Composite</option>
                    </select>
                </div>
                <div>
                    <label htmlFor="attrDataType" className="block text-sm font-medium text-gray-300 mb-1">Data Type</label>
                    <select id="attrDataType" value={attribute.dataType} onChange={e => onUpdate(entityId, attribute.id, { dataType: e.target.value })} className="w-full bg-gray-700 border border-gray-600 text-white rounded-md p-2">
                        {DATA_TYPES.map(dt => <option key={dt} value={dt}>{dt}</option>)}
                    </select>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                    <label className="flex items-center space-x-2"><input type="checkbox" checked={attribute.isPK} onChange={e => handleCheckboxChange('isPK', e.target.checked)} className="form-checkbox bg-gray-700" /> <span>PK</span></label>
                    <label className="flex items-center space-x-2"><input type="checkbox" checked={attribute.isFK} onChange={e => handleCheckboxChange('isFK', e.target.checked)} className="form-checkbox bg-gray-700" /> <span>FK</span></label>
                    <label className="flex items-center space-x-2"><input type="checkbox" checked={attribute.isNullable} disabled={attribute.isPK} onChange={e => handleCheckboxChange('isNullable', e.target.checked)} className="form-checkbox bg-gray-700" /> <span>Nullable</span></label>
                    <label className="flex items-center space-x-2"><input type="checkbox" checked={attribute.isUnique} disabled={attribute.isPK} onChange={e => handleCheckboxChange('isUnique', e.target.checked)} className="form-checkbox bg-gray-700" /> <span>Unique</span></label>
                </div>
                 <button onClick={() => onDelete(entityId, attribute.id)} className="w-full text-center p-1 mt-2 text-sm bg-red-800 hover:bg-red-700 text-white rounded-md transition-colors">
                    Delete Attribute
                </button>
            </div>
        </div>
    );
};


const PropertiesPanel: React.FC<PropertiesPanelProps> = ({ 
    selectedElement, 
    selectedAttribute,
    onUpdateElement,
    onUpdateAttribute,
    onDelete,
    onAddAttribute,
    onDeleteAttribute
}) => {
  const [text, setText] = useState('');

  useEffect(() => {
    if (selectedElement) {
      setText(selectedElement.text);
    }
  }, [selectedElement]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newText = e.target.value;
    setText(newText);
    if (selectedElement) {
      onUpdateElement(selectedElement.id, { text: newText });
    }
  };
  
  const handleStyleChange = (property: keyof ShapeStyle, value: string) => {
    if (selectedElement && 'styles' in selectedElement) {
      const currentStyles = (selectedElement as Entity).styles;
      onUpdateElement(selectedElement.id, {
        styles: { ...currentStyles, [property]: value }
      });
    }
  };
  
  if (!selectedElement) {
    return (
      <div className="w-64 bg-gray-800 border-l border-gray-700 p-4 text-gray-400">
        <h2 className="text-lg font-semibold text-white mb-4">Properties</h2>
        <p>Select an element to edit its properties.</p>
      </div>
    );
  }

  const isRelationship = 'fromEntity' in selectedElement;
  const isEntity = 'attributes' in selectedElement;
  const shapeStyles = isEntity ? (selectedElement as Entity).styles : null;

  return (
    <div className="w-64 bg-gray-800 border-l border-gray-700 p-4 flex flex-col">
      <div className="flex-grow overflow-y-auto pr-2">
        <h2 className="text-lg font-semibold text-white mb-4">Properties</h2>
        <div>
          <label htmlFor="elementText" className="block text-sm font-medium text-gray-300 mb-1">
            {isEntity ? 'Entity Name' : 'Relationship Name'}
          </label>
          <input
            type="text"
            id="elementText"
            value={text}
            onChange={handleTextChange}
            className="w-full bg-gray-700 border border-gray-600 text-white rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {isEntity && (
            <div className="mt-4 space-y-2">
                 <div>
                  <label htmlFor="entityType" className="block text-sm font-medium text-gray-300 mb-1">Entity Type</label>
                  <select id="entityType" value={(selectedElement as Entity).entityType} onChange={e => onUpdateElement(selectedElement.id, { entityType: e.target.value as 'strong' | 'weak' })} className="w-full bg-gray-700 border border-gray-600 text-white rounded-md p-2">
                      <option value="strong">Strong</option>
                      <option value="weak">Weak</option>
                  </select>
                </div>
            </div>
        )}

        {isRelationship && (
          <div className="mt-4 space-y-3">
             <div>
              <label htmlFor="relType" className="block text-sm font-medium text-gray-300 mb-1">Relationship Type</label>
              <select id="relType" value={(selectedElement as Relationship).relationshipType} onChange={(e) => onUpdateElement(selectedElement.id, { relationshipType: e.target.value as 'normal' | 'identifying' })} className="w-full bg-gray-700 border border-gray-600 text-white rounded-md p-2">
                <option value="normal">Normal</option>
                <option value="identifying">Identifying</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-x-4">
                <div>
                  <label htmlFor="fromCardinality" className="block text-sm font-medium text-gray-300 mb-1">From Card.</label>
                  <select id="fromCardinality" value={(selectedElement as Relationship).fromCardinality} onChange={(e) => onUpdateElement(selectedElement.id, { fromCardinality: e.target.value as Cardinality })} className="w-full bg-gray-700 border border-gray-600 text-white rounded-md p-2">
                    <option value={Cardinality.ONE}>One</option>
                    <option value={Cardinality.MANY}>Many</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="toCardinality" className="block text-sm font-medium text-gray-300 mb-1">To Card.</label>
                  <select id="toCardinality" value={(selectedElement as Relationship).toCardinality} onChange={(e) => onUpdateElement(selectedElement.id, { toCardinality: e.target.value as Cardinality })} className="w-full bg-gray-700 border border-gray-600 text-white rounded-md p-2">
                    <option value={Cardinality.ONE}>One</option>
                    <option value={Cardinality.MANY}>Many</option>
                  </select>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-x-4">
                <div>
                  <label htmlFor="fromParticipation" className="block text-sm font-medium text-gray-300 mb-1">From Part.</label>
                  <select id="fromParticipation" value={(selectedElement as Relationship).fromParticipation} onChange={(e) => onUpdateElement(selectedElement.id, { fromParticipation: e.target.value as 'total' | 'partial' })} className="w-full bg-gray-700 border border-gray-600 text-white rounded-md p-2">
                    <option value="partial">Partial</option>
                    <option value="total">Total</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="toParticipation" className="block text-sm font-medium text-gray-300 mb-1">To Part.</label>
                  <select id="toParticipation" value={(selectedElement as Relationship).toParticipation} onChange={(e) => onUpdateElement(selectedElement.id, { toParticipation: e.target.value as 'total' | 'partial' })} className="w-full bg-gray-700 border border-gray-600 text-white rounded-md p-2">
                    <option value="partial">Partial</option>
                    <option value="total">Total</option>
                  </select>
                </div>
            </div>
          </div>
        )}
        
        {isEntity && (
             <div className="mt-4 pt-4 border-t border-gray-700">
                <button onClick={() => onAddAttribute(selectedElement.id)} className="w-full text-center p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors text-sm">
                    Add Attribute
                </button>
             </div>
        )}

        {isEntity && selectedAttribute && (
            <AttributeEditor 
                attribute={selectedAttribute} 
                entityId={selectedElement.id}
                onUpdate={onUpdateAttribute}
                onDelete={onDeleteAttribute}
            />
        )}
        
        {isEntity && shapeStyles && (
            <div className="mt-4 pt-4 border-t border-gray-700">
                <h3 className="text-md font-semibold text-white mb-3">Style</h3>
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label htmlFor="bgColor" className="text-sm font-medium text-gray-300">Background</label>
                        <input type="color" id="bgColor" value={shapeStyles.backgroundColor} onChange={e => handleStyleChange('backgroundColor', e.target.value)} className="w-8 h-8 p-0 border-none rounded bg-gray-700 cursor-pointer" />
                    </div>
                    <div className="flex justify-between items-center">
                        <label htmlFor="borderColor" className="text-sm font-medium text-gray-300">Border</label>
                        <input type="color" id="borderColor" value={shapeStyles.borderColor} onChange={e => handleStyleChange('borderColor', e.target.value)} className="w-8 h-8 p-0 border-none rounded bg-gray-700 cursor-pointer"/>
                    </div>
                    <div className="flex justify-between items-center">
                        <label htmlFor="textColor" className="text-sm font-medium text-gray-300">Text</label>
                        <input type="color" id="textColor" value={shapeStyles.textColor} onChange={e => handleStyleChange('textColor', e.target.value)} className="w-8 h-8 p-0 border-none rounded bg-gray-700 cursor-pointer"/>
                    </div>
                </div>
            </div>
        )}
      </div>
      <button
        onClick={() => onDelete(selectedElement.id)}
        className="w-full flex items-center justify-center p-2 mt-4 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
      >
        <TrashIcon />
        <span className="ml-2">Delete Element</span>
      </button>
    </div>
  );
};

export default PropertiesPanel;