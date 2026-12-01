import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { registrationFields, validateForm } from '../auth/validation';
import { postLoginDestination } from '../auth/navigation';

export default function AuthForm({ registering = false }) {
  const [values, setValues] = useState(Object.fromEntries(registrationFields.map(({ name }) => [name, ''])));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const { checkSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fields = registering ? registrationFields : registrationFields.filter(({ name }) => ['email', 'password'].includes(name));
  const title = registering ? 'Register' : 'Login';

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting.current) return;
    const fieldErrors = validateForm(values, registering);
    setErrors(fieldErrors);
    setMessage('');
    if (Object.keys(fieldErrors).length) return;
    submitting.current = true;
    setBusy(true);
    // Trim personal information, but preserve the password exactly as typed.
    const body = Object.fromEntries(fields.map(({ name }) => [name, name === 'password' ? values[name] : values[name].trim()]));
    if (registering) body.admin = false;
    try {
      await apiRequest(registering ? '/user/register' : '/user/login', { method: 'POST', body });
      if (registering) {
        setValues(Object.fromEntries(registrationFields.map(({ name }) => [name, ''])));
        navigate('/login', { replace: true, state: { message: 'Account created successfully. Please log in.' } });
      } else {
        setValues((previous) => ({ ...previous, password: '' }));
        const user = await checkSession();
        if (user) {
          const destination = postLoginDestination(location.state?.from);
          navigate(destination.to, { replace: true, state: destination.state });
        }
        else setMessage('Your session could not be verified. Please try logging in again.');
      }
    } catch (error) {
      setMessage(error.message);
      setErrors(error.status === 409 ? { ...error.fields, email: error.message } : error.fields || {});
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="row justify-content-center">
      <div className="col-12 col-md-8 col-lg-5">
        <div className="card"><div className="card-body p-4">
          <h1 className="h3 mb-3">{title}</h1>
          {!registering && location.state?.message && <p className="alert alert-success" role="status">{location.state.message}</p>}
          {message && <p className="alert alert-danger" role="alert">{message}</p>}
          <form onSubmit={handleSubmit} noValidate aria-busy={busy}>
            <fieldset disabled={busy}>
              {fields.map((field) => (
                <div className="mb-3" key={field.name}>
                  <label htmlFor={field.name} className="form-label">{field.label}</label>
                  <input id={field.name} name={field.name} type={field.type || 'text'}
                    className={`form-control${errors[field.name] ? ' is-invalid' : ''}`}
                    value={values[field.name]} required autoComplete={registering ? field.autoComplete : field.name === 'password' ? 'current-password' : 'username'}
                    maxLength={registering ? field.maxLength : undefined}
                    minLength={registering && field.name === 'password' ? 8 : undefined}
                    aria-invalid={Boolean(errors[field.name])} aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                    onChange={(event) => setValues({ ...values, [field.name]: event.target.value })} />
                  {errors[field.name] && <div id={`${field.name}-error`} className="invalid-feedback" role="alert">{errors[field.name]}</div>}
                </div>
              ))}
              <button className="btn btn-primary w-100" type="submit">{busy ? 'Please wait…' : title}</button>
            </fieldset>
          </form>
          <p className="mt-3 mb-0">{registering
            ? <Link to="/login" aria-disabled={busy} onClick={(event) => { if (busy) event.preventDefault(); }}>Already have an account? Log in</Link>
            : <Link to="/login?mode=register" aria-disabled={busy} onClick={(event) => { if (busy) event.preventDefault(); }}>Create an account</Link>}</p>
        </div></div>
      </div>
    </div>
  );
}
