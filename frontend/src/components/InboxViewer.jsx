import React, { useState, useEffect, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  RefreshCw,
  Mail,
  Calendar,
  User,
  Paperclip,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Inbox,
} from "lucide-react";
import { apiService } from "../utils/api";

const InboxViewer = ({ accounts }) => {
  const [allEmails, setAllEmails] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);

  const emailsPerPage = 20;

  // Load all emails once
  useEffect(() => {
    loadAllEmails();

    const interval = setInterval(() => {
      loadAllEmails();
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  // Reset to first page when account filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedAccount]);

  const loadAllEmails = async () => {
    try {
      setLoading(true);
      const response = await apiService.getAllEmails();
      setAllEmails(response.emails || []);
    } catch (error) {
      console.error("Failed to load emails:", error);
      // You can add toast notification here if needed
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadAllEmails();
    setRefreshing(false);
    // You can add success toast here if needed
  };

  // Filter emails based on selected account
  const filteredEmails = useMemo(() => {
    if (selectedAccount === "all") {
      return allEmails;
    }
    return allEmails.filter((email) => {
      // Find the account by email since your accounts array has email property
      const account = accounts.find((acc) => acc.email === selectedAccount);
      return email.accountEmail === selectedAccount;
    });
  }, [allEmails, selectedAccount, accounts]);

  // Paginate filtered emails
  const paginatedEmails = useMemo(() => {
    const startIndex = (currentPage - 1) * emailsPerPage;
    const endIndex = startIndex + emailsPerPage;
    return filteredEmails.slice(startIndex, endIndex);
  }, [filteredEmails, currentPage, emailsPerPage]);

  const totalPages = Math.ceil(filteredEmails.length / emailsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = now - date;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffDays === 1) {
      return "Yesterday";
    } else if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: "short" });
    } else {
      return date.toLocaleDateString([], { month: "short", day: "numeric" });
    }
  };

  const getEmailPreview = (body) => {
    if (!body) return "No preview available";
    const plainText = body.replace(/<[^>]*>/g, "").trim();
    return plainText.length > 100
      ? plainText.substring(0, 100) + "..."
      : plainText;
  };

  const getPriorityColor = (priority) => {
    switch (priority?.toLowerCase()) {
      case "high":
        return "bg-red-100 text-red-800";
      case "normal":
        return "bg-blue-100 text-blue-800";
      case "low":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Inbox className="h-5 w-5" />
              Unified Inbox
            </span>
            <Button onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw
                className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </CardTitle>
          <CardDescription>
            Read-only view of emails from all connected mailboxes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-4">
            {/* Account Filter */}
            <div className="flex-1">
              <Select
                value={selectedAccount}
                onValueChange={setSelectedAccount}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    All Accounts ({accounts.length})
                  </SelectItem>
                  {accounts.map((account) => (
                    <SelectItem key={account.email} value={account.email}>
                      {account.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              {selectedAccount === "all"
                ? `All emails • ${filteredEmails.length} total`
                : `${selectedAccount} • ${filteredEmails.length} emails`}
            </span>
            {totalPages > 1 && (
              <span>
                Page {currentPage} of {totalPages}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Email List */}
      <Card>
        <CardContent className="p-0">
          {accounts.length === 0 ? (
            <div className="p-8 text-center">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  No accounts connected. Connect some Microsoft accounts to view
                  emails.
                </AlertDescription>
              </Alert>
            </div>
          ) : loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading emails...</p>
            </div>
          ) : paginatedEmails.length === 0 ? (
            <div className="p-8 text-center">
              <Mail className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {filteredEmails.length === 0
                  ? "No emails found"
                  : "No emails on this page"}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {paginatedEmails.map((email) => (
                <div
                  key={email.id}
                  className="p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    {/* Email Icon */}
                    <div className="flex-shrink-0 mt-1">
                      <div
                        className={`w-2 h-2 rounded-full ${
                          email.isRead ? "bg-gray-300" : "bg-blue-500"
                        }`}
                      ></div>
                    </div>

                    {/* Email Content */}
                    <div className="flex-1 min-w-0">
                      {/* Header */}
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <User className="h-4 w-4 text-gray-400 flex-shrink-0" />
                          <span className="font-medium truncate">
                            {email.sender.name || email.sender.email}
                          </span>
                          <span className="text-sm text-gray-500 truncate">
                            &lt;{email.sender.email}&gt;
                          </span>
                          {email.priority && email.priority !== "normal" && (
                            <Badge className={getPriorityColor(email.priority)}>
                              {email.priority}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {email.hasAttachments && (
                            <Paperclip className="h-4 w-4 text-gray-400" />
                          )}
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-500">
                            {formatDate(email.receivedDateTime)}
                          </span>
                        </div>
                      </div>

                      {/* Subject */}
                      <div className="mb-2">
                        <h3
                          className={`text-sm ${
                            email.isRead
                              ? "text-gray-700"
                              : "font-semibold text-gray-900"
                          } truncate`}
                        >
                          {email.subject || "(No Subject)"}
                        </h3>
                      </div>

                      {/* Preview */}
                      <div className="text-sm text-gray-600 line-clamp-2">
                        {getEmailPreview(email.bodyPreview || email.body)}
                      </div>

                      {/* Account Badge */}
                      <div className="mt-2">
                        <Badge variant="outline" className="text-xs">
                          {email.accountEmail}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage <= 1 || loading}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>

              <span className="text-sm text-gray-600">
                Page {currentPage} of {totalPages} • {filteredEmails.length}{" "}
                emails
              </span>

              <Button
                variant="outline"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages || loading}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default InboxViewer;
