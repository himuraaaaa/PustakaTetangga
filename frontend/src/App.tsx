import { AppShell } from './app/AppShell';
import { useAppController } from './app/useAppController';

export default function App() {
  const app = useAppController();
  return <AppShell app={app} />;
}
