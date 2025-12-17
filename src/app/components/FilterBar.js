import { Input } from "./ui/Input";
import { Select } from "./ui/Select";
import { Button } from "./ui/Button";
import { Search, RotateCcw } from "lucide-react";
import { people, months, inv_filter_ways } from "@/lib/consts";

export function FilterBar({ filters, setFilters, onClear, onRefresh, availableYears = [] }) {
  const handleChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const currentYear = new Date().getFullYear();
  // Use passed years or default if empty
  const yearsList = availableYears && availableYears.length > 0 ? availableYears : Array.from({ length: 36 }, (_, i) => 2015 + i);

  return (
    <div className="space-y-4 mb-6">
      {/* Search and Main Actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:w-1/3">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search investments..."
            className="pl-8"
            value={filters.search}
            onChange={(e) => handleChange("search", e.target.value)}
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button variant="outline" size="sm" onClick={onClear} className="flex-1 sm:flex-none">
            Clear
          </Button>
          <Button variant="outline" size="sm" onClick={onRefresh} className="flex-1 sm:flex-none">
            <RotateCcw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* People Filters (Chips-like) */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={filters.person === "All" ? "primary" : "outline"}
          size="sm"
          className="rounded-full"
          onClick={() => handleChange("person", "All")}
        >
          All
        </Button>
        {people.map(person => (
          <Button
            key={person}
            variant={filters.person === person ? "primary" : "outline"}
            size="sm"
            className="rounded-full"
            onClick={() => handleChange("person", person)}
          >
            {person}
          </Button>
        ))}
      </div>

      {/* Advanced Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div>
          <label className="text-xs font-semibold text-muted-foreground mb-1 block">Filter By</label>
          <Select
            value={filters.filterType}
            onChange={(e) => handleChange("filterType", e.target.value)}
          >
            {inv_filter_ways.map(way => (
              <option key={way} value={way}>{way}</option>
            ))}
          </Select>
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground mb-1 block">Year</label>
          <Select 
            value={filters.year}
            onChange={(e) => handleChange("year", e.target.value ? parseInt(e.target.value) : "")}
          >
            <option value="">All Years</option>
            {yearsList.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </Select>
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground mb-1 block">Month</label>
          <Select
            value={filters.month}
            onChange={(e) => handleChange("month", e.target.value)}
          >
             <option value="">All Months</option>
            {months.filter(Boolean).map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </Select>
        </div>
      </div>
    </div>
  );
}
