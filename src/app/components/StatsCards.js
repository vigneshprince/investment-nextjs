import { Card, CardContent, CardHeader, CardTitle } from "./ui/Card";
import { formatINR } from "@/lib/utils";
import { TrendingUp, Wallet, PieChart } from "lucide-react";

export function StatsCards({ totalInvestment = 0, maturityAmount = 0, count = 0 }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Investment</CardTitle>
          <Wallet className="h-4 w-4 text-blue-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatINR(totalInvestment)}</div>
          <p className="text-xs text-muted-foreground">
            Current principal amount
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Maturity Amount (Today)</CardTitle>
          <TrendingUp className="h-4 w-4 text-green-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatINR(maturityAmount)}</div>
          <p className="text-xs text-muted-foreground">
            Expected return on maturity
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Investments</CardTitle>
          <PieChart className="h-4 w-4 text-purple-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{count}</div>
          <p className="text-xs text-muted-foreground">
            Active investment records
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
