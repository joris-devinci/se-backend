import AuthForm from '../components/AuthForm';
import { useSearchParams } from 'react-router-dom';

export default function Login() {
  const [searchParams] = useSearchParams();
  const registering = searchParams.get('mode') === 'register';
  return <AuthForm key={registering ? 'register' : 'login'} registering={registering} />;
}
