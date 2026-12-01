import React, { useRef, useState } from 'react';
import { FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';
import { REQUIRED_COLUMNS } from '../utils/datasetParser';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFileSelected: (file: File) => Promise<{ ok: boolean; message?: string }>;
  onRestoreBuiltin: () => void;
  currentSourceName: string;
  isBuiltin: boolean;
}

export function UploadModal({
  isOpen,
  onClose,
  onFileSelected,
  onRestoreBuiltin,
  currentSourceName,
  isBuiltin,
}: UploadModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setLoading(true);
    const result = await onFileSelected(files[0]);
    setLoading(false);
    if (result.ok) {
      onClose();
    } else {
      setError(result.message || 'Unable to load the selected file.');
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    void handleFiles(e.dataTransfer.files);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-5 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="upload-modal-title" className="font-display text-lg font-semibold text-slate-900">
              Upload HR Attrition Dataset
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Load an Excel (.xlsx, .xls) or CSV (.csv) file matching the 21-column course schema.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
            dragOver ? 'border-slate-900 bg-slate-50' : 'border-slate-200 bg-slate-50/50'
          }`}
        >
          <FileSpreadsheet className="w-9 h-9 mx-auto text-slate-500" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-slate-900">
            {loading ? 'Reading workbook...' : 'Drop your Excel or CSV file here'}
          </p>
          <p className="mt-1 text-xs text-slate-500">All processing stays inside your browser. No data leaves your device.</p>

          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => void handleFiles(e.target.files)}
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => inputRef.current?.click()}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer min-h-[40px]"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Choose File</span>
          </button>
        </div>

        {error && (
          <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-700">Expected columns (21):</p>
          <p className="text-xs text-slate-500 font-mono leading-relaxed break-words">
            {REQUIRED_COLUMNS.join(', ')}
          </p>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
          <span className="text-slate-500">Active: {currentSourceName}</span>
          {!isBuiltin && (
            <button
              type="button"
              onClick={() => {
                onRestoreBuiltin();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restore Built-in Dataset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
