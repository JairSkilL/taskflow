'use client';

import { useRef } from 'react';

interface RichEditorProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  invalid?: boolean;
}

/**
 * Área de texto con botones de **negrita** y *cursiva* (también Ctrl+B / Ctrl+I).
 * Guarda el formato con marcas simples que luego se muestran de forma segura.
 */
export default function RichEditor({ id, value, onChange, placeholder, maxLength = 2000, invalid }: RichEditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  function wrap(mark: '**' | '*') {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const selected = value.slice(start, end);
    const before = value.slice(0, start);
    const after = value.slice(end);

    // Si ya está envuelto con la marca, se quita (alternar)
    if (before.endsWith(mark) && after.startsWith(mark) && !(mark === '*' && before.endsWith('**'))) {
      const next = before.slice(0, -mark.length) + selected + after.slice(mark.length);
      onChange(next);
      requestAnimationFrame(() => el.setSelectionRange(start - mark.length, end - mark.length));
      return;
    }

    const text = selected || (mark === '**' ? 'texto en negrita' : 'texto en cursiva');
    const next = `${before}${mark}${text}${mark}${after}`;
    if (next.length > maxLength) return;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + mark.length, start + mark.length + text.length);
    });
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === 'b') {
      e.preventDefault();
      wrap('**');
    } else if (key === 'i') {
      e.preventDefault();
      wrap('*');
    }
  }

  return (
    <div className={`rich-editor ${invalid ? 'is-invalid' : ''}`}>
      <div className="rich-toolbar" role="toolbar" aria-label="Formato de texto">
        <button type="button" onClick={() => wrap('**')} aria-label="Negrita (Ctrl+B)" title="Negrita (Ctrl+B)">
          <b>B</b>
        </button>
        <button type="button" onClick={() => wrap('*')} aria-label="Cursiva (Ctrl+I)" title="Cursiva (Ctrl+I)">
          <i>I</i>
        </button>
        <span className="rich-hint">Selecciona texto y aplica el formato</span>
        <span className="counter">
          {value.length}/{maxLength}
        </span>
      </div>
      <textarea
        id={id}
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        rows={4}
        maxLength={maxLength}
        aria-invalid={invalid}
      />
    </div>
  );
}
