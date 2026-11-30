export type AuthPage = 'app' | 'login' | 'register' | 'forgot-password' | 'verify-email';

export interface DemoRegistration {
  name: string;
  email: string;
  city: string;
  password: string;
}
