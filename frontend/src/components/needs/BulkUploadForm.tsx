import React, { useState, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '../../store';
import { uploadBulk } from '../../store/slices/needsSlice';
import { showToast } from '../../store/slices/uiSlice';
import { BulkUploadResponse } from '../../types';

interface BulkUploadFormProps {
  onSuccess?: (result: BulkUploadResponse) => void;
}

export function BulkUploadForm({ onSuccess }: BulkUploadFormProps) {
  const dispatch = useDispatch<AppDispatch>();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<BulkUploadResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) {
      setError('File exceeds 10 MB limit');
      return;
    }
    if (!f.name.match(/\.(csv|xlsx)$/i)) {
      setError('Only CSV and XLSX files are supported');
      return;
    }
    setFile(f);
    setError(null);
    setResult(null);
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const res = await dispatch(uploadBulk(file)).unwrap();
      setResult(res);
      dispatch(showToast({ type: 'success', message: `Imported ${res.imported} needs successfully` }));
      onSuccess?.(res);
    } catch {
      setError('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div
        className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer"
        onClick={() => fileRef.current?.click()}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.xlsx"
          onChange={handleFileChange}
          className="hidden"
        />
        <p className="text-3xl mb-2">📁</p>
        <p className="text-sm font-medium text-gray-700">
          {file ? file.name : 'Click to upload CSV or XLSX'}
        </p>
        <p className="text-xs text-gray-400 mt-1">Max 10 MB · CSV or Excel format</p>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      {file && !result && (
        <button
          onClick={handleUpload}
          disabled={uploading}
          className="btn-primary w-full"
        >
          {uploading ? 'Uploading & Processing...' : `Upload ${file.name}`}
        </button>
      )}

      {result && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-sm">
          <p className="font-semibold text-green-800 mb-2">Upload Complete</p>
          <p className="text-green-700">✓ {result.imported} needs imported</p>
          {result.skipped > 0 && (
            <p className="text-orange-600 mt-1">⚠ {result.skipped} rows skipped</p>
          )}
          {result.errors.length > 0 && (
            <details className="mt-2">
              <summary className="text-xs text-gray-500 cursor-pointer">View errors</summary>
              <ul className="mt-1 space-y-1">
                {result.errors.map((e, i) => (
                  <li key={i} className="text-xs text-red-600">Row {e.row}: {e.reason}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
