import React, { useRef, useState } from 'react';
import Dialog, { DialogActions, DialogError } from '../shared/ui/Dialog.jsx';

export default function ChecklistTaskModal({ onClose, onSave, initialText = '', editing = false }) {
  const [text, setText] = useState(initialText);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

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

  return <Dialog titleId="checklist-task-title" title={editing ? 'Editar tarefa' : 'Adicionar tarefa'} initialFocusRef={inputRef} onClose={onClose}>
      <form noValidate onSubmit={submit}>
        <div className="form-grid"><label className="field field-wide" htmlFor="checklist-task-name"><span>Nome da tarefa <b aria-hidden="true">*</b></span><input ref={inputRef} id="checklist-task-name" required value={text} onChange={(event) => { setText(event.target.value); setError(''); }} aria-invalid={Boolean(error)} aria-describedby={error ? 'checklist-task-error' : undefined} /></label></div>
        <DialogError id="checklist-task-error">{error}</DialogError>
        <DialogActions onClose={onClose}><button type="submit" className="button primary">{editing ? 'Salvar alterações' : 'Adicionar'}</button></DialogActions>
      </form>
  </Dialog>;
}
