import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import toast, { Toaster } from "react-hot-toast";
import {
  CheckCircle,
  XCircle,
  RefreshCw,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Mail,
  AlertTriangle,
  FileText,
  Download,
} from "lucide-react";
import LogTable from "./LogTable";
import { apiService } from "../utils/api";

const LogsPanel = () => {
  const [successLogs, setSuccessLogs] = useState([]);
  const [failureLogs, setFailureLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState({ success: 1, failure: 1 });
  const [totalPages, setTotalPages] = useState({ success: 1, failure: 1 });
  const [activeTab, setActiveTab] = useState("success");

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const [successResponse, failureResponse] = await Promise.all([
        apiService.getSuccessLogs(1, 50),
        apiService.getFailureLogs(1, 50),
      ]);

      setSuccessLogs(successResponse.logs || []);
      setFailureLogs(failureResponse.logs || []);
      setTotalPages({
        success: successResponse.totalPages || 1,
        failure: failureResponse.totalPages || 1,
      });
    } catch (error) {
      toast.success("Failed to load page");
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadLogs();
      toast.success("Logs refreshed successfully");
    } catch (error) {
      toast.error("Failed to refresh logs");
    } finally {
      setRefreshing(false);
    }
  };

  const handleClearLogs = async (type) => {
    try {
      if (type === "success" || type === "all") {
        await apiService.clearSuccessLogs();
        setSuccessLogs([]);
      }
      if (type === "failure" || type === "all") {
        await apiService.clearFailureLogs();
        setFailureLogs([]);
      }
      toast.success(
        `${type === "all" ? "All logs" : type + " logs"} cleared successfully`
      );
    } catch (error) {
      toast.error("Failed to clear logs");
    }
  };

  const loadPagedLogs = async (type, page) => {
    try {
      setLoading(true);
      if (type === "success") {
        const response = await apiService.getSuccessLogs(page, 50);
        setSuccessLogs(response.logs || []);
        setCurrentPage((prev) => ({ ...prev, success: page }));
      } else {
        const response = await apiService.getFailureLogs(page, 50);
        setFailureLogs(response.logs || []);
        setCurrentPage((prev) => ({ ...prev, failure: page }));
      }
    } catch (error) {
      toast.error("Failed to load page");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const successColumns = [
    {
      key: "timestamp",
      label: "Time",
      render: (log) => (
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-gray-400" />
          <span className="text-sm">{formatDate(log.timestamp)}</span>
        </div>
      ),
    },
    {
      key: "fromAccount",
      label: "From Account",
      render: (log) => (
        <div className="text-sm">
          <div className="font-medium">{log.fromAccount}</div>
          <div className="text-gray-500">{log.fromEmail}</div>
        </div>
      ),
    },
    {
      key: "subject",
      label: "Email Subject",
      render: (log) => (
        <div className="max-w-xs">
          <div className="font-medium text-sm truncate">{log.subject}</div>
          <div className="text-xs text-gray-500">To: {log.toEmail}</div>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (log) => (
        <Badge className="bg-green-100 text-green-800">
          <CheckCircle className="h-3 w-3 mr-1" />
          Forwarded
        </Badge>
      ),
    },
    {
      key: "details",
      label: "Details",
      render: (log) => (
        <div className="text-sm text-gray-600">
          <div>Size: {log.emailSize || "N/A"}</div>
          <div>Attachments: {log.attachmentCount || 0}</div>
        </div>
      ),
    },
  ];

  const failureColumns = [
    {
      key: "timestamp",
      label: "Time",
      render: (log) => (
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-gray-400" />
          <span className="text-sm">{formatDate(log.timestamp)}</span>
        </div>
      ),
    },
    {
      key: "fromAccount",
      label: "From Account",
      render: (log) => (
        <div className="text-sm">
          <div className="font-medium">{log.fromAccount}</div>
          <div className="text-gray-500">{log.fromEmail}</div>
        </div>
      ),
    },
    {
      key: "subject",
      label: "Email Subject",
      render: (log) => (
        <div className="max-w-xs">
          <div className="font-medium text-sm truncate">{log.subject}</div>
          <div className="text-xs text-gray-500">
            Intended for: {log.toEmail}
          </div>
        </div>
      ),
    },
    {
      key: "error",
      label: "Error Type",
      render: (log) => (
        <Badge variant="destructive">
          <XCircle className="h-3 w-3 mr-1" />
          {log.errorType}
        </Badge>
      ),
    },
    {
      key: "errorMessage",
      label: "Error Details",
      render: (log) => (
        <div className="max-w-xs">
          <div
            className="text-sm text-red-600 truncate"
            title={log.errorMessage}
          >
            {log.errorMessage}
          </div>
          {log.retryCount > 0 && (
            <div className="text-xs text-gray-500">
              Retries: {log.retryCount}
            </div>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Email Forwarding Logs
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <RefreshCw
                  className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
              <Button
                variant="outline"
                onClick={() => handleClearLogs("all")}
                className="text-red-600 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Clear All
              </Button>
            </div>
          </CardTitle>
          <CardDescription>
            Monitor email forwarding activity and troubleshoot issues
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Logs Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="success" className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Success Logs ({successLogs.length})
          </TabsTrigger>
          <TabsTrigger value="failure" className="flex items-center gap-2">
            <XCircle className="h-4 w-4" />
            Failure Logs ({failureLogs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="success" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Successfully Forwarded Emails</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleClearLogs("success")}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Clear Success Logs
                </Button>
              </CardTitle>
              <CardDescription>
                Emails that were successfully forwarded to the target address
              </CardDescription>
            </CardHeader>
            <CardContent>
              {successLogs.length === 0 ? (
                <Alert>
                  <Mail className="h-4 w-4" />
                  <AlertDescription>
                    No successful forwards yet. Forwarded emails will appear
                    here.
                  </AlertDescription>
                </Alert>
              ) : (
                <>
                  <LogTable
                    data={successLogs}
                    columns={successColumns}
                    loading={loading}
                  />

                  {totalPages.success > 1 && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t">
                      <Button
                        variant="outline"
                        onClick={() =>
                          loadPagedLogs("success", currentPage.success - 1)
                        }
                        disabled={currentPage.success <= 1 || loading}
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" />
                        Previous
                      </Button>

                      <span className="text-sm text-gray-600">
                        Page {currentPage.success} of {totalPages.success}
                      </span>

                      <Button
                        variant="outline"
                        onClick={() =>
                          loadPagedLogs("success", currentPage.success + 1)
                        }
                        disabled={
                          currentPage.success >= totalPages.success || loading
                        }
                      >
                        Next
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="failure" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Failed Email Forwards</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleClearLogs("failure")}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Clear Failure Logs
                </Button>
              </CardTitle>
              <CardDescription>
                Emails that failed to forward with error details
              </CardDescription>
            </CardHeader>
            <CardContent>
              {failureLogs.length === 0 ? (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    No forwarding failures. This is good! Failed attempts will
                    appear here.
                  </AlertDescription>
                </Alert>
              ) : (
                <>
                  <Alert variant="destructive" className="mb-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      There are {failureLogs.length} failed email forwards.
                      Review the errors below and check your SMTP configuration.
                    </AlertDescription>
                  </Alert>

                  <LogTable
                    data={failureLogs}
                    columns={failureColumns}
                    loading={loading}
                  />

                  {totalPages.failure > 1 && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t">
                      <Button
                        variant="outline"
                        onClick={() =>
                          loadPagedLogs("failure", currentPage.failure - 1)
                        }
                        disabled={currentPage.failure <= 1 || loading}
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" />
                        Previous
                      </Button>

                      <span className="text-sm text-gray-600">
                        Page {currentPage.failure} of {totalPages.failure}
                      </span>

                      <Button
                        variant="outline"
                        onClick={() =>
                          loadPagedLogs("failure", currentPage.failure + 1)
                        }
                        disabled={
                          currentPage.failure >= totalPages.failure || loading
                        }
                      >
                        Next
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Common Error Patterns */}
      <Card>
        <CardHeader>
          <CardTitle>Common Error Types & Solutions</CardTitle>
          <CardDescription>
            Troubleshooting guide for common forwarding issues
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-3">
              <div>
                <h4 className="font-semibold text-red-600">
                  SMTP Authentication Failed
                </h4>
                <p className="text-gray-600">
                  Check SMTP username/password. Use app passwords for Gmail.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-red-600">
                  Connection Timeout
                </h4>
                <p className="text-gray-600">
                  Verify SMTP host and port. Check firewall settings.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-red-600">
                  Rate Limit Exceeded
                </h4>
                <p className="text-gray-600">
                  Reduce sending frequency or upgrade SMTP provider plan.
                </p>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <h4 className="font-semibold text-red-600">
                  Microsoft Token Expired
                </h4>
                <p className="text-gray-600">
                  Reconnect the Microsoft account to refresh tokens.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-red-600">
                  Attachment Too Large
                </h4>
                <p className="text-gray-600">
                  Email exceeds SMTP provider's size limit.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-red-600">
                  Invalid Recipient
                </h4>
                <p className="text-gray-600">
                  Check target email address in forwarding settings.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default LogsPanel;
