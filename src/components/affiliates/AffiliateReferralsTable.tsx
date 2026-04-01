import { memo, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

interface Referral {
  username: string;
  created_at: string;
  has_purchased: boolean;
  commission: number;
}

interface AffiliateReferralsTableProps {
  referrals: Referral[];
}

const formatDate = (d: string) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
};

const AffiliateReferralsTable = memo(({ referrals }: AffiliateReferralsTableProps) => {
  const rows = useMemo(() => referrals.map((r, i) => (
    <TableRow key={i}>
      <TableCell className="text-sm">{r.username || "—"}</TableCell>
      <TableCell className="text-sm text-muted-foreground">{formatDate(r.created_at)}</TableCell>
      <TableCell className="text-center">
        {r.has_purchased ? (
          <Badge className="text-xs bg-green-600 hover:bg-green-600/80 border-transparent">
            R${r.commission}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </TableCell>
    </TableRow>
  )), [referrals]);

  return (
    <section>
      <div className="bg-card border border-border rounded-lg overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-border bg-secondary/50">
          <h2 className="text-sm font-semibold text-foreground">👥 Seus Indicados</h2>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Username</TableHead>
                <TableHead className="text-xs">Cadastro</TableHead>
                <TableHead className="text-xs text-center">Comissão</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows}
              {referrals.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground text-sm py-8">
                    Nenhum indicado ainda
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </section>
  );
});

AffiliateReferralsTable.displayName = "AffiliateReferralsTable";
export default AffiliateReferralsTable;
