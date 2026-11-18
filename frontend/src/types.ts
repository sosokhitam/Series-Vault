export type Role = 'USER' | 'ADMIN';

export type User = {
  id: string;
  username: string;
  role: Role;
};

export type AuthResponse = {
  user: User;
  csrfToken: string;
};
