import { useEffect } from 'react';
import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import toast from "react-hot-toast";
import {
  Plus,
  Download,
  Trash2,
  AlertCircle,
  CheckCircle,
  Clock,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import OAuthConnectButton from "./OAuthConnectButton";
import TokenStatusBadge from "./TokenStatusBadge";
import { apiService } from "../utils/api";

const LinkedAccountsPanel = ({ accounts, onAccountUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [refreshingTokens, setRefreshingTokens] = useState(new Set());
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [accountToRemove, setAccountToRemove] = useState(null);

  // Automatically refresh expiring tokens on initial render
  useEffect(() => {
    accounts.forEach((account) => {
      const status = getTokenStatus(account.token_expires);
      if (status === "expiring") {
        handleRefreshToken(account);
      }
    });
  }, []);

  const getTokenStatus = (tokenExpires) => {
    const now = new Date();
    const expiryDate = new Date(tokenExpires);
    const timeDiff = expiryDate.getTime() - now.getTime();
    const hoursDiff = timeDiff / (1000 * 3600);

    if (timeDiff <= 0) {
      return "expired";
    } else if (hoursDiff <= 1) {
      return "expiring";
    } else {
      return "connected";
    }
  };

  const handleRemoveAccount = async () => {
    if (!accountToRemove) return;

    try {
      setLoading(true);
      await apiService.removeAccount(accountToRemove.client_id);
      toast.success(`Account ${accountToRemove.email} removed successfully`);
      onAccountUpdate();
    } catch (error) {
      toast.error("Failed to remove account");
    } finally {
      setLoading(false);
      setAccountToRemove(null);
    }
  };

  const handleRefreshToken = async (account) => {
    try {
      setRefreshingTokens((prev) => new Set(prev).add(account.email));

      await apiService.refreshToken(account.client_id);

      toast.success(`Token refreshed for ${account.email}`);
      onAccountUpdate();
    } catch (error) {
      toast.error(`Failed to refresh token for ${account.email}`);
      console.error("Token refresh error:", error);
    } finally {
      setRefreshingTokens((prev) => {
        const newSet = new Set(prev);
        newSet.delete(account.email);
        return newSet;
      });
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "connected":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "expired":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case "expiring":
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Linked Microsoft Accounts</span>
            <Button onClick={() => setShowConnectModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Connect Account
            </Button>
          </CardTitle>
          <CardDescription>
            Manage your connected Microsoft 365 mailboxes
          </CardDescription>
        </CardHeader>
        <CardContent>
          {accounts.length === 0 ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No Microsoft accounts connected. Click "Connect Account" to add
                your first mailbox.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              {accounts.map((account) => {
                const status = getTokenStatus(account.token_expires);
                const isRefreshing = refreshingTokens.has(account.email);

                return (
                  <div
                    key={account.email}
                    className="border rounded-lg p-4 bg-white"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          {getStatusIcon(status)}
                          <h3 className="font-semibold text-lg">
                            {account.email}
                          </h3>
                          <TokenStatusBadge status={status} />
                        </div>

                        <div className="grid grid-cols-1 gap-4 text-sm text-gray-600 mb-3">
                          <div>
                            <span className="font-medium">Tenant:</span>{" "}
                            {account.tenant_id}
                          </div>
                          <div>
                            <span className="font-medium">Client ID:</span>{" "}
                            {account.client_id}
                          </div>
                          <div>
                            <span className="font-medium">Token Expires:</span>{" "}
                            {new Date(account.token_expires).toLocaleString()}
                          </div>
                        </div>

                        {status === "expired" && (
                          <Alert className="mb-3">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>
                              Token has expired. Please refresh this account to
                              continue monitoring.
                            </AlertDescription>
                          </Alert>
                        )}

                        {status === "expiring" && (
                          <Alert className="mb-3">
                            <Clock className="h-4 w-4" />
                            <AlertDescription>
                              Token expires soon. Consider refreshing the token.
                            </AlertDescription>
                          </Alert>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Show refresh button if token is expired or expiring */}
                        {(status === "expired" || status === "expiring") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRefreshToken(account)}
                            disabled={isRefreshing || loading}
                            className="text-blue-600 hover:text-blue-700"
                          >
                            <RefreshCw
                              className={`h-4 w-4 mr-1 ${
                                isRefreshing ? "animate-spin" : ""
                              }`}
                            />
                            {isRefreshing ? "Refreshing..." : "Refresh Token"}
                          </Button>
                        )}

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setAccountToRemove(account)}
                          disabled={loading || isRefreshing}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
              <AlertDialog
                open={!!accountToRemove}
                onOpenChange={() => setAccountToRemove(null)}
              >
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Remove Account</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to remove{" "}
                      <span className="font-semibold">
                        {accountToRemove?.email}
                      </span>
                      ? This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleRemoveAccount}
                      disabled={loading}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      {loading ? "Removing..." : "Remove Account"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </CardContent>
      </Card>

      {showConnectModal && (
        <OAuthConnectButton
          onClose={() => setShowConnectModal(false)}
          onSuccess={() => {
            setShowConnectModal(false);
            onAccountUpdate();
          }}
        />
      )}
    </div>
  );
};

export default LinkedAccountsPanel;
