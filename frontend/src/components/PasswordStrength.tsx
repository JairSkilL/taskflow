import { passwordChecks, passwordStrength } from '@/lib/validation';
import Icon from './Icon';

/** Medidor de fortaleza: 4 segmentos, nivel en texto, consejo y requisitos mínimos */
export default function PasswordStrength({ password }: { password: string }) {
  const { level, label, tip } = passwordStrength(password);

  return (
    <div className={`strength strength-${level}`}>
      <div className="strength-row">
        <div className="strength-bar" aria-hidden>
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className={n <= level ? 'on' : ''} />
          ))}
        </div>
        <span className="strength-label" aria-live="polite">
          {label ? `Seguridad: ${label}` : 'Seguridad'}
        </span>
      </div>
      {tip && <p className="strength-tip">{tip}</p>}
      <ul className="pw-checks">
        {passwordChecks(password).map((c) => (
          <li key={c.label} className={c.ok ? 'ok' : ''}>
            <Icon name={c.ok ? 'check' : 'close'} size={12} /> {c.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
