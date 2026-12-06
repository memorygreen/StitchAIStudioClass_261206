export type AppRoute = 'home' | 'chatbot' | 'login' | 'signup' | 'account';

export type AuthProviderType = 'password' | 'google.com';

export interface User {
  id: string;
  name: string;
  email: string;
  provider: AuthProviderType;
  emailVerified: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}
