import html2canvas from 'html2canvas';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { createRoot } from 'react-dom/client';
import React from 'react';
import SlidePreview from '../components/SlidePreview';

export const exportToZip = async (slides, brandHandle, brandConfig) => {
  const zip = new JSZip();
  
  // Create an offscreen container
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '-9999px';
  container.style.display = 'flex';
  container.style.gap = '20px';
  document.body.appendChild(container);

  // Render all slides into the container
  const root = createRoot(container);
  
  return new Promise((resolve, reject) => {
    root.render(
      <div style={{ display: 'flex', gap: '20px' }}>
        {slides.map((slide, idx) => (
          <div key={idx} id={`export-slide-${idx}`}>
            <SlidePreview 
              slide={slide} 
              brandHandle={brandHandle} 
              pageNumber={idx + 1} 
              totalPages={slides.length} 
              brandConfig={brandConfig}
            />
          </div>
        ))}
      </div>
    );

    // Wait a brief moment for React to mount and render the DOM
    setTimeout(async () => {
      try {
        for (let i = 0; i < slides.length; i++) {
          const slideElement = document.getElementById(`export-slide-${i}`).firstChild;
          const canvas = await html2canvas(slideElement, {
            scale: 2, // High resolution
            useCORS: true,
            backgroundColor: null
          });
          
          const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
          zip.file(`slide_${i + 1}.png`, blob);
        }
        
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        saveAs(zipBlob, 'carouselfy_export.zip');
        
        root.unmount();
        document.body.removeChild(container);
        resolve();
      } catch (err) {
        root.unmount();
        document.body.removeChild(container);
        reject(err);
      }
    }, 500);
  });
};
