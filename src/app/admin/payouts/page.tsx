import { dbConnect } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { requireRole } from "@/lib/auth";
import { allBalances } from "@/lib/parcels";
import { Company } from "@/lib/models";
import { fmtDate, gel } from "@/lib/format";
import { recordPayoutAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/action-form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const metadata = { title: "Payouts" };

export default async function AdminPayouts() {
  await requireRole("admin");
  const { t, lang } = await getT();
  await dbConnect();
  const balances = await allBalances();
  const companyIds = balances.filter((b) => b._id.startsWith("company:")).map((b) => b._id.slice(8));
  const ibans = new Map((await Company.find({ _id: { $in: companyIds } }, { iban: 1 }).lean()).map((c) => [`company:${c._id}`, c.iban]));

  if (!balances.length) return <p className="text-sm text-muted-foreground">{t.dash.empty}</p>;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t.admin.account}</TableHead>
            <TableHead>{t.admin.lastActivity}</TableHead>
            <TableHead className="text-right">{t.admin.balance}</TableHead>
            <TableHead>{t.admin.recordPayout}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {balances.map((b) => {
            const balance = Math.round(b.balance * 100) / 100;
            return (
              <TableRow key={b._id}>
                <TableCell>
                  <div className="font-medium">{b.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {b._id.split(":")[0]}{b._id.startsWith("guest:") ? ` · ${b._id.slice(6)}` : ""}{ibans.get(b._id) ? ` · ${ibans.get(b._id)}` : ""}
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">{fmtDate(b.lastAt, lang)}</TableCell>
                <TableCell className={`text-right font-semibold tabular-nums ${balance < 0 ? "text-destructive" : ""}`}>{gel(balance)}</TableCell>
                <TableCell>
                  {balance > 0 && (
                    <ActionForm action={recordPayoutAction} className="flex flex-wrap gap-2">
                      <input type="hidden" name="accountKey" value={b._id} />
                      <input type="hidden" name="accountName" value={b.name} />
                      <Input name="amount" type="number" step="0.01" min="0.01" defaultValue={balance} aria-label={t.admin.payoutAmount} className="h-8 w-28" required />
                      <Input name="note" placeholder={t.admin.note} className="h-8 w-40" />
                      <Button size="sm" type="submit">{t.admin.recordPayout}</Button>
                    </ActionForm>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
