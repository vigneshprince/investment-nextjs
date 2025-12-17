import { format } from "date-fns";
import { formatINR } from "@/lib/utils";
import { Button } from "./ui/Button";
import { Edit2, Trash2, Eye, Archive } from "lucide-react";
import { Badge } from "./ui/Badge"; // Need to create optional Badge or just inline styles

export function InvestmentTable({ data, onEdit, onCloseInvestment, onViewDocs }) {
  if (!data || data.length === 0) {
    return <div className="text-center py-10 text-muted-foreground">No investments found.</div>;
  }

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
                <p className="text-muted-foreground text-xs">Maturity Date</p>
                <p className="font-medium">
                  {inv.maturity_date ? format(inv.maturity_date, "dd/MM/yyyy") : "-"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Invested</p>
                <p className="font-medium">{formatINR(inv.investment_value)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Maturity Amount</p>
                <p className="font-medium text-green-600">{formatINR(inv.maturity_value)}</p>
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
              <th className="px-4 py-3 text-right">Mat Amount</th>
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
                  {inv.maturity_date ? format(inv.maturity_date, "dd/MM/yyyy") : "-"}
                </td>
                <td className="px-4 py-3 text-right font-medium">
                  {formatINR(inv.investment_value)}
                </td>
                <td className="px-4 py-3 text-right text-green-600 font-medium">
                  {formatINR(inv.maturity_value)}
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
