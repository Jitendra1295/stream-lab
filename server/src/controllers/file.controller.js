const Busboy = require("busboy");
const { rm } = require("node:fs/promises");
const {
    saveFile,
    saveMetadata,
    getFile,
    getAllFiles
} = require("../services/file.service");
const fs = require("node:fs");
const { pipeline } = require("node:stream/promises");

const MAX_FILE_SIZE = 1024 * 1024 * 1024; // 1 GiB

let activeUploads = 0;
const MAX_CONCURRENT_UPLOADS = 3;

async function uploadFile(req, res) {
    if (activeUploads >= MAX_CONCURRENT_UPLOADS) {
        req.resume();

        return res.status(429).json({
            message: "Too many active uploads"
        });
    }

    let busboy;

    try {
        busboy = Busboy({
            headers: req.headers,
            limits: {
                fileSize: MAX_FILE_SIZE,
                files: 1,
                fields: 5,
                parts: 6
            }
        });
    } catch (error) {
        req.resume();

        return res.status(400).json({
            message: "Invalid multipart request"
        });
    }

    activeUploads++;

    let uploadTask;
    let uploadedFile;
    let currentFile;
    let failure;

    try {
        await new Promise((resolve, reject) => {
            busboy.on("file", (fieldname, file, info) => {
                currentFile = file;

                file.on("limit", () => {
                    failure = {
                        status: 413,
                        message: "File exceeds 1 GiB limit"
                    };
                });

                uploadTask = saveFile(file)
                    .then((result) => {
                        uploadedFile = {
                            ...result,
                            originalName: info.filename,
                            mimeType: info.mimeType
                        };
                    })
                    .catch((error) => {
                        failure = {
                            status: 500,
                            message: "File storage failed"
                        };

                        busboy.destroy(error);
                    });
            });

            busboy.on("filesLimit", () => {
                failure = {
                    status: 400,
                    message: "Only one file is allowed"
                };
            });

            busboy.on("partsLimit", () => {
                failure = {
                    status: 400,
                    message: "Too many multipart parts"
                };
            });

            busboy.on("fieldsLimit", () => {
                failure = {
                    status: 400,
                    message: "Too many form fields"
                };
            });

            busboy.once("error", reject);
            busboy.once("close", resolve);

            req.once("error", (error) => {
                currentFile?.destroy(error);
                busboy.destroy(error);
            });

            req.once("close", () => {
                if (!req.complete) {
                    const error = new Error("Upload cancelled");

                    currentFile?.destroy(error);
                    busboy.destroy(error);
                }
            });

            req.pipe(busboy);
        });

        await uploadTask;

        if (failure) {
            return res.status(failure.status).json({
                message: failure.message
            });
        }

        if (!uploadedFile) {
            return res.status(400).json({
                message: "No file provided"
            });
        }

        let fileDetails;

        try {
            fileDetails = await saveMetadata(uploadedFile);
        } catch (error) {
            await rm(uploadedFile.filePath, { force: true });
            console.error("Metadata save failed:", error);

            return res.status(500).json({
                message: "Unable to save file metadata"
            });
        }

        return res.status(201).json({
            message: "File uploaded successfully",
            file: fileDetails
        });

    } catch (error) {
        failure ??= {
            status: 500,
            message: "Upload failed"
        };

        req.unpipe(busboy);
        req.resume();

        console.error(error);

        if (!res.destroyed && !res.headersSent) {
            return res.status(failure.status).json({
                message: failure.message
            });
        }
    } finally {
        try {
            await uploadTask;

            if (failure && uploadedFile) {
                await rm(uploadedFile.filePath, {
                    force: true
                });
            }
        } catch (error) {
            console.error("Upload cleanup failed:", error);
        } finally {
            activeUploads--;
        }
    }
}

async function downloadFile(req, res) {
    try {
        const { id } = req.params;

        const file = await getFile(id);

        res.attachment(file.originalName);

        res.setHeader(
            "Content-Type",
            "application/octet-stream"
        );

        res.setHeader(
            "Content-Length",
            file.size
        );

        const readable = fs.createReadStream(
            file.filePath,
            {
                highWaterMark: 64 * 1024
            }
        );

        await pipeline(readable, res);

        console.log("Download completed:", id);

    } catch (error) {
        console.error("Download failed:", error);

        if (res.headersSent || res.destroyed) {
            return;
        }

        res.removeHeader("Content-Length");
        res.removeHeader("Content-Disposition");
        res.removeHeader("Content-Type");

        const status =
            error.status ||
            (error.code === "ENOENT" ? 404 : 500);

        return res.status(status).json({
            message: error.message
        });
    }
}

async function listFiles(req, res) {
    try {
        const files = await getAllFiles();

        return res.json({
            total: files.length,
            files
        });
    } catch (error) {
        console.error("List files failed:", error);

        return res.status(500).json({
            message: "Unable to retrieve files"
        });
    }
}

module.exports = {
    uploadFile,
    downloadFile,
    listFiles
};