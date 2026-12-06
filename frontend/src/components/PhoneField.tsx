'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { COUNTRIES, getCountry, rememberCountry } from '@/lib/phone';
import Flag from './Flag';
import Icon from './Icon';

interface Props {
  id: string;
  country: string;
  onCountryChange: (iso: string) => void;
  value: string;
  onChange: (value: string) => void;
  /** Login: el mismo campo acepta correo; al escribir letras o "@" se oculta el país */
  allowEmail?: boolean;
  placeholder?: string;
  autoComplete?: string;
  invalid?: boolean;
}

export const looksLikeEmail = (value: string) => /[@a-z]/i.test(value);

/** Campo de celular con selector de país (bandera + código) */
export default function PhoneField({
  id,
  country,
  onCountryChange,
  value,
  onChange,
  allowEmail = false,
  placeholder,
  autoComplete = 'tel-national',
  invalid,
}: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const c = getCountry(country);
  const emailMode = allowEmail && looksLikeEmail(value);

  // Cerrar al hacer clic fuera
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // Al abrir, enfocar el país elegido
  useEffect(() => {
    if (!open) return;
    const selected = listRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    selected?.focus();
    selected?.scrollIntoView({ block: 'nearest' });
  }, [open]);

  function choose(iso: string) {
    onCountryChange(iso);
    rememberCountry(iso);
    setOpen(false);
    document.getElementById(id)?.focus();
  }

  function onListKey(e: KeyboardEvent<HTMLUListElement>) {
    const items = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? []);
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[Math.min(index + 1, items.length - 1)]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[Math.max(index - 1, 0)]?.focus();
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (/^[a-z]$/i.test(e.key)) {
      // Saltar al país que empieza con esa letra
      const next = items.find((b) => b.dataset.name?.toLowerCase().startsWith(e.key.toLowerCase()));
      next?.focus();
    }
  }

  return (
    <div className={`phone-field ${emailMode ? 'is-email' : ''} ${invalid ? 'is-invalid' : ''}`} ref={wrapRef}>
      {emailMode ? (
        <span className="phone-field-icon" aria-hidden>
          <Icon name="mail" size={16} />
        </span>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          className="country-trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={`País: ${c.name} (+${c.dial}). Cambiar país`}
          onClick={() => setOpen((o) => !o)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
            }
          }}
        >
          <Flag iso={c.iso} />
          <span className="country-dial">+{c.dial}</span>
          <Icon name="down" size={14} />
        </button>
      )}

      <input
        id={id}
        type={allowEmail ? 'text' : 'tel'}
        inputMode={allowEmail && emailMode ? 'email' : 'tel'}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? c.example}
        maxLength={allowEmail ? 120 : 20}
        aria-invalid={invalid}
      />

      {open && (
        <ul className="country-list" role="listbox" id={listId} aria-label="Elige tu país" ref={listRef} onKeyDown={onListKey}>
          {COUNTRIES.map((item) => (
            <li key={item.iso} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={item.iso === c.iso}
                data-name={item.name}
                onClick={() => choose(item.iso)}
              >
                <Flag iso={item.iso} />
                <span className="country-name">{item.name}</span>
                <span className="country-code">+{item.dial}</span>
                {item.iso === c.iso && <Icon name="check" size={14} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
