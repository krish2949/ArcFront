import type { Metadata } from "next";
import { AuthProvider } from "@/lib/auth";
import { THEME_KEY } from "@/lib/constants";
import { FlashProvider } from "@/lib/flash";
import "./globals.css";

// Small purple square, inlined so we don't need a favicon file
const FAVICON =
  "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='%238c4fff'/></svg>";

export const metadata: Metadata = {
  title: "Route 53 Management Console",
  description: "Route 53 clone",
  icons: { icon: FAVICON },
};

// Apply the saved theme before first paint and drop any leftover SW/caches on this origin.
const initScript = `try{document.documentElement.dataset.theme=localStorage.getItem("${THEME_KEY}")||"dark"}catch(e){document.documentElement.dataset.theme="dark"}try{if("serviceWorker"in navigator){navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.unregister()})})}if("caches"in window){caches.keys().then(function(ks){ks.forEach(function(k){caches.delete(k)})})}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initScript }} />
      </head>
      <body>
        <AuthProvider>
          <FlashProvider>{children}</FlashProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
