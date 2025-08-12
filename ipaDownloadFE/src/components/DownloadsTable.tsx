import React, { useState } from "react";
import { Download, ExternalLink, Search, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DownloadLink {
  app: string;
  ipa: string[];
}

interface DownloadsTableProps {
  downloadLinks: DownloadLink[];
}

export const DownloadsTable: React.FC<DownloadsTableProps> = ({
  downloadLinks,
}) => {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "id" | "date">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Filter and sort the download links
  const filteredAndSortedLinks = React.useMemo(() => {
    let filtered = downloadLinks.filter((link) =>
      link.app.toLowerCase().includes(searchTerm.toLowerCase())
    );

    filtered.sort((a, b) => {
      let aValue: string | Date;
      let bValue: string | Date;

      switch (sortBy) {
        case "name":
          aValue = a.app.toLowerCase();
          bValue = b.app.toLowerCase();
          break;
        case "id":
          aValue = "";
          bValue = "";
          break;
        case "date":
          aValue = new Date();
          bValue = new Date();
          break;
        default:
          return 0;
      }

      if (sortOrder === "asc") {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    return filtered;
  }, [downloadLinks, searchTerm, sortBy, sortOrder]);

  const handleSort = (column: "name" | "id" | "date") => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
  };

  const handleDownload = (url: string, appName: string) => {
    const fullUrl = `${API_BASE_URL}${url}`; // Ensure it's fully qualified
    const link = document.createElement("a");
    link.href = fullUrl;
    link.setAttribute("download", `${appName}.ipa`);
    // link.setAttribute("target", "_blank");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="space-y-4">
      {/* Search and Filter Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by app name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64"
            />
          </div>
        </div>

        <div className="text-sm text-gray-600">
          {filteredAndSortedLinks.length} of {downloadLinks.length} apps
        </div>
      </div>

      {/* Downloads Table */}
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead
                className="cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleSort("name")}
              >
                <div className="flex items-center space-x-1">
                  <span>App Name</span>
                  {sortBy === "name" && (
                    <span className="text-xs">
                      {sortOrder === "asc" ? "↑" : "↓"}
                    </span>
                  )}
                </div>
              </TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAndSortedLinks.map((link) => (
              <TableRow key={link.app} className="hover:bg-gray-50">
                <TableCell className="font-medium">{link.app}</TableCell>
                <TableCell className="text-right space-x-2">
                  {link.ipa.map((url, idx) => (
                    <Button
                      key={idx}
                      size="sm"
                      onClick={() => handleDownload(url, link.app)}
                      className="flex items-center space-x-1"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download {idx + 1}</span>
                    </Button>
                  ))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {filteredAndSortedLinks.length === 0 && downloadLinks.length > 0 && (
        <div className="text-center py-8 text-gray-500">
          <Search className="h-12 w-12 mx-auto mb-3 text-gray-300" />
          <p>No apps found matching your search.</p>
        </div>
      )}

      {downloadLinks.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Download className="h-12 w-12 mx-auto mb-3 text-gray-300" />
          <p>No download links available yet.</p>
          <p className="text-sm">
            Links will appear here once all downloads are completed.
          </p>
        </div>
      )}
    </div>
  );
};
