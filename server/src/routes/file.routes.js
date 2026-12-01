const express = require("express");

const {
    uploadFile,
    downloadFile,
    streamFile,
    listFiles
} = require("../controllers/file.controller");

const router = express.Router();

router.post("/upload", uploadFile);

router.get("/", listFiles);

router.get("/:id/stream", streamFile);

router.get("/:id/download", downloadFile);

module.exports = router;