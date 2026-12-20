import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

export default function ChecklistTaskModal({ onClose, onSave, initialText = '', editing = false }) {
  const [text, setText] = useState(initialText);
  const [error, setError] = useState('');
  const dialogRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    inputRef.current?.focus();
    return () => previousFocus?.focus();
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'Tab') {
      const controls = Array.from(dialogRef.current.querySelectorAll('button, input'));
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  const submit = (event) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Informe o nome da tarefa.');
      inputRef.current?.focus();
      return;
    }
    const saveError = onSave(trimmed);
    if (saveError) setError(saveError);
  };

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-labelledby="checklist-task-title" onKeyDown={handleKeyDown}>
      <header className="modal-head"><div><p className="eyebrow">PLANEJAMENTO DA VIAGEM</p><h2 id="checklist-task-title">{editing ? 'Editar tarefa' : 'Adicionar tarefa'}</h2></div><button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></header>
      <form noValidate onSubmit={submit}>
        <div className="form-grid"><label className="field field-wide" htmlFor="checklist-task-name"><span>Nome da tarefa <b aria-hidden="true">*</b></span><input ref={inputRef} id="checklist-task-name" required value={text} onChange={(event) => { setText(event.target.value); setError(''); }} aria-invalid={Boolean(error)} aria-describedby={error ? 'checklist-task-error' : undefined} /></label></div>
        {error && <p className="auth-error" id="checklist-task-error" role="alert">{error}</p>}
        <div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancelar</button><button type="submit" className="button primary">{editing ? 'Salvar alterações' : 'Adicionar'}</button></div>
      </form>
    </section>
  </div>;
}
