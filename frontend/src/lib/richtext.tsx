import { Fragment, type ReactNode } from 'react';

/**
 * Formato simple para descripciones: **negrita** y *cursiva*.
 * Se convierte en elementos de React (nunca en HTML crudo), así no hay riesgo de XSS.
 */
const TOKEN = /(\*\*[^*\n]+?\*\*|\*[^*\n]+?\*)/g;

function renderLine(line: string, key: number): ReactNode {
  const parts = line.split(TOKEN).filter(Boolean);
  return (
    <Fragment key={key}>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return <em key={i}>{part.slice(1, -1)}</em>;
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </Fragment>
  );
}

export function RichText({ text, className }: { text: string; className?: string }) {
  const lines = text.split('\n');
  return (
    <p className={className}>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {renderLine(line, i)}
          {i < lines.length - 1 && <br />}
        </Fragment>
      ))}
    </p>
  );
}

/** Texto plano sin marcas (para búsquedas y vistas de una línea) */
export function stripMarks(text: string): string {
  return text.replace(/\*\*([^*\n]+?)\*\*/g, '$1').replace(/\*([^*\n]+?)\*/g, '$1');
}
