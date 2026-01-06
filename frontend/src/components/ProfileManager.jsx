import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import toast, { Toaster } from 'react-hot-toast';
import { 
  Upload, 
  Download, 
  FileText, 
  Archive,
  CheckCircle,
  AlertCircle,
  Loader2,
  FolderOpen
} from 'lucide-react';
import { apiService } from '../utils/api';

const ProfileManager = ({ accounts }) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState(null);
  const [exporting, setExporting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors }
  } = useForm();

  const selectedFile = watch('profileFile');

  const handleFileUpload = async (data) => {
    const file = data.profileFile[0];
    if (!file) return;

    try {
      setUploading(true);
      setUploadProgress(0);
      setUploadResult(null);

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 200);

      const result = await apiService.importAccount(file);
      
      clearInterval(progressInterval);
      setUploadProgress(100);
      setUploadResult(result);

      if (result.success) {
        toast.success(`Profile imported successfully: ${result.email}`);
        
        reset();
      } else {
        toast.error(`Failed to import profile`);
      }
    } catch (error) {
      setUploadResult({ success: false, error: error.message });
      toast({
        title: "Error",
        description: "Failed to upload profile file",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
      setTimeout(() => {
        setUploadProgress(0);
        setUploadResult(null);
      }, 3000);
    }
  };

  const handleExportAll = async () => {
    try {
      setExporting(true);
      const response = await apiService.exportAllAccounts();
      
      // Create and download ZIP file
      const blob = new Blob([response.data], { type: 'application/zip' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mailbox-profiles-${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success('All profiles exported successfully');
    } catch (error) {
      toast.error('Failed to export profiles');
    } finally {
      setExporting(false);
    }
  };

  const handleExportSingle = async (accountId, email) => {
    try {
      const response = await apiService.exportAccount(accountId);
      
      // Create and download INI file
      const blob = new Blob([response.data], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${email}.ini`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success(`Profile exported: ${email}`);
    } catch (error) {
      toast.error('Failed to export profile');
    }
  };

  return (
    <div className="space-y-6">
      {/* Import Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Import Profile
          </CardTitle>
          <CardDescription>
            Import a previously exported .ini profile file to restore an account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(handleFileUpload)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="profileFile">Select Profile File (.ini)</Label>
              <Input
                id="profileFile"
                type="file"
                accept=".ini"
                {...register('profileFile', { required: 'Please select a profile file' })}
              />
              {errors.profileFile && (
                <p className="text-sm text-red-600">{errors.profileFile.message}</p>
              )}
              <p className="text-sm text-gray-600">
                Only .ini files exported from this application are supported
              </p>
            </div>

            {selectedFile && selectedFile.length > 0 && (
              <Alert>
                <FileText className="h-4 w-4" />
                <AlertDescription>
                  Selected: {selectedFile[0].name} ({(selectedFile[0].size / 1024).toFixed(2)} KB)
                </AlertDescription>
              </Alert>
            )}

            {uploading && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Importing profile...</span>
                </div>
                <Progress value={uploadProgress} className="w-full" />
              </div>
            )}

            {uploadResult && (
              <Alert variant={uploadResult.success ? "default" : "destructive"}>
                {uploadResult.success ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
                <AlertDescription>
                  {uploadResult.success 
                    ? `Profile imported successfully: ${uploadResult.email}`
                    : `Import failed: ${uploadResult.error}`
                  }
                </AlertDescription>
              </Alert>
            )}

            <Button type="submit" disabled={uploading || !selectedFile}>
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Import Profile
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Export All Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Archive className="h-5 w-5" />
            Export All Profiles
          </CardTitle>
          <CardDescription>
            Download all account profiles as a ZIP file for backup
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-1">
              <p className="font-medium">Backup All Accounts</p>
              <p className="text-sm text-gray-600">
                Creates a ZIP file containing all {accounts.length} account profiles
              </p>
            </div>
            <Button 
              onClick={handleExportAll} 
              disabled={exporting || accounts.length === 0}
            >
              {exporting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Archive className="h-4 w-4 mr-2" />
                  Export All ({accounts.length})
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Individual Exports Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Export Individual Profiles
          </CardTitle>
          <CardDescription>
            Export specific account profiles as .ini files
          </CardDescription>
        </CardHeader>
        <CardContent>
          {accounts.length === 0 ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No accounts available to export. Connect some Microsoft accounts first.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-3">
              {accounts.map((account) => (
                <div key={account.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-gray-500" />
                    <div>
                      <p className="font-medium">{account.email}</p>
                      <p className="text-sm text-gray-600">
                        {account.tenant} • Last sync: {account.lastSync}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleExportSingle(account.id, account.email)}
                  >
                    <Download className="h-4 w-4 mr-1" />
                    Export
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Usage Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderOpen className="h-5 w-5" />
            Profile Management Guide
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold mb-2">What are profile files?</h4>
            <p className="text-sm text-gray-600 mb-3">
              Profile files (.ini) contain the authentication tokens and configuration for each connected Microsoft account. 
              They allow you to backup and restore account connections without re-authenticating.
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-2">Best Practices:</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• <strong>Regular Backups:</strong> Export profiles regularly to avoid losing connections</li>
              <li>• <strong>Secure Storage:</strong> Store profile files securely as they contain authentication tokens</li>
              <li>• <strong>Server Migration:</strong> Use profiles to quickly setup accounts on new servers</li>
              <li>• <strong>Token Expiry:</strong> Profiles maintain refresh tokens but may need re-authentication after extended periods</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-2">File Naming:</h4>
            <p className="text-sm text-gray-600">
              Profile files are automatically named using the email address (e.g., <code>john.doe@company.com.ini</code>). 
              This makes it easy to identify which account each file belongs to.
            </p>
          </div>

          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Security Note:</strong> Profile files contain sensitive authentication tokens. 
              Do not share them with others and store them in a secure location.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfileManager;