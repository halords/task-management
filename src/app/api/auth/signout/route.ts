import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const supabase = createClient();

  // 1. Terminate the session
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error('Sign-out error:', error);
  }

  // 2. Clear cookies and redirect to login
  const response = NextResponse.redirect(new URL('/login', request.url), {
    status: 302,
  });

  // Ensuring any residual cookies are cleared
  response.cookies.set('sb-access-token', '', { maxAge: 0 });
  response.cookies.set('sb-refresh-token', '', { maxAge: 0 });

  return response;
}

// Support GET for direct browser navigation to signout if needed
export async function GET(request: Request) {
  return POST(request);
}
