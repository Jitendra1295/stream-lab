
import { useRef, useState } from "react";
import axios from "axios";
import { api } from "../services/api";

interface UploadedFile {
    id: string;
    size: number;
    originalName: string;
    mimeType: string;
}

interface Props {
    onUploadSuccess?: () => void;
}

export default function FileUpload({
    onUploadSuccess
}: Props) {
    const [file, setFile] = useState<File | null>(null);
    const [progress, setProgress] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState("");
    const [uploadedFile, setUploadedFile] =
        useState<UploadedFile | null>(null);

    const controllerRef = useRef<AbortController | null>(null);

    const uploadFile = async () => {
        if (!file || controllerRef.current) return;

        if (file.size > 1024 * 1024 * 1024) {
            setMessage("Maximum file size is 1 GiB");
            return;
        }

        const controller = new AbortController();
        controllerRef.current = controller;

        const formData = new FormData();
        formData.append("file", file);

        setUploading(true);
        setProgress(0);
        setMessage("");
        setUploadedFile(null);

        try {
            const response = await api.post(
                "/files/upload",
                formData,
                {
                    timeout: 0,
                    signal: controller.signal,

                    onUploadProgress: (event) => {
                        if (!event.total) return;

                        const percent = Math.round(
                            (event.loaded * 100) / event.total
                        );

                        setProgress(percent);
                    }
                }
            );

            setUploadedFile(response.data.file);
            setProgress(100);
            setMessage("File uploaded successfully");
            onUploadSuccess?.();

        } catch (error) {
            if (axios.isCancel(error)) {
                setMessage("Upload cancelled");
            } else if (axios.isAxiosError(error)) {
                setMessage(
                    error.response?.data?.message ||
                    "Upload failed"
                );
            } else {
                setMessage("Upload failed");
            }

        } finally {
            setUploading(false);
            controllerRef.current = null;
        }
    };

    const cancelUpload = () => {
        controllerRef.current?.abort();
    };

    return (
        <div className="upload-card">
            <h2>Large File Upload</h2>

            <input
                type="file"
                disabled={uploading}
                onChange={(event) => {
                    setFile(event.target.files?.[0] || null);
                    setProgress(0);
                    setMessage("");
                    setUploadedFile(null);
                }}
            />

            {file && (
                <div className="file-details">
                    <p>File: {file.name}</p>
                    <p>
                        Size: {(file.size / 1024 / 1024).toFixed(2)} MiB
                    </p>
                </div>
            )}

            <div className="upload-actions">
                <button
                    onClick={uploadFile}
                    disabled={!file || uploading}
                >
                    {uploading ? "Uploading..." : "Upload File"}
                </button>

                {uploading && (
                    <button onClick={cancelUpload}>
                        Cancel Upload
                    </button>
                )}
            </div>

            <div className="upload-progress">
                <div
                    className="upload-progress-bar"
                    style={{ width: `${progress}%` }}
                />
            </div>

            <p>
                {progress}%
                {uploading && progress === 100
                    ? " - Waiting for server confirmation..."
                    : ""}
            </p>

            {message && <p>{message}</p>}

            {uploadedFile && (
                <div>
                    <pre>
                        {JSON.stringify(uploadedFile, null, 2)}
                    </pre>

                    <a
                        href={`http://localhost:3000/api/files/${uploadedFile.id}/download`}
                        className="download-button"
                    >
                        Download File
                    </a>
                </div>
            )}
        </div>
    );
}
