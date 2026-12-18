import { useState, useEffect } from "react";
import type { FormEvent, ChangeEvent } from "react";
import axios from "axios";
// Types define kar rahe hain taake TypeScript error na de
interface MisIdItem {
  _id: string;
  name: string;
  misId: string;
  isUsed: boolean;
}

interface UploadSummary {
  inserted: number;
  duplicates: number;
  invalid: number;
  total: number;
}

export default function MisIdUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [summary, setSummary] = useState<UploadSummary | null>(null);
  const [list, setList] = useState<MisIdItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");

  // API URL (Aap apne backend ka port yahan check kar lein, jaise 5000)
  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  const getAuthToken = () => {
    // Agar aap token kisi aur naam se save karte hain (jaise 'adminToken'), to yahan change karein
    return sessionStorage.getItem("token") || localStorage.getItem("adminToken");
  };

  const loadList = async () => {
    try {
      const token = getAuthToken();
      const { data } = await axios.get(
        `${API_URL}/admin/mis-ids?page=${page}&limit=15&search=${search}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setList(data.items);
      setTotalPages(data.pages);
    } catch (err) {
      console.error("Failed to load list", err);
    }
  };

  useEffect(() => {
    loadList();
    // eslint-disable-next-line
  }, [page, search]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return alert("Please select an Excel file.");
    
    const formData = new FormData();
    formData.append("file", file);
    
    setUploading(true);
    try {
      const token = getAuthToken();
      const { data } = await axios.post(`${API_URL}/admin/mis-ids/upload`, formData, {
        headers: { 
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`
        },
      });
      setSummary(data.summary);
      alert("Excel uploaded successfully.");
      setFile(null);
      loadList();
    } catch (err: any) {
      alert(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this MIS ID?")) return;
    try {
      const token = getAuthToken();
      await axios.delete(`${API_URL}/admin/mis-ids/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      loadList();
    } catch (err: any) {
      alert(err.response?.data?.message || "Delete failed");
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">MIS ID Management</h1>

      {/* Upload Section */}
      <div className="bg-white shadow rounded-lg p-5 mb-6 border">
        <h2 className="font-semibold mb-3">Upload Excel File</h2>
        <p className="text-sm text-gray-600 mb-3">
          File must contain two columns: <b>Name</b> and <b>MIS ID</b>.
        </p>
        <form onSubmit={handleUpload} className="flex flex-col sm:flex-row gap-3">
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
            className="border p-2 rounded w-full sm:w-auto"
          />
          <button
            disabled={uploading}
            className="bg-blue-600 text-white px-5 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "Upload Excel"}
          </button>
        </form>

        {summary && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded text-sm text-green-800">
            <p>✅ Inserted: <b>{summary.inserted}</b></p>
            <p>⚠️ Duplicates skipped: <b>{summary.duplicates}</b></p>
            <p>❌ Invalid rows: <b>{summary.invalid}</b></p>
            <p>Total rows: <b>{summary.total}</b></p>
          </div>
        )}
      </div>

      {/* List Section */}
      <div className="bg-white shadow rounded-lg p-5 border">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-semibold">Existing MIS IDs</h2>
          <input
            placeholder="Search by name or MIS ID..."
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
            className="border px-3 py-1 rounded text-sm"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 border-b">Name</th>
                <th className="p-2 border-b">MIS ID</th>
                <th className="p-2 border-b">Status</th>
                <th className="p-2 border-b">Action</th>
              </tr>
            </thead>
            <tbody>
              {list.map((row) => (
                <tr key={row._id} className="border-b hover:bg-gray-50">
                  <td className="p-2">{row.name || "Unknown Name"}</td>
                  <td className="p-2 font-mono">{row.misId}</td>
                  <td className="p-2">
                    {row.isUsed ? (
                      <span className="text-red-600 font-semibold">Used</span>
                    ) : (
                      <span className="text-green-600 font-semibold">Unused</span>
                    )}
                  </td>
                  <td className="p-2">
                    {!row.isUsed && (
                      <button
                        onClick={() => handleDelete(row._id)}
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!list.length && (
                <tr><td colSpan={4} className="p-4 text-center text-gray-500">No MIS IDs found.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex justify-center gap-2 mt-4">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >Prev</button>
          <span className="px-3 py-1">Page {page} of {totalPages}</span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >Next</button>
        </div>
      </div>
    </div>
  );
}