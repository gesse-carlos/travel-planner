import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon.jsx';

const ConfirmContext = createContext(null);

function ConfirmDialog({ request, finish }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const backdrop = dialogRef.current.parentElement;
    const siblings = Array.from(document.body.children).filter((element) => element !== backdrop);
    const inertValues = siblings.map((element) => element.hasAttribute('inert'));
    siblings.forEach((element) => element.setAttribute('inert', ''));
    cancelRef.current?.focus();
    const keepFocus = (event) => {
      if (!dialogRef.current?.contains(event.target)) cancelRef.current?.focus();
    };
    document.addEventListener('focusin', keepFocus);
    return () => {
      document.removeEventListener('focusin', keepFocus);
      siblings.forEach((element, index) => {
        if (!inertValues[index]) element.removeAttribute('inert');
      });
      if (previousFocus?.isConnected) previousFocus.focus();
      window.setTimeout(() => {
        if (previousFocus?.isConnected || document.activeElement !== document.body) return;
        const heading = document.querySelector('main h1');
        if (heading) {
          heading.setAttribute('tabindex', '-1');
          heading.focus();
        }
      }, 0);
    };
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      finish(false);
    } else if (event.key === 'Tab') {
      const buttons = Array.from(dialogRef.current.querySelectorAll('button:not(:disabled)'));
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  return createPortal(<div className="modal-backdrop confirm-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && finish(false)}>
    <section ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message" onKeyDown={handleKeyDown}>
      <header className="modal-head"><div><p className="eyebrow">PLANEJAMENTO DA VIAGEM</p><h2 id="confirm-title">{request.title}</h2></div><button type="button" className="icon-btn" onClick={() => finish(false)} aria-label="Fechar"><Icon name="close" /></button></header>
      <p id="confirm-message">{request.message}</p>
      <div className="modal-actions"><button ref={cancelRef} type="button" className="button secondary" onClick={() => finish(false)}>Cancelar</button><button type="button" className="button primary" onClick={() => finish(true)}>{request.confirmLabel || 'Confirmar'}</button></div>
    </section>
  </div>, document.body);
}

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);
  const pendingRef = useRef(null);

  const confirm = useCallback((options) => {
    if (pendingRef.current) return Promise.resolve(false);
    return new Promise((resolve) => {
      pendingRef.current = resolve;
      setRequest(options);
    });
  }, []);

  const finish = useCallback((result) => {
    const resolve = pendingRef.current;
    if (!resolve) return;
    pendingRef.current = null;
    setRequest(null);
    resolve(result);
  }, []);

  useEffect(() => () => {
    pendingRef.current?.(false);
    pendingRef.current = null;
  }, []);

  return <ConfirmContext.Provider value={confirm}>{children}{request && <ConfirmDialog request={request} finish={finish} />}</ConfirmContext.Provider>;
}

export function useConfirm() {
  return useContext(ConfirmContext);
}
