import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getT } from "@/lib/i18n/server";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { t } = await getT();
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <Card>
        <CardHeader><CardTitle className="text-xl">{t.auth.loginTitle}</CardTitle></CardHeader>
        <CardContent><LoginForm next={next} denied={sp.denied === "1"} /></CardContent>
      </Card>
    </div>
  );
}
