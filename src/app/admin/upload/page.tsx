"use client";
import { SessionProvider } from "next-auth/react";
import { Paper, Typography, Button } from "@mui/material";
import React, { useRef, useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import BackButton from "@/components/back-button";
type ExcelRow = Record<string, string | number | null>;
const Upload = () => {
  const [data, setData] = useState<any>({});
  const [fileName, setFileName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const processFile = async (file: File) => {
    if (!file) return;

    const fileName = file.name;
    setFileName(fileName);
    const extension = fileName.split(".").pop()?.toLowerCase();

    if (extension === "xlsx" || extension === "xls") {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(sheet, { defval: "" });
      setData(json);
    } else if (extension === "csv") {
      Papa.parse(file, {
        complete: (result) => {
          console.log("CSV Data", result.data);
          setData(result.data);
        },
        header: true,
        dynamicTyping: true,
        skipEmptyLines: false,
      });
    } else {
      toast.error("Unsupported file type. Please upload .csv, .xls, or .xlsx");
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processFile(file);
  };
  const normalizeExcelData = (excelData: ExcelRow[]): ExcelRow[] => {
    if (!Array.isArray(excelData) || excelData.length < 2) return [];
    console.log("excelData", excelData);
    const headerRow = excelData[0];
    console.log("headerRow", headerRow);

    const headers = Object.values(headerRow);
    console.log("headers", headers);
    console.log(excelData.slice(1));

    return excelData.slice(1).map((row) => {
      const rowValues = Object.values(row);
      // console.log("rowValues", rowValues);
      const entry: Record<string, any> = {};

      headers.forEach((header, index) => {
        entry[String(header)] = rowValues[index];
      });

      return entry;
    });
  };
  const handleUpload = async () => {
    const normalizeData = normalizeExcelData(data);
    console.log({ normalizeData });

    if (normalizeData.length === 0) {
      toast.error("Please upload a valid file ot Not data in it");
    }
    const res = await fetch("/api/ledger", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(normalizeData),
    });

    if (res.ok) {
      // Check if the request was successful (status 200-299)
      const responseJson = await res.json();
      toast.success(responseJson.message);
    } else {
      console.error("Error fetching data:", res.status, res.statusText);
      // Optionally, you can try to parse error response if it's JSON
      try {
        const errorData = await res.json();
        console.error("Error details:", errorData);
      } catch (e: any) {
        console.error("Could not parse error response as JSON.", e);
      }
    }
  };

  return (
    <div className="items-center justify-center flex h-screen">
      <SessionProvider>
        <Paper elevation={3} sx={{ p: 3, maxWidth: 400, borderRadius: 2 }}>
          <BackButton fallbackHref="/" className="mb-4" />
          <Typography variant="h6" gutterBottom sx={{ fontWeight: "bold" }}>
            {new Date().getDate()}-{new Date().getMonth() + 1}-{new Date().getFullYear()}
          </Typography>

          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDrop={handleDrop}
            className={`cursor-pointer rounded-2xl border-2 border-dashed px-5 py-8 text-center transition ${
              isDragging
                ? "border-[#137AA8] bg-[#137AA8]/10"
                : "border-gray-300 bg-gray-50 hover:border-[#137AA8] hover:bg-blue-50"
            }`}>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xls,.xlsx"
              onChange={handleFile}
              className="hidden"
            />
            <Typography variant="h6" sx={{ fontWeight: "bold", color: "#137AA8" }}>
              Drag and drop file here
            </Typography>
            <Typography variant="body2" sx={{ mt: 1, color: "text.secondary" }}>
              or click to browse `.csv`, `.xls`, and `.xlsx` files
            </Typography>
            <Typography variant="body2" sx={{ mt: 2, fontWeight: 600 }}>
              {fileName || "No file selected"}
            </Typography>
          </div>

          <Button
            variant="contained"
            fullWidth
            sx={{ mt: 2, textTransform: "uppercase" }}
            onClick={handleUpload}>
            Up!
          </Button>
        </Paper>
      </SessionProvider>
    </div>
  );
};

export default Upload;
