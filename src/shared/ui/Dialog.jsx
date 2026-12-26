import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../../components/Icon.jsx';

const stack = [];
const blocked = new Set();

// Só o diálogo do topo recebe interação. Preserve inert já definido pela página.
function syncBackground() {
  const active = stack.at(-1)?.dialog.parentElement;
  for (const element of blocked) {
    if (!active || element === active || !element.isConnected) {
      element.removeAttribute('inert');
      blocked.delete(element);
    }
  }
  if (!active) return;
  for (const element of document.body.children) {
    if (element !== active && !element.hasAttribute('inert')) {
      element.setAttribute('inert', '');
      blocked.add(element);
    }
  }
}

function controls(dialog) {
  return Array.from(dialog.querySelectorAll('button, input, select, textarea, a[href], [tabindex]'))
    .filter(element => element.tabIndex >= 0 && !element.matches(':disabled, [type="hidden"]')
      && !element.closest('[hidden], [inert], [aria-hidden="true"]'));
}

export default function Dialog({
  titleId, title, eyebrow = 'PLANEJAMENTO DA VIAGEM', describedBy, children,
  className = '', backdropClassName = '', initialFocusRef, onClose, busy = false, hidden = false,
}) {
  const dialogRef = useRef(null);
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const entry = { dialog, previous: document.activeElement };
    stack.push(entry);
    syncBackground();
    const focusInside = () => {
      const items = controls(dialog);
      const field = items.find(item => item.matches('input, select, textarea'));
      (initialFocusRef?.current || field || items[0] || dialog).focus();
    };
    const keepFocus = (event) => {
      if (stack.at(-1) === entry && !dialog.contains(event.target)) focusInside();
    };
    focusInside();
    document.addEventListener('focusin', keepFocus);
    return () => {
      document.removeEventListener('focusin', keepFocus);
      const index = stack.indexOf(entry);
      const next = stack[index + 1];
      stack.splice(index, 1);
      // Ao confirmar a realocação, ambos os diálogos podem desmontar juntos.
      if (next) next.previous = entry.previous;
      syncBackground();
      if (next) return;
      const previous = entry.previous;
      if (previous?.isConnected) previous.focus();
      window.setTimeout(() => {
        if (document.activeElement !== document.body) return;
        const parent = stack.at(-1)?.dialog;
        if (parent?.contains(previous)) {
          previous.focus();
          if (document.activeElement === previous) return;
        }
        const target = parent || document.querySelector('main h1');
        target?.setAttribute('tabindex', '-1');
        target?.focus();
      }, 0);
    };
  }, [initialFocusRef]);

  const handleKeyDown = (event) => {
    if (event.defaultPrevented || stack.at(-1)?.dialog !== dialogRef.current) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (!busy) onClose();
    } else if (event.key === 'Tab') {
      const items = controls(dialogRef.current);
      const edge = event.shiftKey ? items[0] : items.at(-1);
      if (!items.includes(document.activeElement) || document.activeElement === edge) {
        event.preventDefault();
        ((event.shiftKey ? items.at(-1) : items[0]) || dialogRef.current).focus();
      }
    }
  };

  return createPortal(<div className={`modal-backdrop ${backdropClassName}`.trim()} role="presentation"
    aria-hidden={hidden || undefined} style={hidden ? { display: 'none' } : undefined}
    onMouseDown={(event) => {
      if (!busy && event.target === event.currentTarget) {
        event.preventDefault();
        onClose();
      }
    }}>
    <section ref={dialogRef} className={`modal ${className}`.trim()} role="dialog" aria-modal="true"
      aria-labelledby={titleId} aria-describedby={describedBy} tabIndex={-1} onKeyDown={handleKeyDown}>
      <header className="modal-head">
        {eyebrow ? <div><p className="eyebrow">{eyebrow}</p><h2 id={titleId}>{title}</h2></div> : <h2 id={titleId}>{title}</h2>}
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar" disabled={busy}><Icon name="close" /></button>
      </header>
      {children}
    </section>
  </div>, document.body);
}

export function DialogActions({ onClose, busy, cancelRef, children }) {
  return <div className="modal-actions">
    <button ref={cancelRef} type="button" className="button secondary" onClick={onClose} disabled={busy}>{children ? 'Cancelar' : 'Fechar'}</button>
    {children}
  </div>;
}

export function DialogError({ id, children }) {
  return children ? <p id={id} className="auth-error" role="alert">{children}</p> : null;
}
