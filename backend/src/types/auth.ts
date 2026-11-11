export type AuthUser = {
  id: string;
  username: string;
  role: 'user' | 'admin';
  accessToken: string;
  refreshToken: string;
};
