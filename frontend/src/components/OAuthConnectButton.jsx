import React, { useState, useRef, useEffect } from "react";
import { X, Copy, CheckCircle, ExternalLink, Loader2 } from "lucide-react";

const OAuthConnectButton = ({ onClose }) => {
  const [streamOutput, setStreamOutput] = useState("");
  const [deviceCode, setDeviceCode] = useState("");
  const [deviceLoginUrl, setDeviceLoginUrl] = useState("");
  const [consentUrl, setConsentUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const evtRef = useRef(null);
  const closedRef = useRef(false);

  // Use relative URL so it works on any deployment
  const API_BASE_URL = "/api/v1";

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Ensure cleanup on unmount
  useEffect(() => {
    return () => {
      if (evtRef.current) {
        evtRef.current.close();
        evtRef.current = null;
      }
    };
  }, []);

  const closeStream = () => {
    closedRef.current = true;
    if (evtRef.current) {
      evtRef.current.close();
      evtRef.current = null;
    }
    setLoading(false);
  };

  const extractDeviceCode = (line) => {
    // Azure device codes are exactly 9 characters (e.g., CPWSDRD6A)
    // Pattern: "enter the code XXXXXXXXX to authenticate"
    const explicit = line.match(/enter the code\s+([A-Z0-9]{9})\s+to/i);
    if (explicit) return explicit[1];

    // Alternative pattern without "to" at the end
    const altPattern = line.match(/enter the code\s+([A-Z0-9]{9})/i);
    if (altPattern) return altPattern[1];

    // Fallback: look for standalone 9-character alphanumeric codes
    const generic = line.match(/\b([A-Z0-9]{9})\b/);
    return generic ? generic[1] : "";
  };

  const handleAzureCLIStream = () => {
    if (loading) return;

    // Close any previous stream before starting a new one
    if (evtRef.current) {
      evtRef.current.close();
      evtRef.current = null;
    }

    closedRef.current = false;

    setStreamOutput("");
    setDeviceCode("");
    setDeviceLoginUrl("");
    setConsentUrl("");
    setCurrentStep(1);
    setLoading(true);

    const evt = new EventSource(`${API_BASE_URL}/stream/azure`);
    evtRef.current = evt;

    evt.onopen = () => {
      // Optional: you can log or update UI state here
      // console.log("SSE opened");
    };

    evt.onmessage = (e) => {
      const data = JSON.parse(e.data);

      // console.log(data);

      // Consent URL arrives outside "line"
      if (data.consentUrl) {
       console.log(data.consentUrl);
        setConsentUrl(data.consentUrl);
        setCurrentStep(3);
      }

      if (!data.line) return;

      const line = String(data.line);

      setStreamOutput((prev) => prev + line + "\n");

      // Handle "already in progress" branch safely
      if (line.toLowerCase().includes("already in progress")) {
        closeStream();
        return;
      }

      // Detect device login URL and move to step 1
      if (line.includes("microsoft.com/devicelogin")) {
        setDeviceLoginUrl("https://microsoft.com/devicelogin");
        setCurrentStep(1);
      }

      // Extract correct-length device code and move to step 2
      const code = extractDeviceCode(line);
      if (code) {
        setDeviceCode(code);
        setCurrentStep(2);
      }

      // Detect login success
      if (line.toLowerCase().includes("azure login successful")) {
        setCurrentStep(2.5);
      }

      // Handle completion signal
      if (line.includes("__DONE__")) {
        closeStream();
      }

      // Stop on hard failures
      if (line.toLowerCase().includes("azure login failed")) {
        closeStream();
      }
    };

    evt.onerror = () => {
      // Prevent auto-reconnect loops by closing on first error
      if (!closedRef.current) {
        closeStream();
      }
    };
  };

  const safeClose = () => {
    closeStream();
    onClose();
  };

  const StepIndicator = ({ step, current, label }) => {
    const isComplete = current > step;
    const isActive = Math.floor(current) === step;
    
    return (
      <div className={`flex items-center gap-2 p-2 rounded ${
        isActive ? 'bg-blue-50 border border-blue-200' : 
        isComplete ? 'bg-green-50 border border-green-200' : 
        'bg-gray-50 border border-gray-200'
      }`}>
        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
          isComplete ? 'bg-green-500 text-white' :
          isActive ? 'bg-blue-500 text-white' :
          'bg-gray-300 text-gray-600'
        }`}>
          {isComplete ? <CheckCircle className="h-4 w-4" /> : step}
        </div>
        <span className={`text-sm ${isActive ? 'font-semibold text-blue-700' : isComplete ? 'text-green-700' : 'text-gray-500'}`}>
          {label}
        </span>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-lg mx-4 p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-800">Microsoft Account Setup</h2>
          <button onClick={safeClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Progress Steps */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <StepIndicator step={1} current={currentStep} label="Device Login" />
          <StepIndicator step={2} current={currentStep} label="Enter Code" />
          <StepIndicator step={3} current={currentStep} label="Consent" />
        </div>

        <button
          disabled={loading}
          onClick={handleAzureCLIStream}
          className={`w-full py-3 rounded-md mb-4 flex items-center justify-center gap-2 font-medium ${
            loading ? "bg-gray-400 cursor-not-allowed" : "bg-green-600 hover:bg-green-700 text-white"
          }`}
        >
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Connecting to Azure...
            </>
          ) : (
            "Start Device Login"
          )}
        </button>

        {/* Step 1: Device Login URL */}
        {deviceLoginUrl && (
          <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm font-medium text-blue-800 mb-1">Step 1: Open Device Login</p>
            <a 
              href={deviceLoginUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 underline flex items-center gap-1"
            >
              {deviceLoginUrl}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* Step 2: Device Code */}
        {deviceCode && (
          <div className="mb-3 p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
            <p className="text-sm font-medium text-indigo-800 mb-2">Step 2: Enter This Code</p>
            <div className="flex items-center gap-2">
              <code className="text-2xl font-mono font-bold text-indigo-700 bg-white px-3 py-1 rounded border">
                {deviceCode}
              </code>
              <button
                onClick={() => copyToClipboard(deviceCode)}
                className="p-2 hover:bg-indigo-100 rounded"
                title="Copy code"
              >
                {copied ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : (
                  <Copy className="h-5 w-5 text-indigo-600" />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Consent Link */}
        {consentUrl && (
          <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm font-medium text-green-800 mb-1">Step 3: Approve Permissions</p>
            <p className="text-xs text-green-600 mb-2">Click below to grant the app access to your mailbox</p>
            <a
              href={consentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded text-sm font-medium"
            >
              Open Consent Link
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* Stream Output Log */}
        <details className="mt-4">
          <summary className="cursor-pointer text-sm text-gray-600 hover:text-gray-800">
            View Terminal Output
          </summary>
          <pre className="mt-2 p-3 bg-gray-900 text-green-400 border rounded max-h-48 overflow-y-auto text-xs font-mono">
            {streamOutput || "Waiting for output..."}
          </pre>
        </details>
      </div>
    </div>
  );
};

export default OAuthConnectButton;
