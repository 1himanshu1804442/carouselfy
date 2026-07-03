import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export const SortableThumbnail = ({ id, slide, idx, activeSlideIndex, onClick }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 100 : 1,
    opacity: isDragging ? 0.8 : 1,
    backgroundColor: slide.backgroundColor,
    color: slide.textColor,
    minWidth: '110px', height: '60px',
    display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
    borderRadius: '6px', cursor: 'grab', flexShrink: 0,
    border: idx === activeSlideIndex ? '2px solid var(--primary-color)' : '1px solid var(--glass-border)'
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={`slide-thumbnail ${idx === activeSlideIndex ? 'active' : ''}`}
    >
      <span style={{ fontSize: '10px', opacity: 0.7 }}>Slide {idx + 1}</span>
      <span style={{ fontSize: '10px', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '90%' }}>
        {slide.title || 'Empty'}
      </span>
    </div>
  );
};
