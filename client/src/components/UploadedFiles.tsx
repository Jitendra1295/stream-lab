import { useEffect, useState } from "react";
import {
    Download,
    File,
    FileVideo,
    FileText,
    Play,
    RefreshCw,
    Search
} from "lucide-react";

import { api } from "../services/api";

interface UploadedFile {
    id: string;
    originalName: string;
    size: number;
    mimeType: string;
    uploadedAt: string;
}

interface Props {
    refreshKey: number;
}

function formatSize(bytes: number) {
    if (bytes >= 1024 ** 3) {
        return `${(bytes / 1024 ** 3).toFixed(2)} GiB`;
    }

    if (bytes >= 1024 ** 2) {
        return `${(bytes / 1024 ** 2).toFixed(2)} MiB`;
    }

    return `${(bytes / 1024).toFixed(2)} KiB`;
}

function getFileIcon(mimeType: string) {
    if (mimeType.startsWith("video/")) {
        return <FileVideo size={24} />;
    }

    if (
        mimeType === "application/pdf" ||
        mimeType.startsWith("text/")
    ) {
        return <FileText size={24} />;
    }

    return <File size={24} />;
}

export default function UploadedFiles({ refreshKey }: Props) {
    const [files, setFiles] = useState<UploadedFile[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);
    const [playingFile, setPlayingFile] = useState<UploadedFile | null>(null);
    const [videoError, setVideoError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        const fetchFiles = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await api.get("/files", {
                    signal: controller.signal
                });

                if (!controller.signal.aborted) {
                    setFiles(response.data.files);
                }
            } catch {
                if (!controller.signal.aborted) {
                    setError("Failed to load uploaded files");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchFiles();
        return () => controller.abort();
    }, [refreshKey, reload]);

    const filteredFiles = files.filter((file) =>
        file.originalName
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const totalSize = files.reduce(
        (total, file) => total + file.size,
        0
    );

    return (
        <div className="files-card">
            <div className="files-header">
                <div>
                    <h2>Uploaded Files</h2>
                    <p>
                        {files.length} files · {formatSize(totalSize)}
                    </p>
                </div>

                <button
                    onClick={() => setReload((prev) => prev + 1)}
                    disabled={loading}
                >
                    <RefreshCw size={18} />
                    Refresh
                </button>
            </div>

            <div className="file-search">
                <Search size={18} />
                <input
                    placeholder="Search uploaded files..."
                    value={search}
                    onChange={(event) =>
                        setSearch(event.target.value)
                    }
                />
            </div>

            {loading && <p>Loading files...</p>}
            {error && <p className="file-error">{error}</p>}

            {!loading && !error && (
                <div className="files-table-wrapper">
                    <table className="files-table">
                        <thead>
                            <tr>
                                <th>File Name</th>
                                <th>Size</th>
                                <th>Type</th>
                                <th>Uploaded At</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredFiles.map((file) => (
                                <tr key={file.id}>
                                    <td>
                                        <div className="file-name">
                                            {getFileIcon(file.mimeType)}
                                            <span>{file.originalName}</span>
                                        </div>
                                    </td>
                                    <td>{formatSize(file.size)}</td>
                                    <td>{file.mimeType}</td>
                                    <td>
                                        {new Date(
                                            file.uploadedAt
                                        ).toLocaleString()}
                                    </td>
                                    <td>
                                        <div className="file-actions">
                                            {file.mimeType.startsWith("video/") && (
                                                <button
                                                    className="file-play"
                                                    type="button"
                                                    onClick={() => {
                                                        setVideoError("");
                                                        setPlayingFile(file);
                                                    }}
                                                >
                                                    <Play size={18} />
                                                    Play
                                                </button>
                                            )}
                                            <a
                                                className="file-download"
                                                href={`${api.defaults.baseURL}/files/${file.id}/download`}
                                            >
                                                <Download size={18} />
                                                Download
                                            </a>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {filteredFiles.length === 0 && (
                        <p>No files found.</p>
                    )}
                </div>
            )}

            {playingFile && (
                <div className="video-player-card">
                    <div className="video-player-header">
                        <h3>{playingFile.originalName}</h3>
                        <button
                            type="button"
                            onClick={() => setPlayingFile(null)}
                        >
                            Close
                        </button>
                    </div>
                    <video
                        className="video-player"
                        controls
                        autoPlay
                        playsInline
                        src={`${api.defaults.baseURL}/files/${playingFile.id}/stream`}
                        onError={() =>
                            setVideoError(
                                "This video could not be played by your browser. For broad compatibility, use an MP4 encoded with H.264 video and AAC audio."
                            )
                        }
                    >
                        Your browser does not support video playback.
                    </video>
                    {playingFile.mimeType === "video/x-matroska" && (
                        <p className="video-player-hint">
                            MKV playback depends on browser and codec support. H.264/AAC MP4 is recommended.
                        </p>
                    )}
                    {videoError && (
                        <p className="video-player-error">{videoError}</p>
                    )}
                </div>
            )}
        </div>
    );
}
