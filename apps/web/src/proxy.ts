import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
    const hasSession = request.cookies.has("refresh_token");
    const isLoginPage = request.nextUrl.pathname.startsWith("/login");

    if (isLoginPage && hasSession) {
        return NextResponse.redirect(new URL("/contacts", request.url));
    }

    if (!isLoginPage && !hasSession) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/", "/login", "/contacts/:path*"],
};