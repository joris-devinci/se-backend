import UserProfile from './UserProfile';
import { useAuth } from '../auth/AuthContext';
import { userIdOf } from '../data/backend';

export default function Account() {
  const { user } = useAuth();
  return <UserProfile key={userIdOf(user) ?? user.email} />;
}
