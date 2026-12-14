import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getT } from "@/lib/i18n/server";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Sign up" };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const { t } = await getT();
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <Card>
        <CardHeader><CardTitle className="text-xl">{t.auth.registerTitle}</CardTitle></CardHeader>
        <CardContent><RegisterForm initialType={sp.type === "company" ? "company" : "individual"} /></CardContent>
      </Card>
    </div>
  );
}
