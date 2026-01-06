import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import toast from 'react-hot-toast';
import { 
  Save, 
  TestTube, 
  CheckCircle, 
  XCircle, 
  Loader2, 
  Mail,
  Shield,
  AlertCircle 
} from 'lucide-react';
import { apiService } from '../utils/api';

const ForwardingSettingsForm = () => {
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [forwardingEnabled, setForwardingEnabled] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isDirty }
  } = useForm({
    defaultValues: {
      smtpHost: '',
      smtpPort: 587,
      smtpUsername: '',
      smtpPassword: '',
      smtpSecure: 'tls',
      fromName: '',
      fromEmail: '',
      targetEmail: '',
      forwardingEnabled: false
    }
  });

  const watchedValues = watch();

  useEffect(() => {
    loadSMTPConfig();
  }, []);

  const loadSMTPConfig = async () => {
    try {
      setLoading(true);
      const config = await apiService.getSMTPConfig();
      
      // Set form values
      Object.keys(config).forEach(key => {
        setValue(key, config[key]);
      });
      
      setForwardingEnabled(config.forwardingEnabled || false);
    } catch (error) {
      toast.error('Failed to load SMTP configuration');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      await apiService.updateSMTPConfig(data);
      toast.success('SMTP configuration saved successfully');
    } catch (error) {
      toast.error('Failed to save SMTP configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleTestSMTP = async () => {
    try {
      setTesting(true);
      setTestResult(null);
      
      const testConfig = {
        ...watchedValues,
        testEmail: watchedValues.targetEmail
      };
      
      const result = await apiService.testSMTP(testConfig);
      setTestResult(result);
      
      if (result.success) {
        toast.success('SMTP configuration is working correctly');
      } else {
        toast.error(result.error || 'SMTP test failed');
      }
    } catch (error) {
      setTestResult({ success: false, error: error.message });
      toast.error('Failed to test SMTP configuration');
    } finally {
      setTesting(false);
    }
  };

  const handleToggleForwarding = async (enabled) => {
    try {
      await apiService.toggleForwarding(enabled);
      setForwardingEnabled(enabled);
      toast.success(`Email forwarding has been ${enabled ? 'enabled' : 'disabled'}`);
    } catch (error) {
      toast.error('Failed to toggle forwarding status');
    }
  };

  if (loading && !watchedValues.smtpHost) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Forwarding Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Email Forwarding Status</span>
            <Badge variant={forwardingEnabled ? "default" : "secondary"}>
              {forwardingEnabled ? "Enabled" : "Disabled"}
            </Badge>
          </CardTitle>
          <CardDescription>
            Toggle email forwarding on or off
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label>Enable Email Forwarding</Label>
              <p className="text-sm text-gray-600">
                When enabled, incoming emails will be forwarded to the configured target email
              </p>
            </div>
            <Switch
              checked={forwardingEnabled}
              onCheckedChange={handleToggleForwarding}
            />
          </div>
        </CardContent>
      </Card>

      {/* SMTP Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            SMTP Configuration
          </CardTitle>
          <CardDescription>
            Configure external SMTP settings for forwarding emails
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* SMTP Server Settings */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="smtpHost">SMTP Host *</Label>
                <Input
                  id="smtpHost"
                  placeholder="smtp.gmail.com"
                  {...register('smtpHost', { required: 'SMTP host is required' })}
                />
                {errors.smtpHost && (
                  <p className="text-sm text-red-600">{errors.smtpHost.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="smtpPort">SMTP Port *</Label>
                <Input
                  id="smtpPort"
                  type="number"
                  placeholder="587"
                  {...register('smtpPort', { 
                    required: 'SMTP port is required',
                    min: { value: 1, message: 'Port must be greater than 0' },
                    max: { value: 65535, message: 'Port must be less than 65536' }
                  })}
                />
                {errors.smtpPort && (
                  <p className="text-sm text-red-600">{errors.smtpPort.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="smtpSecure">Security</Label>
              <Select 
                value={watchedValues.smtpSecure} 
                onValueChange={(value) => setValue('smtpSecure', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select security type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tls">TLS (587)</SelectItem>
                  <SelectItem value="ssl">SSL (465)</SelectItem>
                  <SelectItem value="none">None (25)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Authentication */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="smtpUsername">Username *</Label>
                <Input
                  id="smtpUsername"
                  placeholder="your-email@gmail.com"
                  {...register('smtpUsername', { required: 'Username is required' })}
                />
                {errors.smtpUsername && (
                  <p className="text-sm text-red-600">{errors.smtpUsername.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="smtpPassword">Password *</Label>
                <Input
                  id="smtpPassword"
                  type="password"
                  placeholder="App password or regular password"
                  {...register('smtpPassword', { required: 'Password is required' })}
                />
                {errors.smtpPassword && (
                  <p className="text-sm text-red-600">{errors.smtpPassword.message}</p>
                )}
              </div>
            </div>

            {/* From Settings */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fromName">From Name</Label>
                <Input
                  id="fromName"
                  placeholder="Email Forwarder"
                  {...register('fromName')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fromEmail">From Email</Label>
                <Input
                  id="fromEmail"
                  placeholder="forwarder@example.com"
                  {...register('fromEmail')}
                />
              </div>
            </div>

            {/* Target Email */}
            <div className="space-y-2">
              <Label htmlFor="targetEmail">Target Email Address *</Label>
              <Input
                id="targetEmail"
                placeholder="destination@example.com"
                {...register('targetEmail', { 
                  required: 'Target email is required',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Please enter a valid email address'
                  }
                })}
              />
              {errors.targetEmail && (
                <p className="text-sm text-red-600">{errors.targetEmail.message}</p>
              )}
              <p className="text-sm text-gray-600">
                All forwarded emails will be sent to this address
              </p>
            </div>

            {/* Test Result */}
            {testResult && (
              <Alert variant={testResult.success ? "default" : "destructive"}>
                {testResult.success ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                <AlertDescription>
                  {testResult.success 
                    ? "SMTP test successful! Configuration is working."
                    : `SMTP test failed: ${testResult.error}`
                  }
                </AlertDescription>
              </Alert>
            )}

            {/* Common SMTP Providers Help */}
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription>
                <strong>Common SMTP Providers:</strong>
                <ul className="mt-2 text-sm space-y-1">
                  <li><strong>Gmail:</strong> smtp.gmail.com:587 (TLS) - Use App Password</li>
                  <li><strong>Outlook:</strong> smtp-mail.outlook.com:587 (TLS)</li>
                  <li><strong>Yahoo:</strong> smtp.mail.yahoo.com:587 (TLS)</li>
                  <li><strong>SendGrid:</strong> smtp.sendgrid.net:587 (TLS)</li>
                </ul>
              </AlertDescription>
            </Alert>

            {/* Action Buttons */}
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleTestSMTP}
                disabled={testing || !watchedValues.smtpHost || !watchedValues.targetEmail}
              >
                {testing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <TestTube className="h-4 w-4 mr-2" />
                    Test SMTP
                  </>
                )}
              </Button>
              
              <Button
                type="submit"
                disabled={loading || !isDirty}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Configuration
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ForwardingSettingsForm;