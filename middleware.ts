import { NextResponse, type NextRequest } from "next/server";
import { portalClient } from "./lib/portal-auth";
import { portalEnabled } from "./lib/portal-environment";

export async function middleware(request: NextRequest) {
  if (request.nextUrl.hostname === "nomadarace.cl") {
    const url = request.nextUrl.clone();
    url.hostname = "www.nomadarace.cl";
    return NextResponse.redirect(url, 308);
  }
  const path = request.nextUrl.pathname;
  if (path === "/home-2" || path.startsWith("/home-2/")) {
    const headers = { "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet", "Cache-Control": "private, no-store, max-age=0", "Referrer-Policy": "no-referrer" };
    if (!portalEnabled()) {
      return new NextResponse("Not Found", { status: 404, headers });
    }
    if (["/home-2", "/home-2/carga", "/home-2/fotografo"].includes(path)) {
      return NextResponse.redirect(new URL("/home-2/panel", request.url), { headers });
    }
    let response = NextResponse.next();
    const client = portalClient({
      getAll: () => request.cookies.getAll(),
      setAll: updates => {
        for (const { name, value } of updates) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of updates) response.cookies.set(name, value, options);
      },
    });
    if (client) await client.auth.getUser();
    Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
    return response;
  }
  if (["/opengraph-image", "/$", "/&"].includes(path)) {
    const url = request.nextUrl.clone();
    url.pathname = path === "/opengraph-image" ? "/icon.png" : "/";
    url.search = "";
    return NextResponse.redirect(url, 308);
  }
  if (["/admin", "/fotografos", "/demo"].some(prefix => path === prefix || path.startsWith(`${prefix}/`))) {
    return new NextResponse("Not Found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  }
  const response = NextResponse.next();
  if (process.env.VERCEL_ENV === "preview" || process.env.NOMADA_APP_ENV === "development") response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return response;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
