"use client";
import { format } from "date-fns";
import { formatINR } from "@/lib/utils";
import { Button } from "./ui/Button";
import { Edit2, Trash2, Eye, Archive, Loader2 } from "lucide-react";
import { calculateRDTotalInvested } from "@/lib/rd_calculations";
import { calculateCurrentMaturity } from "@/lib/calculations";


export function InvestmentTable({ data, onEdit, onCloseInvestment, onViewDocs, prices = {}, pricesLoading = {} }) {
  // Use props if available, otherwise (optional fallback or just empty)
  // But logic is cleaner if we just rely on parent
  
  if (!data || data.length === 0) {
    return <div className="text-center py-10 text-muted-foreground">No investments found.</div>;
  }

  const getMaturityValue = (inv) => {
    if (inv.type === 'MF/Stock') {
       if (pricesLoading[inv.ticker]) return <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />;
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

    // For FD and RD, calculate current value
    const currentVal = calculateCurrentMaturity(inv);
    
    return (
        <div className="flex flex-col items-end">
            <span className="font-medium text-green-600">{formatINR(inv.maturity_value)}</span>
            {currentVal > 0 && currentVal < inv.maturity_value && (
               <span className="text-[10px] text-muted-foreground">
                  Curr: {formatINR(currentVal)}
               </span>
            )}
        </div>
    );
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

    if (inv.type === 'RD') {
       amount = calculateRDTotalInvested(inv);
       // Optional: We could show installment count if we wanted, but amount is the request.
       // "Card as the multiple of initial amount * frequency"
       subtitle = <span className="text-[10px] text-muted-foreground">{inv.freq || "Monthly"}</span>;
    } else if (inv.type === 'MF/Stock' && inv.buying_price > 0) {
       subtitle = <span className="text-[10px] text-muted-foreground">@{inv.buying_price}</span>;
    }

    return (
      <div className="flex flex-col">
        <span className="font-medium">{formatINR(amount)}</span>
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
