import React, { useRef, useState } from "react";
import { Upload, FileText, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface App {
  id: string;
  name: string;
}

interface CSVUploadProps {
  onUpload: (file: File) => void;
}

export const CSVUpload: React.FC<CSVUploadProps> = ({ onUpload }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  const parseCSV = (csvText: string): App[] => {
    const lines = csvText.trim().split("\n");
    const apps: App[] = [];

    // Skip header row (assuming first row contains headers)
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line) {
        const [id, name] = line
          .split(",")
          .map((cell) => cell.trim().replace(/"/g, ""));
        if (id && name) {
          apps.push({ id, name });
        }
      }
    }

    return apps;
  };

  const handleFile = (file: File) => {
    setError(null);
    setUploadedFile(file);

    if (file.type !== "text/csv" && !file.name.endsWith(".csv")) {
      setError("Please upload a CSV file");
      return;
    }

    onUpload(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  return (
    <div className="space-y-4">
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          isDragging
            ? "border-blue-500 bg-blue-50"
            : "border-gray-300 hover:border-gray-400"
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <div className="flex flex-col items-center space-y-4">
          <div className="p-3 bg-blue-100 rounded-full">
            <Upload className="h-8 w-8 text-blue-600" />
          </div>

          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Upload CSV File
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Drag and drop your CSV file here, or click to browse
            </p>
            <p className="text-xs text-gray-500">
              CSV format: id,name (with header row)
            </p>
          </div>

          <Button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center space-x-2"
          >
            <FileText className="h-4 w-4" />
            <span>Choose File</span>
          </Button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        onChange={handleFileSelect}
        className="hidden"
      />

      {uploadedFile && (
        <div className="flex items-center space-x-2 text-sm text-green-600">
          <FileText className="h-4 w-4" />
          <span>Uploaded: {uploadedFile.name}</span>
        </div>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="text-xs text-gray-500 space-y-1">
        <p>
          <strong>Expected CSV format:</strong>
        </p>
        <div className="bg-gray-50 p-2 rounded border font-mono">
          id,name
          <br />
          app001,My App Name
          <br />
          app002,Another App
          <br />
          app003,Third Application
        </div>
      </div>
    </div>
  );
};
