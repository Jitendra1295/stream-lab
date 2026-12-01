const express = require("express");

const {
    uploadFile,
    downloadFile,
    listFiles
} = require("../controllers/file.controller");

const router = express.Router();

router.post("/upload", uploadFile);

router.get("/", listFiles);

router.get("/:id/download", downloadFile);

module.exports = router;