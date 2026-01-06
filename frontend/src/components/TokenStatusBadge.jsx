import React from 'react';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle, Clock, XCircle } from 'lucide-react';

const TokenStatusBadge = ({ status }) => {
  const getStatusConfig = (status) => {
    switch (status) {
      case 'connected':
        return {
          icon: CheckCircle,
          text: 'Connected',
          variant: 'default',
          className: 'bg-green-100 text-green-800 hover:bg-green-200'
        };
      case 'expired':
        return {
          icon: XCircle,
          text: 'Expired',
          variant: 'destructive',
          className: 'bg-red-100 text-red-800 hover:bg-red-200'
        };
      case 'expiring':
        return {
          icon: Clock,
          text: 'Expiring Soon',
          variant: 'secondary',
          className: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
        };
      case 'error':
        return {
          icon: AlertCircle,
          text: 'Error',
          variant: 'destructive',
          className: 'bg-red-100 text-red-800 hover:bg-red-200'
        };
      default:
        return {
          icon: AlertCircle,
          text: 'Unknown',
          variant: 'secondary',
          className: 'bg-gray-100 text-gray-800 hover:bg-gray-200'
        };
    }
  };

  const config = getStatusConfig(status);
  const IconComponent = config.icon;

  return (
    <Badge variant={config.variant} className={config.className}>
      <IconComponent className="h-3 w-3 mr-1" />
      {config.text}
    </Badge>
  );
};

export default TokenStatusBadge;