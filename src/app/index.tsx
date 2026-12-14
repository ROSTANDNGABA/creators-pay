import { Redirect } from 'expo-router';
import { useSessionStore } from '../store/session';

export default function Index() {
  const session = useSessionStore((s) => s.session);
  const onboardingDone = useSessionStore((s) => s.onboardingDone);
  if (session) return <Redirect href="/(tabs)" />;
  return <Redirect href={onboardingDone ? '/(auth)/login' : '/onboarding'} />;
}
