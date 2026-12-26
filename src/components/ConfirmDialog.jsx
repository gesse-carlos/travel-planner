import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Dialog, { DialogActions } from '../shared/ui/Dialog.jsx';

const ConfirmContext = createContext(null);

function ConfirmDialog({ request, finish }) {
  const cancelRef = useRef(null);
  const cancel = () => finish(false);
  return <Dialog titleId="confirm-title" title={request.title} describedBy="confirm-message" backdropClassName="confirm-backdrop" initialFocusRef={cancelRef} onClose={cancel}>
    <p id="confirm-message">{request.message}</p>
    <DialogActions cancelRef={cancelRef} onClose={cancel}>
      <button type="button" className="button primary" onClick={() => finish(true)}>{request.confirmLabel || 'Confirmar'}</button>
    </DialogActions>
  </Dialog>;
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
