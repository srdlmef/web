import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { esAdmin } from '@/lib/admin';

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  session: { strategy: 'jwt' },
  pages: { signIn: '/panel/entrar', error: '/panel/entrar' },
  callbacks: { signIn: ({ user, profile }) => profile?.email_verified === true && esAdmin(user.email) },
});
