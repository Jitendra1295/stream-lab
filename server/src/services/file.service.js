const fs = require("node:fs");
const path = require("node:path");
const {
    mkdir,
    rm,
    stat,
    readdir,
    readFile,
    writeFile,
    open
} = require("node:fs/promises");
const { randomUUID } = require("node:crypto");
const { pipeline } = require("node:stream/promises");

const UPLOAD_DIR = path.resolve(
    __dirname,
    "../../storage/uploads"
);
const METADATA_DIR = path.resolve(
    __dirname,
    "../../storage/metadata"
);

function validateId(id) {
    const pattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!pattern.test(id)) {
        const error = new Error("Invalid file ID");
        error.status = 400;
        throw error;
    }
}

async function detectVideoMimeType(filePath) {
    const handle = await open(filePath, "r");

    try {
        const header = Buffer.alloc(4096);
        const { bytesRead } = await handle.read(header, 0, header.length, 0);

        if (
            bytesRead >= 8 &&
            header.toString("ascii", 4, 8) === "ftyp"
        ) {
            return "video/mp4";
        }

        if (
            bytesRead >= 4 &&
            header[0] === 0x1a &&
            header[1] === 0x45 &&
            header[2] === 0xdf &&
            header[3] === 0xa3
        ) {
            return header.subarray(0, bytesRead).includes("webm")
                ? "video/webm"
                : "video/x-matroska";
        }

        return undefined;
    } finally {
        await handle.close();
    }
}

async function saveFile(fileStream) {
    const id = randomUUID();

    const filePath = path.join(UPLOAD_DIR, id);

    try {
        await mkdir(UPLOAD_DIR, { recursive: true });

        const writable = fs.createWriteStream(filePath, {
            flags: "wx",
            highWaterMark: 64 * 1024
        });

        await pipeline(fileStream, writable);

        return {
            id,
            filePath,
            size: writable.bytesWritten
        };

    } catch (error) {
        await rm(filePath, { force: true });
        throw error;
    }
}

async function getFile(id) {
    validateId(id);

    const filePath = path.join(UPLOAD_DIR, id);

    const fileStats = await stat(filePath);

    if (!fileStats.isFile()) {
        const error = new Error("File not found");
        error.status = 404;
        throw error;
    }

    let metadata = {};

    try {
        const content = await readFile(
            path.join(METADATA_DIR, `${id}.json`),
            "utf8"
        );
        metadata = JSON.parse(content);
    } catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }

    const mimeByExtension = {
        ".mp4": "video/mp4",
        ".m4v": "video/mp4",
        ".webm": "video/webm",
        ".ogv": "video/ogg",
        ".mov": "video/quicktime",
        ".mkv": "video/x-matroska"
    };

    let inferredMimeType =
        metadata.originalName
            ? mimeByExtension[
                path.extname(metadata.originalName).toLowerCase()
            ]
            : undefined;

    if (!metadata.mimeType && !inferredMimeType) {
        inferredMimeType = await detectVideoMimeType(filePath);
    }

    return {
        id,
        filePath,
        size: fileStats.size,
        originalName: metadata.originalName || id,
        mimeType:
            metadata.mimeType ||
            inferredMimeType ||
            "application/octet-stream",
        uploadedAt: metadata.uploadedAt || fileStats.birthtime.toISOString()
    };
}

async function saveMetadata(file) {
    validateId(file.id);
    await mkdir(METADATA_DIR, { recursive: true });

    const metadata = {
        id: file.id,
        originalName: file.originalName,
        mimeType: file.mimeType,
        size: file.size,
        uploadedAt: new Date().toISOString()
    };

    await writeFile(
        path.join(METADATA_DIR, `${file.id}.json`),
        JSON.stringify(metadata, null, 2),
        { flag: "wx" }
    );

    return metadata;
}

async function getAllFiles() {
    await mkdir(UPLOAD_DIR, { recursive: true });

    const entries = await readdir(UPLOAD_DIR, {
        withFileTypes: true
    });

    const files = [];

    for (const entry of entries) {
        if (!entry.isFile()) continue;

        try {
            validateId(entry.name);
            const file = await getFile(entry.name);
            const { filePath, ...details } = file;
            files.push(details);
        } catch (error) {
            console.error("File listing error:", error.message);
        }
    }

    return files.sort(
        (a, b) =>
            new Date(b.uploadedAt) - new Date(a.uploadedAt)
    );
}

module.exports = {
    saveFile,
    saveMetadata,
    getFile,
    getAllFiles
};