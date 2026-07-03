import React from 'react';

const SlidePreview = ({ slide, brandHandle, pageNumber, totalPages }) => {
  if (!slide) return null;

  return (
    <div 
      className="slide-canvas" 
      style={{ 
        backgroundColor: slide.backgroundColor, 
        color: slide.textColor 
      }}
    >
      <div className="slide-badge">
        {slide.slideType}
      </div>
      
      <div className="slide-content-wrapper">
        <h2 className="slide-title">{slide.title || 'Slide Title'}</h2>
        <p className="slide-text">{slide.content || 'Add some amazing content here...'}</p>
      </div>

      <div className="slide-footer">
        <span className="brand-handle">{brandHandle || '@your_handle'}</span>
        <span className="page-indicator">{pageNumber} / {totalPages}</span>
      </div>
    </div>
  );
};

export default SlidePreview;
