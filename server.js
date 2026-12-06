
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "healthy",
        application: "Tetris Game"
    });
});

app.get("/api/info", (req, res) => {
    res.json({
        name: "Tetris Game",
        version: "1.0.0"
    });
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Tetris running on port ${PORT}`);
});

