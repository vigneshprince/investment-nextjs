import { useState, useEffect } from "react";
import { Input } from "./ui/Input";
import { Label } from "./ui/Label";
import { Button } from "./ui/Button";
import { Select } from "./ui/Select";
import { Textarea } from "./ui/Textarea"; 
import { types_data, people, yrs_options, RD_options_list } from "@/lib/consts";
import { calculateCumulativeInterest } from "@/lib/calculations";
import { addYears, format } from "date-fns";
import { Loader2 } from "lucide-react";

// NOTE: File upload requires either Client SDK keys (missing) or a dedicated Server Action/API route handling FormData.
// For now, disabling file upload or keeping it as a "to be implemented" feature to unblock the main flow.
// If user really wants file uploads, we'd need to build a /api/upload route that uses firebase-admin.

export function InvestmentForm({ initialData, onSubmit, isSubmitting }) {
  const [formData, setFormData] = useState({
    type: "FD",
    person: people[0], // Default to first person
    investment_id: "",
    investment_name: "",
    invest_date: format(new Date(), "yyyy-MM-dd"),
    maturity_date: format(addYears(new Date(), 5), "yyyy-MM-dd"),
    freq: "Monthly",
    percent_return: 8,
    yrs: "5",
    investment_value: 5000,
    maturity_value: 0,
    notes: "",
    docs: [], 
    ...initialData,
  });

  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  useEffect(() => {
    if (initialData) {
      // Format dates for input type="date"
      const formattedData = { ...initialData };
      if (initialData.invest_date) {
         // Handle both Date object or ISO string
         const d = new Date(initialData.invest_date);
         if (!isNaN(d.getTime())) formattedData.invest_date = format(d, "yyyy-MM-dd");
      }
      if (initialData.maturity_date) {
         const d = new Date(initialData.maturity_date);
         if (!isNaN(d.getTime())) formattedData.maturity_date = format(d, "yyyy-MM-dd");
      }
      setFormData(prev => ({ ...prev, ...formattedData }));
    }
  }, [initialData]);

  const handleChange = (key, value) => {
    setFormData(prev => {
      const newData = { ...prev, [key]: value };
      
      // Auto-calculate maturity date if years changed
      if (key === 'yrs') {
        if (value === 'Inf') {
          newData.maturity_date = "2099-01-01";
        } else {
          const years = parseInt(value);
          if (!isNaN(years) && newData.invest_date) {
            newData.maturity_date = format(addYears(new Date(newData.invest_date), years), "yyyy-MM-dd");
          }
        }
      }
      
      return newData;
    });
  };

  const handleCalculateInterest = () => {
    const matVal = calculateCumulativeInterest(
      formData.investment_value,
      formData.percent_return,
      formData.maturity_date,
      formData.invest_date,
      formData.freq,
      formData.type
    );
    setFormData(prev => ({ ...prev, maturity_value: matVal }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    
    try {
      let uploadedDocs = [...(formData.docs || [])];

      // Handle File Upload if selected (we need to add a file state or just use a ref/input)
      // Since we didn't add the file input to state yet, let's fix that structure or use FormData directly.
      // But typically we want to upload *before* or *during* submit.
      // Let's assume we add a file input below and store the File object in state `selectedFile`.
    
      if (selectedFile) {
         const data = new FormData();
         data.append("file", selectedFile);
         const { uploadFile } = await import("@/app/actions/storage");
         const res = await uploadFile(data);
         if (!res.success) throw new Error(res.error);
         uploadedDocs.push(res.path);
      }

      const finalData = {
        ...formData,
        invest_date: new Date(formData.invest_date),
        maturity_date: new Date(formData.maturity_date),
        investment_value: Number(formData.investment_value),
        maturity_value: Number(formData.maturity_value),
        percent_return: Number(formData.percent_return),
        docs: uploadedDocs,
      };

      await onSubmit(finalData);
    } catch (error) {
      console.error("Error submitting form:", error);
      alert("Error submitting form: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Type and Person */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Type</Label>
          <div className="flex gap-2 mt-1">
             {types_data.map(t => (
               <Button
                 type="button"
                 key={t}
                 variant={formData.type === t ? "primary" : "outline"}
                 size="sm"
                 className="flex-1"
                 onClick={() => handleChange("type", t)}
               >
                 {t}
               </Button>
             ))}
          </div>
        </div>
        <div>
          <Label>Person</Label>
          <Select 
            value={formData.person} 
            onChange={(e) => handleChange("person", e.target.value)}
            className="mt-1"
          >
            {people.map(p => <option key={p} value={p}>{p}</option>)}
          </Select>
        </div>
      </div>

      {/* ID and Name */}
      <div className="grid grid-cols-2 gap-4">
         <div>
            <Label>Investment ID</Label>
            <Input 
              value={formData.investment_id} 
              onChange={(e) => handleChange("investment_id", e.target.value)}
              placeholder="e.g. INV001"
            />
         </div>
         <div>
            <Label>Investment Name</Label>
            <Input 
              value={formData.investment_name} 
              onChange={(e) => handleChange("investment_name", e.target.value)}
              placeholder="e.g. HDFC FD"
            />
         </div>
      </div>

      {/* Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <Label>Invest Date</Label>
          <Input 
            type="date"
            value={formData.invest_date}
            onChange={(e) => handleChange("invest_date", e.target.value)}
          />
        </div>
        <div>
          <Label>Maturity Date</Label>
          <Input 
            type="date"
            value={formData.maturity_date}
            onChange={(e) => handleChange("maturity_date", e.target.value)}
          />
        </div>
        <div>
          <Label>Duration (Yrs)</Label>
          <Select 
            value={formData.yrs} 
            onChange={(e) => handleChange("yrs", e.target.value)}
          >
            {yrs_options.map(y => <option key={y} value={y}>{y}</option>)}
          </Select>
        </div>
      </div>

      {/* RD Frequency - Conditional */}
      {formData.type === "RD" && (
        <div>
          <Label>Frequency</Label>
          <Select 
            value={formData.freq} 
            onChange={(e) => handleChange("freq", e.target.value)}
          >
            {RD_options_list.map(f => <option key={f} value={f}>{f}</option>)}
          </Select>
        </div>
      )}

      {/* Financials */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
         <div>
            <Label>Investment Amount</Label>
            <Input 
              type="number"
              value={formData.investment_value}
              onChange={(e) => handleChange("investment_value", e.target.value)}
            />
         </div>
         <div>
            <Label>Interest Rate (%)</Label>
            <Input 
              type="number" 
              step="0.1"
              value={formData.percent_return}
              onChange={(e) => handleChange("percent_return", e.target.value)}
            />
         </div>
         <div>
            <Label>Maturity Amount</Label>
            <Input 
              type="number"
              value={formData.maturity_value}
              readOnly 
              onChange={(e) => handleChange("maturity_value", e.target.value)}
            />
         </div>
      </div>
      
      <Button type="button" variant="secondary" onClick={handleCalculateInterest} className="w-full">
        Calculate Interest
      </Button>

      {/* Notes */}
      <div>
        <Label>Notes</Label>
        <Textarea 
          value={formData.notes}
          onChange={(e) => handleChange("notes", e.target.value)}
        />
      </div>

      {/* File Upload */}
      <div>
        <Label>Proof / Certificate</Label>
        <div className="mt-1 flex items-center gap-2">
           <Input 
             type="file" 
             onChange={(e) => setSelectedFile(e.target.files[0])}
             accept="image/*,application/pdf"
           />
        </div>
        {formData.docs && formData.docs.length > 0 && (
            <p className="text-xs text-green-600 mt-1">✓ {formData.docs.length} file(s) attached (previous)</p>
        )}
      </div>

      <div className="flex justify-end pt-4">
        <Button type="submit" disabled={uploading || isSubmitting} className="w-full sm:w-auto">
          {uploading || isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {initialData ? 'Update Investment' : 'Create Investment'}
        </Button>
      </div>
    </form>
  );
}
