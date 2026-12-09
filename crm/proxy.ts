import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_ASSET_EXTENSIONS = new Set([
  'ico',
  'png',
  'jpg',
  'jpeg',
  'svg',
  'webp',
  'gif',
  'txt',
  'xml',
  'webmanifest',
]);

function isPublicAsset(pathname: string): boolean {
  const segment = pathname.split('/').pop() ?? '';
  const dot = segment.lastIndexOf('.');
  if (dot <= 0 || dot === segment.length - 1) return false;
  return PUBLIC_ASSET_EXTENSIONS.has(segment.slice(dot + 1).toLowerCase());
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Reachable without a browser session cookie. /api stays open for the voice
  // worker's bearer key and for webhooks that use their own secret.
  const isPublicRoute =
    pathname === '/' ||
    pathname.startsWith('/auth') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    isPublicAsset(pathname);

  // Cookie presence is only a UX redirect hint. It is not authentication.
  const hasSessionCookie = Boolean(
    request.cookies.get('better-auth.session_token')?.value ||
      request.cookies.get('__Secure-better-auth.session_token')?.value,
  );

  if (pathname.startsWith('/auth') && hasSessionCookie) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  if (!isPublicRoute && !hasSessionCookie) {
    const signInUrl = new URL('/auth/sign-in', request.url);
    signInUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
