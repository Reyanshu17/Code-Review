import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

let addToast;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  addToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
  };

  return (
    <>
      {children}
      {createPortal(
        <div className="toast-container">
          {toasts.map(t => (
            <div key={t.id} className={`toast toast-${t.type}`}>
              {t.type === 'success' && '✅ '}
              {t.type === 'error' && '❌ '}
              {t.type === 'info' && 'ℹ️ '}
              {t.message}
            </div>
          ))}
        </div>,
        document.body
      )}
    </>
  );
}

export const toast = {
  success: (msg) => addToast(msg, 'success'),
  error: (msg) => addToast(msg, 'error'),
  info: (msg) => addToast(msg, 'info'),
};
