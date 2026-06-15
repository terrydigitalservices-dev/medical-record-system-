import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import appCss from "../styles.css?url";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import { ThemeProvider } from "@/theme/ThemeProvider";
import { AuthProvider } from "@/auth/AuthProvider";
import { Toaster } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <p className="mt-4 text-muted-foreground">Page not found</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "MediLink EHR — Multi-Hospital Electronic Health Records" },
      {
        name: "description",
        content:
          "Secure multi-hospital Electronic Health Record platform with global patient registry and cross-hospital medical record access.",
      },
      { property: "og:title", content: "MediLink EHR — Multi-Hospital Electronic Health Records" },
      { name: "twitter:title", content: "MediLink EHR — Multi-Hospital Electronic Health Records" },
      { name: "description", content: "A multi-hospital Electronic Health Record (EHR) system for centralized patient record management." },
      { property: "og:description", content: "A multi-hospital Electronic Health Record (EHR) system for centralized patient record management." },
      { name: "twitter:description", content: "A multi-hospital Electronic Health Record (EHR) system for centralized patient record management." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/0b0de0c3-452b-4646-9dc1-8fe4e02b44a9/id-preview-69f481e3--80c684c1-fde0-489c-9670-8303cec68c8b.lovable.app-1780902464573.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/0b0de0c3-452b-4646-9dc1-8fe4e02b44a9/id-preview-69f481e3--80c684c1-fde0-489c-9670-8303cec68c8b.lovable.app-1780902464573.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const [qc] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <Outlet />
            <Toaster richColors closeButton />
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
