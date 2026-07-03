import React from 'react';

const SlidePreview = ({ slide, brandHandle, pageNumber, totalPages, brandConfig, onUpdate, isMobilePreview }) => {
  if (!slide) return null;

  // Auto Layout: Dynamic Font Sizing based on content length
  const titleLength = slide.title?.length || 0;
  const titleFontSize = titleLength > 50 ? '24px' : titleLength > 25 ? '32px' : '40px';
  
  const contentLength = slide.content?.length || 0;
  const contentFontSize = contentLength > 150 ? '16px' : contentLength > 80 ? '20px' : '24px';

  return (
    <div 
      className={`slide-canvas ${isMobilePreview ? 'mobile-view' : ''}`}
      style={{ 
        backgroundColor: slide.backgroundColor, 
        color: slide.textColor,
        fontFamily: brandConfig?.fontFamily || "'Inter', sans-serif"
      }}
    >
      <div className="slide-badge" style={{ backgroundColor: brandConfig?.brandColor || 'rgba(0, 0, 0, 0.5)' }}>
        {slide.slideType}
      </div>
      
      <div className="slide-content-wrapper">
        <h2 
          className="slide-title" 
          contentEditable={!!onUpdate} 
          suppressContentEditableWarning
          onBlur={(e) => onUpdate && onUpdate({ title: e.target.innerText })}
          style={{ 
            fontSize: titleFontSize, 
            outline: 'none', 
            cursor: onUpdate ? 'text' : 'default',
            border: onUpdate ? '1px dashed transparent' : 'none',
            transition: 'border 0.2s'
          }}
          onMouseOver={(e) => onUpdate && (e.target.style.border = '1px dashed rgba(255,255,255,0.3)')}
          onMouseOut={(e) => onUpdate && (e.target.style.border = '1px dashed transparent')}
        >
          {slide.title || 'Slide Title'}
        </h2>
        <p 
          className="slide-text"
          contentEditable={!!onUpdate} 
          suppressContentEditableWarning
          onBlur={(e) => onUpdate && onUpdate({ content: e.target.innerText })}
          style={{ 
            fontSize: contentFontSize, 
            outline: 'none', 
            cursor: onUpdate ? 'text' : 'default',
            border: onUpdate ? '1px dashed transparent' : 'none',
            transition: 'border 0.2s',
            whiteSpace: 'pre-wrap'
          }}
          onMouseOver={(e) => onUpdate && (e.target.style.border = '1px dashed rgba(255,255,255,0.3)')}
          onMouseOut={(e) => onUpdate && (e.target.style.border = '1px dashed transparent')}
        >
          {slide.content || 'Add some amazing content here...'}
        </p>
      </div>

      <div className="slide-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {brandConfig?.logoBase64 && (
            <img 
              src={brandConfig.logoBase64} 
              alt="Brand Logo" 
              style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }}
            />
          )}
          <span className="brand-handle" style={{ fontWeight: 600 }}>{brandHandle || '@your_handle'}</span>
        </div>
        <span className="page-indicator" style={{ opacity: 0.8, fontWeight: 600 }}>
          {pageNumber} / {totalPages}
        </span>
      </div>
    </div>
  );
};

export default SlidePreview;
