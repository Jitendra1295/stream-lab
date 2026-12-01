const express = require("express");
const cors = require("cors");
const fileRoutes = require("./routes/file.routes");
const app = express();

app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json({
    limit: "1mb"
}));

app.use("/api/files", fileRoutes);
app.get("/api/health", (req, res) => {
    res.json({
        status: "OK",
        message: "StreamLab API is running"
    });
});

app.get("/api/metrics", (req, res) => {
    const memory = process.memoryUsage();

    res.json({
        rss: memory.rss,
        heapTotal: memory.heapTotal,
        heapUsed: memory.heapUsed,
        external: memory.external,
        arrayBuffers: memory.arrayBuffers,
        uptime: process.uptime()
    });
});

let testBuffer = null;

app.post("/api/lab/buffer/allocate", (req, res) => {
    const { sizeMB = 100 } = req.body;

    if (
        !Number.isInteger(sizeMB) ||
        sizeMB < 1 ||
        sizeMB > 100
    ) {
        return res.status(400).json({
            message: "Size must be between 1 and 100 MiB"
        });
    }

    if (testBuffer) {
        return res.status(409).json({
            message: "Release existing buffer first"
        });
    }

    const before = process.memoryUsage();

    testBuffer = Buffer.alloc(
        sizeMB * 1024 * 1024,
        1
    );

    const after = process.memoryUsage();

    res.json({
        message: "Buffer allocated",
        size: testBuffer.length,
        before,
        after
    });
});

app.post("/api/lab/buffer/release", (req, res) => {
    testBuffer = null;

    res.json({
        message: "Buffer reference released"
    });
});

module.exports = app;