import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

function Input({
  id,
  name,
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  error,
  autoComplete,
  actionText,
  onActionClick,
}) {
  const isPasswordField = type === 'password';
  const [showPassword, setShowPassword] = useState(false);

  const inputType = isPasswordField && showPassword ? 'text' : type;

  return (
    <div className="form-group">
      <div className="label-row">
        <label htmlFor={id}>{label}</label>
        {actionText ? (
          <button
            type="button"
            className="link-action"
            onClick={onActionClick}
          >
            {actionText}
          </button>
        ) : null}
      </div>

      <div className="input-wrapper">
        <input
          id={id}
          name={name}
          className={`form-input ${error ? 'input-error' : ''} ${isPasswordField ? 'password-input' : ''}`}
          type={inputType}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
        />

        {isPasswordField ? (
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword((previous) => !previous)}
            aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        ) : null}
      </div>

      {error ? <span className="error-text">{error}</span> : null}
    </div>
  );
}

export default Input;
