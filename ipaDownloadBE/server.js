// ipatool_ws_server.js
const express = require("express");
const multer = require("multer");
const csv = require("csv-parser");
const fs = require("fs-extra");
const path = require("path");
const { exec } = require("child_process");
const http = require("http");
const WebSocket = require("ws");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(
  cors({
    origin: "*", // or "*" for all origins (not recommended for production)
    methods: ["GET", "POST"],
    credentials: true,
  })
);

fs.ensureDirSync("uploads");
fs.ensureDirSync("downloads");

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage });

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

let wsClient = null;

wss.on("connection", (ws) => {
  wsClient = ws;
  console.log("WebSocket client connected");
});

app.post("/upload", upload.single("file"), async (req, res) => {
  const results = [];

  // ✅ This is the correct way to access the file path
  const filePath = req.file?.path;

  if (!filePath) {
    return res
      .status(400)
      .json({ success: false, message: "No file uploaded" });
  }

  fs.createReadStream(filePath)
    .pipe(csv())
    .on("data", (data) => {
      if (data.app_id && data.app_name) {
        results.push({ name: data.app_name, id: data.app_id });
      }
    })
    .on("end", async () => {
      for (const app of results) {
        const safeAppName = app.name.replace(/\s+/g, "_");
        const outputDir = path.resolve(__dirname, "downloads", safeAppName);
        fs.ensureDirSync(outputDir);

        const cmd = `ipatool download -b ${app.id} -o "${outputDir}" --purchase`;

        try {
          wsClient?.send(
            JSON.stringify({ app: app.name, status: "downloading" })
          );

          await execPromise(cmd);

          const ipaFiles = fs
            .readdirSync(outputDir)
            .filter((f) => f.endsWith(".ipa"));

          if (ipaFiles.length > 0) {
            const originalPath = path.join(outputDir, ipaFiles[0]);
            const baseName = ipaFiles[0].split("_")[0];
            const nameParts = baseName.split(".");
            const appNameOnly = nameParts[nameParts.length - 1];
            const newFileName = `${appNameOnly}.ipa`;
            const renamedPath = path.join(outputDir, newFileName);
            fs.renameSync(originalPath, renamedPath);

            wsClient?.send(
              JSON.stringify({
                app: app.name,
                status: "success",
                ipa: `/ipa/${safeAppName}/${newFileName}`,
              })
            );
          } else {
            wsClient?.send(
              JSON.stringify({
                app: app.name,
                status: "failed",
                message: "Download completed but no IPA found.",
              })
            );
          }
        } catch (err) {
          wsClient?.send(
            JSON.stringify({
              app: app.name,
              status: "failed",
              message: err.message || "Unknown error",
            })
          );
        }
      }

      wsClient?.send(JSON.stringify({ status: "completed" }));
    });

  res.json({
    success: true,
    message: "Upload received. Listening via WebSocket.",
  });
});

// GET: list all IPA files
app.get("/list", async (req, res) => {
  const downloadsDir = path.join(__dirname, "downloads");

  try {
    const apps = [];
    const folders = await fs.readdir(downloadsDir);

    for (const folder of folders) {
      const appFolder = path.join(downloadsDir, folder);
      if ((await fs.stat(appFolder)).isDirectory()) {
        const files = await fs.readdir(appFolder);
        const ipaFiles = files.filter((f) => f.endsWith(".ipa"));

        if (ipaFiles.length > 0) {
          apps.push({
            app: folder,
            ipa: ipaFiles.map((file) => `/ipa/${folder}/${file}`),
          });
        }
      }
    }

    res.json({ success: true, apps });
  } catch (error) {
    console.error("Error fetching IPA list:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

app.use("/ipa", express.static(path.join(__dirname, "downloads")));

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

function execPromise(command) {
  return new Promise((resolve, reject) => {
    exec(command, { env: process.env }, (error, stdout, stderr) => {
      if (error) return reject(error);
      resolve(stdout);
    });
  });
}
