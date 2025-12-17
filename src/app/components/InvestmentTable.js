"use client";
import { format, differenceInMonths, differenceInWeeks, differenceInDays, differenceInYears } from "date-fns";
import { formatINR } from "@/lib/utils";
import { Button } from "./ui/Button";
import { Edit2, Trash2, Eye, Archive, Loader2 } from "lucide-react";
import { useStockPrices } from "@/hooks/useStockPrices";

export function InvestmentTable({ data, onEdit, onCloseInvestment, onViewDocs }) {
  const { prices, loading } = useStockPrices(data);

  if (!data || data.length === 0) {
    return <div className="text-center py-10 text-muted-foreground">No investments found.</div>;
  }

  const getMaturityValue = (inv) => {
    if (inv.type === 'MF/Stock') {
       if (loading[inv.ticker]) return <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />;
       if (!inv.ticker) return <span className="text-gray-400 text-xs">No Ticker</span>;
       
       const currentPrice = prices[inv.ticker];
       if (currentPrice && inv.buying_price && inv.investment_value) {
          const units = parseFloat(inv.investment_value) / parseFloat(inv.buying_price);
          const currentVal = units * currentPrice;
          
          // Calculate percentage change
          const invested = parseFloat(inv.investment_value);
          const change = currentVal - invested;
          const changePercent = invested > 0 ? (change / invested) * 100 : 0;
          const isPositive = change >= 0;

          return (
            <div className="flex flex-col items-end">
               <span className={isPositive ? "text-green-600 font-medium" : "text-red-500 font-medium"}>
                  {formatINR(currentVal)}
               </span>
               <div className="flex items-center gap-1 text-[10px]">
                  <span className="text-muted-foreground">@{currentPrice}</span>
                  <span className={isPositive ? "text-green-600" : "text-red-500"}>
                     ({isPositive ? "+" : ""}{changePercent.toFixed(1)}%)
                  </span>
               </div>
            </div>
          );
       }
       return <span className="text-gray-400">-</span>;
    }
    return <span className="text-green-600 font-medium">{formatINR(inv.maturity_value)}</span>;
  };

  const getMaturityDate = (inv) => {
    if (inv.type === 'MF/Stock') {
      return <span className="text-gray-400">-</span>;
    }
    return inv.maturity_date ? format(inv.maturity_date, "dd/MM/yyyy") : "-";
  };

  const getInvestmentDisplay = (inv) => {
    let amount = parseFloat(inv.investment_value) || 0;
    let subtitle = null;

    if (inv.type === 'RD' && inv.invest_date) {
       // Calculate total invested so far for RD based on frequency
       const start = new Date(inv.invest_date);
       const end = inv.maturity_date ? new Date(Math.min(new Date(), new Date(inv.maturity_date))) : new Date();
       
       let installments = 0;
       const freq = inv.freq || "Monthly";

       if (freq === "Monthly") {
         installments = differenceInMonths(end, start);
         // Add 1 if we consider the starting month as paid immediately? 
         // Standard convention: differenceInMonths(Feb 1, Jan 1) = 1. (Jan paid, Feb paid? No, just 1 month passed).
         // If RD pays at start of month: Jan 1 (1st), Feb 1 (2nd).
         // If today is Feb 2, diff is 1. We paid Jan 1 and Feb 1. So 2 installments.
         // If today is Jan 31, diff is 0. We paid Jan 1. So 1 installment.
         // So `difference + 1` seems correct for "Payment at start".
         if (end >= start) installments += 1;
       } else if (freq === "Weekly") {
         installments = differenceInWeeks(end, start);
         if (end >= start) installments += 1;
       } else if (freq === "Daily") {
         installments = differenceInDays(end, start);
         if (end >= start) installments += 1;
       } else if (freq === "Quarterly") {
         installments = Math.floor(differenceInMonths(end, start) / 3);
         if (end >= start) installments += 1;
       } else if (freq === "Yearly") {
         installments = differenceInYears(end, start);
         if (end >= start) installments += 1;
       } else {
         // Default to Monthly
         installments = differenceInMonths(end, start) + 1;
       }
       
       // Cap installments if maturity reached (already handled by clamping end date, but ensure we don't exceed max expected?)
       // For now, clamping end date to maturity_date is sufficient.
       
       installments = Math.max(1, installments);
       amount = amount * installments;
       subtitle = <span className="text-[10px] text-muted-foreground">{installments} installments ({freq})</span>;
    } else if (inv.type === 'MF/Stock' && inv.buying_price > 0) {
       subtitle = <span className="text-[10px] text-muted-foreground">@{inv.buying_price}</span>;
    }

    return (
      <div className="flex flex-col items-end">
        <span>{formatINR(amount)}</span>
        {subtitle}
      </div>
    );
  };

  return (
    <>
      {/* Mobile View (Cards) */}
      <div className="md:hidden space-y-4">
        {data.map((inv) => (
          <div key={inv.id} className="bg-card rounded-lg border shadow-sm p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-lg">{inv.investment_name}</h3>
                <p className="text-xs text-muted-foreground">{inv.investment_id}</p>
              </div>
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium 
                ${inv.type === 'FD' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'}`}>
                {inv.type}
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Person</p>
                <p className="font-medium">{inv.person}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Invest Date</p>
                <p className="font-medium">
                  {inv.invest_date ? format(inv.invest_date, "dd/MM/yyyy") : "-"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Maturity Date</p>
                <p className="font-medium">
                  {getMaturityDate(inv)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Invested</p>
                {getInvestmentDisplay(inv)}
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Current/Mat Value</p>
                <div className="font-medium">{getMaturityValue(inv)}</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t">
              <Button variant="outline" size="sm" onClick={() => onEdit(inv)}>
                <Edit2 className="h-4 w-4 mr-2" /> Edit
              </Button>
              <Button variant="outline" size="sm" onClick={() => onCloseInvestment(inv)}>
                <Archive className="h-4 w-4 mr-2 text-orange-500" /> Close
              </Button>
               {inv.docs && inv.docs.length > 0 && (
                 <Button variant="outline" size="sm" onClick={() => onViewDocs(inv)}>
                   <Eye className="h-4 w-4 mr-2 text-blue-500" /> View
                 </Button>
               )}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop View (Table) */}
      <div className="hidden md:block rounded-md border overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted/50 text-muted-foreground font-medium">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Person</th>
              <th className="px-4 py-3">Inv Date</th>
              <th className="px-4 py-3">Mat Date</th>
              <th className="px-4 py-3 text-right">Inv Amount</th>
              <th className="px-4 py-3 text-right">Mat/Curr Amount</th>
              <th className="px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data.map((inv) => (
              <tr key={inv.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3 font-medium">
                  {inv.investment_name}
                  <div className="text-xs text-muted-foreground">{inv.investment_id}</div>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium 
                    ${inv.type === 'FD' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'}`}>
                    {inv.type}
                  </span>
                </td>
                <td className="px-4 py-3">{inv.person}</td>
                <td className="px-4 py-3 text-gray-600">
                  {inv.invest_date ? format(inv.invest_date, "dd/MM/yyyy") : "-"}
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {getMaturityDate(inv)}
                </td>
                <td className="px-4 py-3 text-right font-medium">
                     {getInvestmentDisplay(inv)}
                </td>
                <td className="px-4 py-3 text-right">
                  {getMaturityValue(inv)}
                </td>
                <td className="px-4 py-3 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => onEdit(inv)} title="Edit">
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => onCloseInvestment(inv)} title="Close Investment">
                       <Archive className="h-4 w-4 text-orange-500" />
                    </Button>
                    {inv.docs && inv.docs.length > 0 && (
                       <Button variant="ghost" size="icon" onClick={() => onViewDocs(inv)} title="View Documents">
                         <Eye className="h-4 w-4 text-blue-500" />
                       </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
