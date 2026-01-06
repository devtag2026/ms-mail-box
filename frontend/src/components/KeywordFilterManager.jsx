import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import toast from "react-hot-toast";
import {
  Plus,
  Trash2,
  Edit,
  Save,
  X,
  Filter,
  RefreshCcw,
  Sparkles,
  Info,
  CheckCircle,
} from "lucide-react";
import { apiService } from "../utils/api";

/* ============================================================
   ⭐ PREDEFINED FILTERS
   ============================================================ */
const PREDEFINED = [
  {
    label: "Invoice / Billing",
    field: "subject",
    condition: "contains",
    keyword: "invoice",
  },
  {
    label: "Order Confirmation",
    field: "subject",
    condition: "contains",
    keyword: "order",
  },
  {
    label: "Payment Received",
    field: "subject",
    condition: "contains",
    keyword: "payment",
  },
  {
    label: "Bank / Finance",
    field: "senderEmail",
    condition: "contains",
    keyword: "bank",
  },
  {
    label: "Vendors",
    field: "senderEmail",
    condition: "contains",
    keyword: "vendor",
  },
  {
    label: "HR / Payroll",
    field: "subject",
    condition: "contains",
    keyword: "payroll",
  },
  {
    label: "Support",
    field: "senderEmail",
    condition: "contains",
    keyword: "support",
  },
  {
    label: "No-Reply",
    field: "senderEmail",
    condition: "contains",
    keyword: "noreply",
  },
  {
    label: "Purchase",
    field: "subject",
    condition: "contains",
    keyword: "purchase",
  },
];

/* ============================================================
   ⭐ MAIN COMPONENT
   ============================================================ */
export default function KeywordFilterManager({ accounts }) {
  const [accountId, setAccountId] = useState("");
  const [filters, setFilters] = useState([]);

  const [loading, setLoading] = useState(false);
  const [editingFilter, setEditingFilter] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showPredefined, setShowPredefined] = useState(false);

  const [globalFilterEnabled, setGlobalFilterEnabled] = useState(true);
  const [filterMode, setFilterMode] = useState("any");

  /* --------------------------------------------------------------
     FORM (React Hook Form)
     -------------------------------------------------------------- */
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      keyword: "",
      field: "subject",
      condition: "contains",
      caseSensitive: false,
    },
  });

  /* --------------------------------------------------------------
     LOAD FILTERS ON ACCOUNT CHANGE
     -------------------------------------------------------------- */
  useEffect(() => {
    if (!accountId) return;
    loadFilters();
  }, [accountId]);

  const loadFilters = async () => {
    try {
      setLoading(true);
      const data = await apiService.getFilters(accountId);
      setFilters(data.filters || []);
      setGlobalFilterEnabled(data.enabled ?? true);
      setFilterMode(data.mode || "any");
    } catch {
      toast.error("Failed to load filters");
    } finally {
      setLoading(false);
    }
  };

  /* --------------------------------------------------------------
     SAVE FILTER (ADD OR UPDATE)
     -------------------------------------------------------------- */
  const onSubmit = async (data) => {
    try {
      if (!accountId) return toast.error("Select an account");

      setLoading(true);

      if (editingFilter) {
        await apiService.updateFilter(editingFilter.id, data);
        toast.success("Filter updated");
      } else {
        await apiService.addFilter(accountId, data);
        toast.success("Filter added");
      }

      reset();
      setEditingFilter(null);
      setShowAddForm(false);
      loadFilters();
    } catch {
      toast.error("Failed to save filter");
    } finally {
      setLoading(false);
    }
  };

  /* --------------------------------------------------------------
     PREDEFINED FILTER INSERT
     -------------------------------------------------------------- */
  const addPredefined = async (rule) => {
    try {
      setLoading(true);

      await apiService.addFilter(accountId, {
        field: rule.field,
        condition: rule.condition,
        keyword: rule.keyword,
        caseSensitive: false,
      });

      toast.success(`Added predefined filter: ${rule.label}`);
      setShowPredefined(false);
      loadFilters();
    } catch {
      toast.error("Failed to add predefined filter");
    } finally {
      setLoading(false);
    }
  };

  /* --------------------------------------------------------------
     DELETE FILTER RULE
     -------------------------------------------------------------- */
  const handleDelete = async (id) => {
    if (!confirm("Delete this filter?")) return;

    try {
      setLoading(true);
      await apiService.deleteFilter(id);
      toast.success("Filter deleted");
      loadFilters();
    } catch {
      toast.error("Failed to delete");
    } finally {
      setLoading(false);
    }
  };

  /* --------------------------------------------------------------
     SAVE SETTINGS
     -------------------------------------------------------------- */
  const saveSettings = async () => {
    try {
      await apiService.updateFilterSettings(accountId, {
        enabled: globalFilterEnabled,
        mode: filterMode,
      });

      toast.success("Settings updated");
    } catch {
      toast.error("Failed to save settings");
    }
  };

  /* --------------------------------------------------------------
     UI
     -------------------------------------------------------------- */
  return (
    <div className="space-y-6">

      {/* ACCOUNT SELECTOR */}
      <Card>
        <CardHeader>
          <CardTitle>Select Mailbox</CardTitle>
          <CardDescription>
            Each account has its own separate filter rules.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <select
            className="border p-2 w-full rounded"
            value={accountId}
            onChange={(e) => {
              setAccountId(e.target.value);
              setFilters([]);
            }}
          >
            <option value="">-- Select Account --</option>
            {accounts.map((acc) => (
              <option key={acc.client_id} value={acc.client_id}>
                {acc.email}
              </option>
            ))}
          </select>

          {accountId && (
            <Button
              className="mt-3"
              variant="outline"
              onClick={loadFilters}
            >
              <RefreshCcw className="h-4 w-4 mr-2" />
              Refresh Filters
            </Button>
          )}
        </CardContent>
      </Card>

      {!accountId && (
        <Alert>
          <AlertDescription>Select an account first.</AlertDescription>
        </Alert>
      )}

      {accountId && (
        <>
          {/* SETTINGS */}
          <Card>
            <CardHeader>
              <CardTitle>Filter Settings</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <Label>Enable Filtering</Label>
                  <p className="text-sm text-gray-500">
                    When disabled, ALL emails will forward.
                  </p>
                </div>

                <Switch
                  checked={globalFilterEnabled}
                  onCheckedChange={(v) => setGlobalFilterEnabled(v)}
                />
              </div>

              {globalFilterEnabled && (
                <div>
                  <Label>Filter Mode</Label>
                  <Select value={filterMode} onValueChange={setFilterMode}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>

                    <SelectContent>
                      <SelectItem value="any">Match ANY rule</SelectItem>
                      <SelectItem value="all">Match ALL rules</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <Button onClick={saveSettings}>Save Settings</Button>
            </CardContent>
          </Card>

          {/* FILTER LIST */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Filters ({filters.length})
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setShowPredefined(true)}>
                    <Sparkles className="h-4 w-4 mr-2" /> Predefined
                  </Button>

                  <Button onClick={() => setShowAddForm(true)}>
                    <Plus className="h-4 w-4 mr-2" /> Add Rule
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>

            <CardContent>
              {filters.length === 0 ? (
                <Alert>
                  <AlertDescription>No filter rules added.</AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-3">
                  {filters.map((f) => (
                    <div key={f.id} className="p-4 border rounded bg-white">
                      <div className="flex justify-between">
                        <div>
                          <div className="flex gap-2 mb-1">
                            <Badge variant="outline">{f.field}</Badge>
                            <Badge>{f.condition}</Badge>
                            {f.caseSensitive === 1 && (
                              <Badge variant="secondary">Case Sensitive</Badge>
                            )}
                          </div>
                          <div className="font-mono bg-gray-50 p-2 rounded border">
                            {f.keyword}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingFilter(f);
                              setValue("keyword", f.keyword);
                              setValue("field", f.field);
                              setValue("condition", f.condition);
                              setValue(
                                "caseSensitive",
                                f.caseSensitive === 1
                              );
                              setShowAddForm(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>

                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete(f.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* ADD FILTER FORM */}
          {showAddForm && (
            <Card>
              <CardHeader>
                <CardTitle className="flex justify-between">
                  {editingFilter ? "Edit Filter" : "Add Filter"}
                  <Button variant="ghost" onClick={() => setShowAddForm(false)}>
                    <X />
                  </Button>
                </CardTitle>
              </CardHeader>

              <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Email Field</Label>
                      <Select
                        value={watch("field")}
                        onValueChange={(v) => setValue("field", v)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="subject">Subject</SelectItem>
                          <SelectItem value="body">Body</SelectItem>
                          <SelectItem value="sender">Sender Name</SelectItem>
                          <SelectItem value="senderEmail">Sender Email</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Condition</Label>
                      <Select
                        value={watch("condition")}
                        onValueChange={(v) => setValue("condition", v)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="contains">Contains</SelectItem>
                          <SelectItem value="equals">Equals</SelectItem>
                          <SelectItem value="startsWith">Starts With</SelectItem>
                          <SelectItem value="endsWith">Ends With</SelectItem>
                          <SelectItem value="regex">Regex</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label>Keyword</Label>
                    <Input
                      {...register("keyword", {
                        required: "Keyword required",
                      })}
                    />
                  </div>

                  <div className="flex items-center gap-2 mt-2">
                    <Switch
                      checked={watch("caseSensitive")}
                      onCheckedChange={(v) => setValue("caseSensitive", v)}
                    />
                    <Label>Case Sensitive</Label>
                  </div>

                  <div className="flex justify-end gap-2 mt-4">
                    <Button type="button" variant="outline" onClick={() => setShowAddForm(false)}>
                      Cancel
                    </Button>
                    <Button type="submit">
                      <Save className="h-4 w-4 mr-2" />
                      {editingFilter ? "Update" : "Add"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* PREDEFINED FILTER MODAL */}
          {showPredefined && (
            <Card className="border-blue-300 shadow-xl">
              <CardHeader>
                <CardTitle className="flex justify-between">
                  Add Predefined Filters
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPredefined(false)}
                  >
                    <X />
                  </Button>
                </CardTitle>
                <CardDescription>
                  Click any rule to add instantly.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3">
                {PREDEFINED.map((rule, i) => (
                  <Button
                    key={i}
                    className="w-full justify-between"
                    variant="outline"
                    onClick={() => addPredefined(rule)}
                  >
                    {rule.label}
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </Button>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
