"use client";
import { useState, useEffect, useMemo } from "react";
import { getInvestments, saveInvestment, closeInvestment } from "@/app/actions/investments";
import { useAuth } from "@/lib/auth-context";
import { StatsCards } from "./components/StatsCards";
import { FilterBar } from "./components/FilterBar";
import { InvestmentTable } from "./components/InvestmentTable";
import { InvestmentForm } from "./components/InvestmentForm";
import { Modal } from "./components/ui/Modal";
import { Button } from "./components/ui/Button";
import { Plus, LogOut } from "lucide-react";
import { format } from "date-fns";
import { ChatAssistant } from "./components/ChatAssistant";

export default function Dashboard() {
  const [investments, setInvestments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: "",
    person: "All",
    filterType: "Default",
    year: new Date().getFullYear(),
    month: "", // name of month
  });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingInv, setEditingInv] = useState(null);
  const { logout } = useAuth();
  
  // Fetch Data
  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await getInvestments();
      setInvestments(data);
    } catch (error) {
       console.error("Failed to fetch investments", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filtering Logic
  const filteredData = useMemo(() => {
    return investments.filter(inv => {
      // Search
      if (filters.search && !inv.investment_name?.toLowerCase().includes(filters.search.toLowerCase())) {
        return false;
      }
      // Person
      if (filters.person !== "All" && inv.person !== filters.person) {
        return false;
      }
      // Date Filter
      if (filters.filterType !== "Default") {
        // Data from server action are already Dates or ISO strings (we handled conversion in action but double check)
        const dateToCheck = filters.filterType === "Maturity" ? inv.maturity_date : inv.invest_date;
        const d = new Date(dateToCheck);
        if (isNaN(d.getTime())) return false;
        
        if (d.getFullYear() !== filters.year) return false;
        
        if (filters.month) {
          const monthName = format(d, "MMMM");
          if (monthName !== filters.month) return false;
        }
      }
      return true;
    });
  }, [investments, filters]);

  // Derived Stats
  const stats = useMemo(() => {
    return filteredData.reduce((acc, curr) => ({
      total: acc.total + (Number(curr.investment_value) || 0),
      maturity: acc.maturity + (Number(curr.maturity_value) || 0),
      count: acc.count + 1
    }), { total: 0, maturity: 0, count: 0 });
  }, [filteredData]);

  // Handlers
  const handleAdd = async (data) => {
    try {
      const result = await saveInvestment(data);
      if (result.success) {
        await fetchData(); // Refresh data
        setIsFormOpen(false);
        setEditingInv(null);
      } else {
        alert("Failed to save: " + result.error);
      }
    } catch (error) {
      console.error("Error saving investment:", error);
      alert("Failed to save investment");
    }
  };

  const handleEdit = (inv) => {
    setEditingInv(inv);
    setIsFormOpen(true);
  };

  const handleCloseInvestment = async (inv) => {
    if (confirm("Are you sure you want to close this investment?")) {
      try {
        const result = await closeInvestment(inv.id);
         if (result.success) {
            await fetchData();
         } else {
            alert("Failed to close: " + result.error);
         }
      } catch (error) {
        console.error("Error closing investment:", error);
      }
    }
  };

  const clearFilters = () => {
    setFilters({
      search: "",
      person: "All",
      filterType: "Default",
      year: new Date().getFullYear(),
      month: "",
    });
  };

  const handleDraft = (draftData) => {
    // Populate form with drafted data
    // Ensure dates are parsed if string
    const data = {
        ...draftData,
        // If API returns strings, convert to Date objects or ensure Form handles it
        // The API tries to return YYYY-MM-DD strings which Date constructor handles well usually
    };
    setEditingInv(data);
    setIsFormOpen(true);
  };

  return (
    <div className="min-h-screen bg-muted/10 p-8">
       <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
             <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900">Investment Tracker</h1>
                <p className="text-muted-foreground mt-1">Manage your FDs and RDs efficiently</p>
             </div>
             <div className="flex gap-2">
               <Button onClick={() => { setEditingInv(null); setIsFormOpen(true); }} size="lg">
                  <Plus className="mr-2 h-4 w-4" /> New Investment
               </Button>
               <Button variant="ghost" size="icon" onClick={() => logout && logout()}>
                  <LogOut className="h-5 w-5 text-gray-500" />
               </Button>
             </div>
          </div>

          {/* Stats */}
          <StatsCards 
            totalInvestment={stats.total} 
            maturityAmount={stats.maturity} 
            count={stats.count} 
          />

          {/* Main Content */}
          <div className="bg-card rounded-xl shadow-sm border p-6">
             <FilterBar 
               filters={filters} 
               setFilters={setFilters} 
               onClear={clearFilters} 
               onRefresh={fetchData} 
             />
             <InvestmentTable 
               data={filteredData} 
               onEdit={handleEdit} 
               onCloseInvestment={handleCloseInvestment}
               onViewDocs={async (inv) => {
                 if(inv.docs && inv.docs.length > 0) {
                    const docPath = inv.docs[0];
                    if (docPath.startsWith("http")) {
                        window.open(docPath, '_blank');
                    } else {
                        // It's a storage path, get signed URL
                        try {
                            const { getViewUrl } = await import("@/app/actions/storage");
                            const res = await getViewUrl(docPath);
                            if (res.success) {
                                window.open(res.url, '_blank');
                            } else {
                                alert("Failed to open document: " + res.error);
                            }
                        } catch (err) {
                            console.error(err);
                            alert("Error opening document");
                        }
                    }
                 }
               }}
             />
          </div>
       </div>

       {/* Form Modal */}
       <Modal 
         isOpen={isFormOpen} 
         onClose={() => setIsFormOpen(false)} 
         title={editingInv ? "Edit Investment" : "New Investment"}
       >
          <InvestmentForm 
            initialData={editingInv} 
            onSubmit={handleAdd} 
            isSubmitting={false}
          />
       </Modal>
       <ChatAssistant onDraftCreate={handleDraft} />
    </div>
  );
}
