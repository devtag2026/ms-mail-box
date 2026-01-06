import React, { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Mail, Settings, Filter, Download, Inbox, FileText } from 'lucide-react';

// Import components
import LinkedAccountsPanel from './components/LinkedAccountsPanel';
import ForwardingSettingsForm from './components/ForwardingSettingsForm';
import KeywordFilterManager from './components/KeywordFilterManager';
import ProfileManager from './components/ProfileManager';
import InboxViewer from './components/InboxViewer';
import LogsPanel from './components/LogsPanel';
import { apiService } from './utils/api';

function App() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalAccounts: 0,
    activeFilters: 0,
    todayForwarded: 0,
    totalForwarded: 0
  });

  useEffect(() => {
    loadInitialData();
    const interval = setInterval(loadInitialData, 60000);
    return () => clearInterval(interval);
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
      toast.success('Data loaded successfully');
    } catch (error) {
      toast.error('Failed to load initial data');
    } finally {
      setLoading(false);
    }
  };

  const handleAccountUpdate = () => {
    loadInitialData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Microsoft Mailbox Manager
          </h1>
          <p className="text-gray-600">
            Manage multiple Microsoft mailboxes and forward emails in real-time
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Accounts</CardTitle>
              <Mail className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalAccounts}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Filters</CardTitle>
              <Filter className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.activeFilters}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today Forwarded</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.todayForwarded}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Forwarded</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalForwarded}</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="accounts" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="accounts" className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Accounts
            </TabsTrigger>
            <TabsTrigger value="forwarding" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Forwarding
            </TabsTrigger>
            {/* <TabsTrigger value="filters" className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              Filters
            </TabsTrigger>
            <TabsTrigger value="import-export" className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Import/Export
            </TabsTrigger> */}
            <TabsTrigger value="inbox" className="flex items-center gap-2">
              <Inbox className="h-4 w-4" />
              Inbox
            </TabsTrigger>
            {/* <TabsTrigger value="logs" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Logs
            </TabsTrigger> */}
          </TabsList>

          
        <div className="mb-4">
          <button
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            onClick={async () => {
              await apiService.get("/accounts/import-all");
              await loadInitialData();
            }}
          >
            Import All Profiles
          </button>
        </div>
    <TabsContent value="accounts" className="mt-6">
            <LinkedAccountsPanel 
              accounts={accounts}
              onAccountUpdate={handleAccountUpdate}
            />
          </TabsContent>

          <TabsContent value="forwarding" className="mt-6">
            <ForwardingSettingsForm />
          </TabsContent>

          <TabsContent value="filters" className="mt-6">
            <KeywordFilterManager />
          </TabsContent>

          <TabsContent value="import-export" className="mt-6">
            <ProfileManager accounts={accounts} />
          </TabsContent>

          <TabsContent value="inbox" className="mt-6">
            <InboxViewer accounts={accounts} />
          </TabsContent>

          <TabsContent value="logs" className="mt-6">
            <LogsPanel />
          </TabsContent>
        </Tabs>
      </div>
      
      {/* React Hot Toast Container */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            duration: 3000,
            iconTheme: {
              primary: '#4ade80',
              secondary: '#fff',
            },
          },
          error: {
            duration: 5000,
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
    </div>
  );
}

export default App;