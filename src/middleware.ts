import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  if (
    process.env.NEXT_PUBLIC_DEMO_MODE === "true" &&
    request.nextUrl.pathname.startsWith("/downloads/")
  ) {
    const checkoutUrl = process.env.NEXT_PUBLIC_CHECKOUT_URL;
    if (checkoutUrl) {
      return NextResponse.redirect(checkoutUrl);
    }
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next({ request });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
