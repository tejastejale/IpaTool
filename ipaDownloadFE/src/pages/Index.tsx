import React, { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Toaster } from "@/components/ui/toaster";
import { toast } from "@/hooks/use-toast";
import { CSVUpload } from "@/components/CSVUpload";
import { WebSocketMonitor } from "@/components/WebSocketMonitor";
import { DownloadsTable } from "@/components/DownloadsTable";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface App {
  id: string;
  name: string;
}

interface DownloadStatus {
  appId: string;
  appName: string;
  status: "downloading" | "success" | "failed";
  progress?: number;
  ipa?: string;
  message?: string;
}

interface DownloadLink {
  appId: string;
  appName: string;
  downloadUrl: string;
  createdAt: string;
}

const Index = () => {
  const [apps, setApps] = useState<App[]>([]);
  const [downloadStatuses, setDownloadStatuses] = useState<DownloadStatus[]>(
    []
  );
  const [downloadLinks, setDownloadLinks] = useState<DownloadLink[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [socket, setSocket] = useState<WebSocket | null>(null);

  const handleCSVUpload = (file: File) => {
    // Send file to upload API
    const formData = new FormData();
    formData.append("file", file);

    fetch(`${API_BASE_URL}/upload`, {
      method: "POST",
      body: formData,
    })
      .then((response) => response.json())
      .then((data) => {
        toast({
          title: "CSV Uploaded Successfully",
          description: "Starting download monitoring...",
        });

        // Connect to WebSocket after CSV upload
        connectWebSocket();
      })
      .catch((error) => {
        console.error("Upload failed:", error);
        toast({
          title: "Upload Failed",
          description: "Failed to upload CSV file",
          variant: "destructive",
        });
      });
  };

  const connectWebSocket = () => {
    try {
      // Replace with your actual WebSocket URL
      const wsUrl = `${API_BASE_URL.replace(/^http/, "ws")}`;
      const newSocket = new WebSocket(wsUrl);

      newSocket.onopen = () => {
        setIsConnected(true);
        console.log("WebSocket connected");
        toast({
          title: "WebSocket Connected",
          description: "Real-time monitoring started",
        });
      };

      newSocket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleWebSocketMessage(data);
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      };

      newSocket.onclose = () => {
        setIsConnected(false);
        console.log("WebSocket disconnected");
        toast({
          title: "WebSocket Disconnected",
          description: "Connection lost. Attempting to reconnect...",
          variant: "destructive",
        });

        // Attempt to reconnect after 5 seconds
        setTimeout(() => {
          if (apps.length > 0) {
            connectWebSocket();
          }
        }, 5000);
      };

      newSocket.onerror = (error) => {
        console.error("WebSocket error:", error);
        toast({
          title: "WebSocket Error",
          description: "Connection error occurred",
          variant: "destructive",
        });
      };

      setSocket(newSocket);
    } catch (error) {
      console.error("Failed to connect WebSocket:", error);
      toast({
        title: "Connection Failed",
        description: "Unable to establish WebSocket connection",
        variant: "destructive",
      });
    }
  };

  const handleWebSocketMessage = (data: any) => {
    console.log("WebSocket message received:", data);

    // Handle the indexed response format
    Object.keys(data).forEach((index) => {
      const item = data;
      if (item.app && item.status) {
        setDownloadStatuses((prev) => {
          const existing = prev.find((s) => s.appName === item.app);
          if (existing) {
            return prev.map((status) =>
              status.appName === item.app
                ? {
                    ...status,
                    status: item.status,
                    ipa: item.ipa,
                    message: item.message,
                  }
                : status
            );
          } else {
            // Add new status if not exists
            return [
              ...prev,
              {
                appId: index,
                appName: item.app,
                status: item.status,
                ipa: item.ipa,
                message: item.message,
              },
            ];
          }
        });

        // Show toast for status changes
        if (item.status === "success") {
          toast({
            title: "Download Completed",
            description: `${item.app} download finished`,
          });
        } else if (item.status === "failed") {
          toast({
            title: "Download Failed",
            description: `${item.app} download failed`,
            variant: "destructive",
          });
        }
      }
    });

    // Check if all downloads are completed
    setDownloadStatuses((currentStatuses) => {
      const allCompleted = currentStatuses.every(
        (status) => status.status === "success"
      );
      if (allCompleted && currentStatuses.length > 0) {
        fetchDownloadLinks();
      }
      return currentStatuses;
    });
  };

  const fetchDownloadLinks = async () => {
    try {
      // Replace with your actual API endpoint
      const response = await fetch(`${API_BASE_URL}/list`);

      if (!response.ok) {
        throw new Error("Failed to fetch download links");
      }

      const links = await response.json();
      setDownloadLinks(links.apps);

      toast({
        title: "Download Links Ready",
        description: "All download links have been fetched successfully",
      });
    } catch (error) {
      console.error("Error fetching download links:", error);
      toast({
        title: "Error",
        description: "Failed to fetch download links",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    return () => {
      if (socket) {
        socket.close();
      }
    };
  }, [socket]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Ipa Download Manager
          </h1>
          <p className="text-lg text-gray-600">
            Upload CSV, monitor downloads, and manage download links
          </p>
        </div>

        {/* CSV Upload Section */}
        <Card className="p-6">
          <h2 className="text-2xl font-semibold mb-4">1. Upload App CSV</h2>
          <CSVUpload onUpload={handleCSVUpload} />
        </Card>

        {/* WebSocket Monitor Section */}
        {downloadStatuses.length > 0 && (
          <Card className="p-6">
            <h2 className="text-2xl font-semibold mb-4">
              2. Download Status Monitor
            </h2>
            <WebSocketMonitor
              downloadStatuses={downloadStatuses}
              isConnected={isConnected}
            />
          </Card>
        )}

        {/* Downloads Table Section */}
        {downloadLinks.length > 0 && (
          <Card className="p-6">
            <h2 className="text-2xl font-semibold mb-4">3. Download Links</h2>
            <DownloadsTable downloadLinks={downloadLinks} />
          </Card>
        )}
      </div>
      <Toaster />
    </div>
  );
};

export default Index;
