import React, { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, Settings, Filter, Download, FileText, XCircle, Send } from 'lucide-react';

// Import components
import LinkedAccountsPanel from './components/LinkedAccountsPanel';
import ForwardingSettingsForm from './components/ForwardingSettingsForm';
import KeywordFilterManager from './components/KeywordFilterManager';
import ProfileManager from './components/ProfileManager';
import LogsPanel from './components/LogsPanel';

// Contacts tab
import Contacts from './components/contacts/Contacts';

// Bulk Sender tab
import Sender from './components/sender/Sender';

import { apiService } from './utils/api';

function App() {

  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalAccounts: 0,
    activeFilters: 0,
    todayForwarded: 0,
    totalForwarded: 0,
    bounceSkipped: 0,
    contentSkipped: 0
  });

  /* ============================================================
     INITIAL LOAD
     ============================================================ */
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [accountsData, statsData] = await Promise.all([
        apiService.getAccounts(),
        apiService.getStats()
      ]);
      setAccounts(accountsData);
      setStats(statsData);
    } catch (error) {
      toast.error('Failed to load initial data');
    } finally {
      setLoading(false);
    }
  };

  /* ============================================================
     BACKGROUND SILENT REFRESH EVERY 2 MINUTES
     ============================================================ */
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        for (const acc of accounts) {
          if (!acc.token_expires) continue;

          const expires = new Date(acc.token_expires);
          const now = new Date();
          const minutesLeft = (expires - now) / 60000;

          if (minutesLeft < 10) {
            await apiService.refreshToken(acc.client_id);
          }
        }

        const updatedAccounts = await apiService.getAccounts();
        const updatedStats = await apiService.getStats();

        setAccounts(updatedAccounts);
        setStats(updatedStats);

      } catch (err) {
        console.error("Silent refresh failed:", err);
      }
    }, 120000);

    return () => clearInterval(interval);
  }, [accounts]);

  const handleAccountUpdate = () => {
    loadInitialData();
  };

  /* ============================================================
     LOADING SCREEN
     ============================================================ */
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  /* ============================================================
     MAIN UI
     ============================================================ */
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Microsoft Mailbox Manager
          </h1>
          <p className="text-gray-600">
            Manage multiple Microsoft mailboxes, extract contacts, filter messages, forward emails, and send in bulk.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-8">

          {/* Total Accounts */}
          <Card>
            <CardHeader className="flex flex-row justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Accounts</CardTitle>
              <Mail className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{stats.totalAccounts}</div></CardContent>
          </Card>

          {/* Active Filters */}
          <Card>
            <CardHeader className="flex flex-row justify-between pb-2">
              <CardTitle className="text-sm font-medium">Active Filters</CardTitle>
              <Filter className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{stats.activeFilters}</div></CardContent>
          </Card>

          {/* Today Forwarded */}
          <Card>
            <CardHeader className="flex flex-row justify-between pb-2">
              <CardTitle className="text-sm font-medium">Today Forwarded</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{stats.todayForwarded}</div></CardContent>
          </Card>

          {/* Total Forwarded */}
          <Card>
            <CardHeader className="flex flex-row justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Forwarded</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{stats.totalForwarded}</div></CardContent>
          </Card>

          {/* Bounce Skipped */}
          <Card className="border-red-300">
            <CardHeader className="flex flex-row justify-between pb-2">
              <CardTitle className="text-sm font-medium text-red-700">Bounce Skipped</CardTitle>
              <XCircle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-700">{stats.bounceSkipped}</div>
            </CardContent>
          </Card>

          {/* Content Skipped */}
          <Card className="border-yellow-300">
            <CardHeader className="flex flex-row justify-between pb-2">
              <CardTitle className="text-sm font-medium text-yellow-700">Content Skipped</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-700">
                {stats.contentSkipped}
              </div>
            </CardContent>
          </Card>

        </div>

        {/* Tabs */}
        <Tabs defaultValue="accounts" className="w-full">
          <TabsList className="grid w-full grid-cols-6">

            <TabsTrigger value="accounts" className="flex items-center gap-2">
              <Mail className="h-4 w-4" /> Accounts
            </TabsTrigger>

            <TabsTrigger value="forwarding" className="flex items-center gap-2">
              <Settings className="h-4 w-4" /> Forwarding
            </TabsTrigger>

            <TabsTrigger value="filters" className="flex items-center gap-2">
              <Filter className="h-4 w-4" /> Filters
            </TabsTrigger>

            <TabsTrigger value="import-export" className="flex items-center gap-2">
              <Download className="h-4 w-4" /> Import/Export
            </TabsTrigger>

            <TabsTrigger value="contacts" className="flex items-center gap-2">
              <Mail className="h-4 w-4" /> Contacts
            </TabsTrigger>

            <TabsTrigger value="sender" className="flex items-center gap-2">
              <Send className="h-4 w-4" /> Sender
            </TabsTrigger>

          </TabsList>

          <TabsContent value="accounts" className="mt-6">
            <LinkedAccountsPanel accounts={accounts} onAccountUpdate={handleAccountUpdate} />
          </TabsContent>

          <TabsContent value="forwarding" className="mt-6">
            <ForwardingSettingsForm />
          </TabsContent>

          <TabsContent value="filters" className="mt-6">
            <KeywordFilterManager accounts={accounts} />
          </TabsContent>

          <TabsContent value="import-export" className="mt-6">
            <ProfileManager accounts={accounts} />
          </TabsContent>

          <TabsContent value="contacts" className="mt-6">
            <Contacts accounts={accounts} />
          </TabsContent>

          <TabsContent value="sender" className="mt-6">
            <Sender accounts={accounts} />
          </TabsContent>

          <TabsContent value="logs" className="mt-6">
            <LogsPanel />
          </TabsContent>

        </Tabs>
      </div>

      <Toaster position="top-right" />
    </div>
  );
}

export default App;
