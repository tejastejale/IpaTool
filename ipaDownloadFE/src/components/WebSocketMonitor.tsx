import React from "react";
import {
  Wifi,
  WifiOff,
  Download,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

interface DownloadStatus {
  appId: string;
  appName: string;
  status: "downloading" | "success" | "failed";
  progress?: number;
  ipa?: string;
  message?: string;
}

interface WebSocketMonitorProps {
  downloadStatuses: DownloadStatus[];
  isConnected: boolean;
}

export const WebSocketMonitor: React.FC<WebSocketMonitorProps> = ({
  downloadStatuses,
  isConnected,
}) => {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "downloading":
        return <Download className="h-4 w-4 text-blue-500 animate-pulse" />;
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "failed":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Download className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "downloading":
        return (
          <Badge variant="secondary" className="bg-blue-100 text-blue-700">
            Downloading
          </Badge>
        );
      case "success":
        return (
          <Badge variant="secondary" className="bg-green-100 text-green-700">
            Success
          </Badge>
        );
      case "failed":
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const completedCount = downloadStatuses.filter(
    (s) => s.status === "success"
  ).length;
  const totalCount = downloadStatuses.length;
  const overallProgress =
    totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Connection Status */}
      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center space-x-3">
          {isConnected ? (
            <Wifi className="h-5 w-5 text-green-500" />
          ) : (
            <WifiOff className="h-5 w-5 text-red-500" />
          )}
          <span className="font-medium">
            WebSocket Status: {isConnected ? "Connected" : "Disconnected"}
          </span>
        </div>

        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600">
            {completedCount} of {totalCount} completed
          </span>
          <div className="w-32">
            <Progress value={overallProgress} className="h-2" />
          </div>
        </div>
      </div>

      {/* Download Status List */}
      {downloadStatuses.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-medium">Download Progress</h3>
          <div className="space-y-2">
            {downloadStatuses.map((status) => (
              <div
                key={status.appId}
                className="flex items-center justify-between p-3 bg-white border rounded-lg hover:shadow-sm transition-shadow"
              >
                <div className="flex items-center space-x-3">
                  {getStatusIcon(status.status)}
                  <div>
                    <div className="font-medium text-gray-900">
                      {status.appName}
                    </div>
                    <div className="text-sm text-gray-500">
                      {status.message ? status.message : `ID: ${status.appId}`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  {status.status === "downloading" &&
                    typeof status.progress === "number" && (
                      <div className="w-24">
                        <Progress value={status.progress} className="h-2" />
                      </div>
                    )}
                  {getStatusBadge(status.status)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {downloadStatuses.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Download className="h-12 w-12 mx-auto mb-3 text-gray-300" />
          <p>
            No download status available. Upload a CSV file to start monitoring.
          </p>
        </div>
      )}
    </div>
  );
};
